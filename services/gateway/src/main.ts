import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { ConfigService } from "@nestjs/config";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { Logger, VersioningType } from "@nestjs/common";
import helmet from "helmet";
import compression from "compression";

import { AppModule } from "./app.module";
import { ZodValidationPipe } from "./pipes/zod-validation.pipe";
import { HttpExceptionFilter } from "./filters/http-exception.filter";
import { ValidationExceptionFilter } from "./filters/validation.filter";
import { ResponseInterceptor } from "./interceptors/response.interceptor";
import { TimeoutInterceptor } from "./interceptors/timeout.interceptor";

export async function bootstrap(): Promise<void> {
  const logger = new Logger("Bootstrap");

  const app = await NestFactory.create(AppModule, {
    logger: ["error", "warn", "log", "debug", "verbose"],
    bufferLogs: true,
  });

  const configService = app.get(ConfigService);

  // Security middleware
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", "data:", "https:"],
          scriptSrc: ["'self'"],
        },
      },
      crossOriginEmbedderPolicy: false,
    }),
  );

  // Compression
  app.use(compression());

  // CORS Configuration
  const corsOrigins = configService.get<string>(
    "CORS_ORIGINS",
    "http://localhost:53000",
  );
  app.enableCors({
    origin: corsOrigins.split(",").map((origin) => origin.trim()),
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-Request-ID",
      "X-Correlation-ID",
    ],
    exposedHeaders: [
      "X-Request-ID",
      "X-Correlation-ID",
      "X-RateLimit-Limit",
      "X-RateLimit-Remaining",
    ],
    credentials: true,
    maxAge: 86400,
  });

  // API Versioning
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: "1",
  });

  // Global Prefix
  app.setGlobalPrefix("api/v1", {
    exclude: ["health", "health/ready", "health/live"],
  });

  // Global Pipes
  app.useGlobalPipes(new ZodValidationPipe());

  // Global Filters (order matters - last registered is first executed)
  app.useGlobalFilters(
    new HttpExceptionFilter(),
    new ValidationExceptionFilter(),
  );

  // Global Interceptors
  app.useGlobalInterceptors(
    new TimeoutInterceptor(),
    new ResponseInterceptor(),
  );

  // Swagger/OpenAPI Documentation
  const swaggerConfig = new DocumentBuilder()
    .setTitle("VERO API")
    .setDescription(
      `
# Adversarial Truth Discovery Platform

VERO is a comprehensive platform for evidence-based case analysis with adversarial hypothesis testing.

## Features
- **Case Management**: Create and manage investigation cases
- **Evidence Processing**: Upload, analyze, and link evidence
- **Hypothesis Testing**: Adversarial truth-seeking with Devil's Advocate
- **Knowledge Graph**: Visualize relationships and connections
- **Timeline Analysis**: Temporal event correlation
- **Collaboration**: Real-time multi-user workspaces

## Authentication
All endpoints except health checks require JWT Bearer authentication.
Obtain tokens via the \`/api/v1/auth/login\` endpoint.

## Rate Limiting
- Standard endpoints: 100 requests per minute per IP
- Auth endpoints: 10 requests per minute per IP
- Upload endpoints: 20 requests per minute per IP
    `,
    )
    .setVersion("1.0.0")
    .setContact("VERO Team", "https://aletheia.dev", "support@vero.dev")
    .setLicense("MIT", "https://opensource.org/licenses/MIT")
    .addBearerAuth(
      {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
        name: "Authorization",
        description: "Enter JWT token",
        in: "header",
      },
      "JWT-auth",
    )
    .addTag("auth", "Authentication and authorization")
    .addTag("cases", "Case management")
    .addTag("evidence", "Evidence processing and analysis")
    .addTag("hypotheses", "Hypothesis generation and testing")
    .addTag("graph", "Knowledge graph operations")
    .addTag("timeline", "Timeline and temporal analysis")
    .addTag("collaboration", "Real-time collaboration")
    .addTag("search", "Full-text and semantic search")
    .addTag("health", "Health and readiness checks")
    .addServer("http://localhost:51000", "Development")
    .addServer("https://api.aletheia.dev", "Production")
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup("api/docs", app, document, {
    swaggerOptions: {
      persistAuthorization: true,
      docExpansion: "none",
      filter: true,
      showRequestDuration: true,
      syntaxHighlight: {
        activate: true,
        theme: "nord",
      },
    },
    customCss: ".swagger-ui .topbar { display: none }",
    customSiteTitle: "VERO API Documentation",
  });

  // Graceful shutdown
  app.enableShutdownHooks();

  const port = configService.get<number>("PORT", 51000);
  const host = configService.get<string>("HOST", "0.0.0.0");

  await app.listen(port, host);

  logger.log(`VERO Gateway materialized on ${host}:${port}`);
  logger.log(`API Documentation: http://${host}:${port}/api/docs`);
  logger.log(`Health Check: http://${host}:${port}/health`);
}

bootstrap().catch((error) => {
  const logger = new Logger("Bootstrap");
  logger.error("Failed to materialize gateway", error);
  process.exit(1);
});
