import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpStatus,
  Logger,
  BadRequestException,
} from "@nestjs/common";
import { Response } from "express";
import { ZodError } from "zod";
import { TrackedRequest } from "../middleware/request-logger.middleware";

/**
 * Validation error detail structure
 */
interface ValidationErrorDetail {
  field: string;
  message: string;
  code: string;
  received?: unknown;
  expected?: string;
}

/**
 * Validation error response structure
 */
interface ValidationErrorResponse {
  statusCode: number;
  error: string;
  message: string;
  path: string;
  timestamp: string;
  correlationId?: string;
  requestId?: string;
  validationErrors: ValidationErrorDetail[];
}

/**
 * Validation Exception Filter
 *
 * Specialized filter for validation errors providing:
 * - Detailed field-level error information
 * - Zod error transformation
 * - Class-validator error support
 * - Consistent validation error format
 */
@Catch(ZodError, BadRequestException)
export class ValidationExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger("ValidationFilter");

  catch(exception: ZodError | BadRequestException, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<TrackedRequest>();

    const validationErrors = this.extractValidationErrors(exception);

    const errorResponse: ValidationErrorResponse = {
      statusCode: HttpStatus.BAD_REQUEST,
      error: "Validation Error",
      message: "Request validation failed",
      path: request.originalUrl || request.url,
      timestamp: new Date().toISOString(),
      correlationId: request.correlationId,
      requestId: request.requestId,
      validationErrors,
    };

    // Log validation errors
    this.logger.warn({
      type: "validation-error",
      correlationId: request.correlationId,
      requestId: request.requestId,
      method: request.method,
      path: request.originalUrl || request.url,
      errorCount: validationErrors.length,
      errors: validationErrors,
    });

    response.status(HttpStatus.BAD_REQUEST).json(errorResponse);
  }

  /**
   * Extract validation errors from different exception types
   */
  private extractValidationErrors(
    exception: ZodError | BadRequestException,
  ): ValidationErrorDetail[] {
    if (exception instanceof ZodError) {
      return this.transformZodErrors(exception);
    }

    return this.transformBadRequestErrors(exception);
  }

  /**
   * Transform Zod validation errors
   */
  private transformZodErrors(error: ZodError): ValidationErrorDetail[] {
    return error.errors.map((issue) => {
      const field = issue.path.join(".");

      const detail: ValidationErrorDetail = {
        field: field || "root",
        message: issue.message,
        code: issue.code,
      };

      // Add received value for type errors
      if ("received" in issue) {
        detail.received = issue.received;
      }

      // Add expected type for type errors
      if ("expected" in issue) {
        detail.expected = String(issue.expected);
      }

      return detail;
    });
  }

  /**
   * Transform BadRequestException validation errors
   */
  private transformBadRequestErrors(
    exception: BadRequestException,
  ): ValidationErrorDetail[] {
    const response = exception.getResponse();

    if (typeof response === "string") {
      return [
        {
          field: "unknown",
          message: response,
          code: "invalid_input",
        },
      ];
    }

    const responseObj = response as Record<string, unknown>;
    const message = responseObj.message;

    // Handle array of validation messages
    if (Array.isArray(message)) {
      return message.map((msg, index) => {
        if (typeof msg === "string") {
          // Parse field from message if possible (e.g., "email must be valid")
          const fieldMatch = msg.match(/^(\w+)\s/);
          return {
            field: fieldMatch ? fieldMatch[1] : `field_${index}`,
            message: msg,
            code: "validation_error",
          };
        }

        // Handle structured validation error
        if (typeof msg === "object" && msg !== null) {
          const errorObj = msg as Record<string, unknown>;
          return {
            field: String(
              errorObj.property || errorObj.field || `field_${index}`,
            ),
            message: String(
              errorObj.message || errorObj.constraints || "Validation failed",
            ),
            code: String(errorObj.code || "validation_error"),
          };
        }

        return {
          field: `field_${index}`,
          message: String(msg),
          code: "validation_error",
        };
      });
    }

    // Handle single message
    return [
      {
        field: "unknown",
        message: String(message || "Validation failed"),
        code: "validation_error",
      },
    ];
  }
}
