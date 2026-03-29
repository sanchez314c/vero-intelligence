import {
  Module,
  MiddlewareConsumer,
  NestModule,
  RequestMethod,
} from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { ThrottlerModule, ThrottlerGuard } from "@nestjs/throttler";
import { TerminusModule } from "@nestjs/terminus";
import { APP_GUARD, APP_FILTER, APP_INTERCEPTOR } from "@nestjs/core";

import { RequestLoggerMiddleware } from "./middleware/request-logger.middleware";
import { CorsMiddleware } from "./middleware/cors.middleware";
import { RateLimitMiddleware } from "./middleware/rate-limit.middleware";
import { HttpExceptionFilter } from "./filters/http-exception.filter";
import { ValidationExceptionFilter } from "./filters/validation.filter";
import { ResponseInterceptor } from "./interceptors/response.interceptor";
import { TimeoutInterceptor } from "./interceptors/timeout.interceptor";
import { HealthController } from "./health/health.controller";

// Service module imports (placeholders for workspace modules)
// These will be provided by the monorepo workspace
// import { AuthModule } from '@vero/auth';
// import { CasesModule } from '@vero/cases';
// import { EvidenceModule } from '@vero/evidence';
// import { HypothesesModule } from '@vero/hypotheses';
// import { GraphModule } from '@vero/graph';
// import { TimelineModule } from '@vero/timeline';
// import { CollaborationModule } from '@vero/collaboration';
// import { SearchModule } from '@vero/search';

/**
 * Configuration factory for environment-based settings
 */
const configFactory = () => ({
  port: parseInt(process.env.PORT || "51000", 10),
  host: process.env.HOST || "0.0.0.0",
  nodeEnv: process.env.NODE_ENV || "development",
  corsOrigins: process.env.CORS_ORIGINS || "http://localhost:53000",

  throttle: {
    ttl: parseInt(process.env.THROTTLE_TTL || "60000", 10),
    limit: parseInt(process.env.THROTTLE_LIMIT || "100", 10),
  },

  timeout: {
    default: parseInt(process.env.REQUEST_TIMEOUT || "30000", 10),
    upload: parseInt(process.env.UPLOAD_TIMEOUT || "120000", 10),
  },

  database: {
    host: process.env.DATABASE_HOST || "localhost",
    port: parseInt(process.env.DATABASE_PORT || "5432", 10),
    name: process.env.DATABASE_NAME || "aletheia",
  },

  redis: {
    host: process.env.REDIS_HOST || "localhost",
    port: parseInt(process.env.REDIS_PORT || "6379", 10),
  },

  jwt: {
    secret: process.env.JWT_SECRET || "development-secret-change-in-production",
    expiresIn: process.env.JWT_EXPIRES_IN || "1h",
  },
});

@Module({
  imports: [
    // Configuration Module - Global
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      load: [configFactory],
      envFilePath: [".env.local", ".env"],
    }),

    // Rate Limiting - Global
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => [
        {
          name: "default",
          ttl: config.get<number>("throttle.ttl", 60000),
          limit: config.get<number>("throttle.limit", 100),
        },
        {
          name: "auth",
          ttl: 60000,
          limit: 10,
        },
        {
          name: "upload",
          ttl: 60000,
          limit: 20,
        },
      ],
    }),

    // Health Checks
    TerminusModule,

    // Service Modules (uncomment when available in workspace)
    // AuthModule,
    // CasesModule,
    // EvidenceModule,
    // HypothesesModule,
    // GraphModule,
    // TimelineModule,
    // CollaborationModule,
    // SearchModule,
  ],
  controllers: [HealthController],
  providers: [
    // Global Throttler Guard
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    // Global Exception Filters
    {
      provide: APP_FILTER,
      useClass: HttpExceptionFilter,
    },
    {
      provide: APP_FILTER,
      useClass: ValidationExceptionFilter,
    },
    // Global Interceptors
    {
      provide: APP_INTERCEPTOR,
      useClass: TimeoutInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: ResponseInterceptor,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    // Apply request logging to all routes
    consumer
      .apply(RequestLoggerMiddleware)
      .forRoutes({ path: "*", method: RequestMethod.ALL });

    // Apply CORS middleware
    consumer
      .apply(CorsMiddleware)
      .forRoutes({ path: "*", method: RequestMethod.ALL });

    // Apply rate limiting to API routes
    consumer
      .apply(RateLimitMiddleware)
      .forRoutes({ path: "api/*", method: RequestMethod.ALL });
  }
}
