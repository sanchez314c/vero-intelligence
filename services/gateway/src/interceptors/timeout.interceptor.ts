import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  RequestTimeoutException,
  Logger,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Observable, throwError, TimeoutError } from "rxjs";
import { catchError, timeout } from "rxjs/operators";
import { Request } from "express";
import { TrackedRequest } from "../middleware/request-logger.middleware";

/**
 * Route timeout configuration
 */
interface TimeoutConfig {
  pattern: RegExp;
  timeout: number;
  description: string;
}

/**
 * Timeout Interceptor
 *
 * Enforces request timeouts with:
 * - Configurable default timeout
 * - Route-specific timeout overrides
 * - Detailed timeout error responses
 * - Performance logging for slow requests
 */
@Injectable()
export class TimeoutInterceptor implements NestInterceptor {
  private readonly logger = new Logger("TimeoutInterceptor");
  private readonly defaultTimeout: number;
  private readonly routeTimeouts: TimeoutConfig[];

  constructor(configService?: ConfigService) {
    // Default timeout: 30 seconds
    this.defaultTimeout =
      configService?.get<number>("timeout.default", 30000) ?? 30000;

    // Route-specific timeouts
    this.routeTimeouts = [
      {
        pattern: /\/api\/v1\/evidence\/upload/,
        timeout: configService?.get<number>("timeout.upload", 120000) ?? 120000,
        description: "File upload operations",
      },
      {
        pattern: /\/api\/v1\/search/,
        timeout: 60000,
        description: "Search operations",
      },
      {
        pattern: /\/api\/v1\/graph\/analyze/,
        timeout: 90000,
        description: "Graph analysis operations",
      },
      {
        pattern: /\/api\/v1\/hypotheses\/generate/,
        timeout: 120000,
        description: "AI hypothesis generation",
      },
      {
        pattern: /\/api\/v1\/reports\/generate/,
        timeout: 180000,
        description: "Report generation",
      },
      {
        pattern: /\/health/,
        timeout: 5000,
        description: "Health check endpoints",
      },
    ];
  }

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<TrackedRequest>();
    const path = request.originalUrl || request.url;
    const timeoutMs = this.getTimeoutForRoute(path);

    return next.handle().pipe(
      timeout(timeoutMs),
      catchError((err) => {
        if (err instanceof TimeoutError) {
          const duration = Date.now() - (request.startTime || Date.now());

          this.logger.error({
            type: "request-timeout",
            correlationId: request.correlationId,
            requestId: request.requestId,
            method: request.method,
            path,
            timeout: `${timeoutMs}ms`,
            duration: `${duration}ms`,
            timestamp: new Date().toISOString(),
          });

          return throwError(
            () =>
              new RequestTimeoutException({
                statusCode: 408,
                error: "Request Timeout",
                message: `Request exceeded timeout of ${timeoutMs}ms`,
                path,
                correlationId: request.correlationId,
                requestId: request.requestId,
              }),
          );
        }

        return throwError(() => err);
      }),
    );
  }

  /**
   * Get timeout value for specific route
   */
  private getTimeoutForRoute(path: string): number {
    for (const config of this.routeTimeouts) {
      if (config.pattern.test(path)) {
        return config.timeout;
      }
    }
    return this.defaultTimeout;
  }
}
