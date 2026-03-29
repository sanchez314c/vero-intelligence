/**
 * VERO API Gateway
 *
 * Main entry point for the API Gateway service.
 * Re-exports all public components for external consumption.
 */

// Application Module
export { AppModule } from "./app.module";

// Middleware
export {
  RequestLoggerMiddleware,
  TrackedRequest,
} from "./middleware/request-logger.middleware";
export { CorsMiddleware } from "./middleware/cors.middleware";
export { RateLimitMiddleware } from "./middleware/rate-limit.middleware";

// Filters
export { HttpExceptionFilter } from "./filters/http-exception.filter";
export { ValidationExceptionFilter } from "./filters/validation.filter";

// Interceptors
export { ResponseInterceptor } from "./interceptors/response.interceptor";
export { TimeoutInterceptor } from "./interceptors/timeout.interceptor";

// Pipes
export {
  ZodValidationPipe,
  createValidationPipe,
  UseZodValidation,
} from "./pipes/zod-validation.pipe";

// Health
export { HealthController } from "./health/health.controller";

// Bootstrap
export { bootstrap } from "./main";
