import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from "@nestjs/common";
import { Request, Response } from "express";
import { TrackedRequest } from "../middleware/request-logger.middleware";

/**
 * Standard error response structure
 */
interface ErrorResponse {
  statusCode: number;
  error: string;
  message: string | string[];
  path: string;
  timestamp: string;
  correlationId?: string;
  requestId?: string;
  details?: Record<string, unknown>;
}

/**
 * HTTP Exception Filter
 *
 * Provides standardized error responses with:
 * - Consistent error structure across all endpoints
 * - Correlation ID tracking for debugging
 * - Stack trace logging (not exposed to client)
 * - Error classification and messaging
 */
@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger("ExceptionFilter");

  catch(exception: HttpException, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<TrackedRequest>();

    const status = exception.getStatus();
    const exceptionResponse = exception.getResponse();

    // Extract error details
    const errorDetails = this.extractErrorDetails(exceptionResponse);
    const errorName = this.getErrorName(status);

    // Build standardized error response
    const errorResponse: ErrorResponse = {
      statusCode: status,
      error: errorName,
      message: errorDetails.message,
      path: request.originalUrl || request.url,
      timestamp: new Date().toISOString(),
      correlationId: request.correlationId,
      requestId: request.requestId,
    };

    // Include additional details if present
    if (errorDetails.details && Object.keys(errorDetails.details).length > 0) {
      errorResponse.details = errorDetails.details;
    }

    // Log the error with context
    this.logError(exception, request, status, errorDetails.message);

    // Send response
    response.status(status).json(errorResponse);
  }

  /**
   * Extract error message and details from exception response
   */
  private extractErrorDetails(exceptionResponse: string | object): {
    message: string | string[];
    details: Record<string, unknown>;
  } {
    if (typeof exceptionResponse === "string") {
      return { message: exceptionResponse, details: {} };
    }

    const response = exceptionResponse as Record<string, unknown>;
    const message = response.message || "An error occurred";
    const details: Record<string, unknown> = {};

    // Extract known detail fields
    if (response.error && typeof response.error === "string") {
      // Skip - already using getErrorName
    }
    if (response.code) details.code = response.code;
    if (response.retryAfter) details.retryAfter = response.retryAfter;
    if (response.validationErrors)
      details.validationErrors = response.validationErrors;

    return {
      message: Array.isArray(message) ? message : String(message),
      details,
    };
  }

  /**
   * Get human-readable error name from status code
   */
  private getErrorName(status: number): string {
    const errorNames: Record<number, string> = {
      [HttpStatus.BAD_REQUEST]: "Bad Request",
      [HttpStatus.UNAUTHORIZED]: "Unauthorized",
      [HttpStatus.FORBIDDEN]: "Forbidden",
      [HttpStatus.NOT_FOUND]: "Not Found",
      [HttpStatus.METHOD_NOT_ALLOWED]: "Method Not Allowed",
      [HttpStatus.NOT_ACCEPTABLE]: "Not Acceptable",
      [HttpStatus.REQUEST_TIMEOUT]: "Request Timeout",
      [HttpStatus.CONFLICT]: "Conflict",
      [HttpStatus.GONE]: "Gone",
      [HttpStatus.PAYLOAD_TOO_LARGE]: "Payload Too Large",
      [HttpStatus.UNSUPPORTED_MEDIA_TYPE]: "Unsupported Media Type",
      [HttpStatus.UNPROCESSABLE_ENTITY]: "Unprocessable Entity",
      [HttpStatus.TOO_MANY_REQUESTS]: "Too Many Requests",
      [HttpStatus.INTERNAL_SERVER_ERROR]: "Internal Server Error",
      [HttpStatus.NOT_IMPLEMENTED]: "Not Implemented",
      [HttpStatus.BAD_GATEWAY]: "Bad Gateway",
      [HttpStatus.SERVICE_UNAVAILABLE]: "Service Unavailable",
      [HttpStatus.GATEWAY_TIMEOUT]: "Gateway Timeout",
    };

    return errorNames[status] || "Error";
  }

  /**
   * Log error with appropriate severity
   */
  private logError(
    exception: HttpException,
    request: TrackedRequest,
    status: number,
    message: string | string[],
  ): void {
    const logData = {
      type: "http-exception",
      correlationId: request.correlationId,
      requestId: request.requestId,
      method: request.method,
      path: request.originalUrl || request.url,
      statusCode: status,
      message: Array.isArray(message) ? message.join("; ") : message,
      stack: exception.stack,
      timestamp: new Date().toISOString(),
    };

    if (status >= 500) {
      this.logger.error(logData);
    } else if (status >= 400) {
      this.logger.warn(logData);
    } else {
      this.logger.log(logData);
    }
  }
}
