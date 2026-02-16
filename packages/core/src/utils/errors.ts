/**
 * Base application error class
 * All custom errors extend from this class
 */
export class AppError extends Error {
  public readonly code: string;
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly details: Record<string, unknown> | undefined;
  public readonly timestamp: Date;

  constructor(
    message: string,
    code: string,
    statusCode: number,
    details?: Record<string, unknown>,
    isOperational = true,
  ) {
    super(message);
    this.name = this.constructor.name;
    this.code = code;
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    this.details = details;
    this.timestamp = new Date();

    Error.captureStackTrace(this, this.constructor);
  }

  /**
   * Convert to plain object for JSON serialization
   */
  toJSON(): Record<string, unknown> {
    return {
      name: this.name,
      code: this.code,
      message: this.message,
      statusCode: this.statusCode,
      details: this.details,
      timestamp: this.timestamp.toISOString(),
      ...(process.env["NODE_ENV"] === "development" && { stack: this.stack }),
    };
  }
}

/**
 * Validation error for invalid input data
 */
export class ValidationError extends AppError {
  public readonly errors: Array<{
    field: string;
    message: string;
    code?: string;
  }>;

  constructor(
    message: string,
    errors: Array<{ field: string; message: string; code?: string }> = [],
    details?: Record<string, unknown>,
  ) {
    super(message, "VALIDATION_ERROR", 400, details);
    this.errors = errors;
  }

  override toJSON(): Record<string, unknown> {
    return {
      ...super.toJSON(),
      errors: this.errors,
    };
  }
}

/**
 * Not found error for missing resources
 */
export class NotFoundError extends AppError {
  public readonly resourceType: string;
  public readonly resourceId: string;

  constructor(
    resourceType: string,
    resourceId: string,
    details?: Record<string, unknown>,
  ) {
    super(
      `${resourceType} with ID '${resourceId}' not found`,
      "NOT_FOUND",
      404,
      details,
    );
    this.resourceType = resourceType;
    this.resourceId = resourceId;
  }

  override toJSON(): Record<string, unknown> {
    return {
      ...super.toJSON(),
      resourceType: this.resourceType,
      resourceId: this.resourceId,
    };
  }
}

/**
 * Unauthorized error for authentication failures
 */
export class UnauthorizedError extends AppError {
  public readonly reason: string;

  constructor(
    message = "Authentication required",
    reason = "INVALID_CREDENTIALS",
    details?: Record<string, unknown>,
  ) {
    super(message, "UNAUTHORIZED", 401, details);
    this.reason = reason;
  }

  override toJSON(): Record<string, unknown> {
    return {
      ...super.toJSON(),
      reason: this.reason,
    };
  }
}

/**
 * Forbidden error for authorization failures
 */
export class ForbiddenError extends AppError {
  public readonly requiredPermission: string | undefined;
  public readonly resource: string | undefined;

  constructor(
    message = "Access denied",
    requiredPermission?: string,
    resource?: string,
    details?: Record<string, unknown>,
  ) {
    super(message, "FORBIDDEN", 403, details);
    this.requiredPermission = requiredPermission;
    this.resource = resource;
  }

  override toJSON(): Record<string, unknown> {
    return {
      ...super.toJSON(),
      requiredPermission: this.requiredPermission,
      resource: this.resource,
    };
  }
}

/**
 * Conflict error for resource conflicts (e.g., duplicate entries)
 */
export class ConflictError extends AppError {
  public readonly conflictingField: string | undefined;
  public readonly existingValue: string | undefined;

  constructor(
    message: string,
    conflictingField?: string,
    existingValue?: string,
    details?: Record<string, unknown>,
  ) {
    super(message, "CONFLICT", 409, details);
    this.conflictingField = conflictingField;
    this.existingValue = existingValue;
  }

  override toJSON(): Record<string, unknown> {
    return {
      ...super.toJSON(),
      conflictingField: this.conflictingField,
      existingValue: this.existingValue,
    };
  }
}

/**
 * Rate limit error for throttled requests
 */
export class RateLimitError extends AppError {
  public readonly retryAfter: number;
  public readonly limit: number;
  public readonly remaining: number;

  constructor(
    retryAfter: number,
    limit: number,
    remaining = 0,
    details?: Record<string, unknown>,
  ) {
    super(
      `Rate limit exceeded. Retry after ${retryAfter} seconds`,
      "RATE_LIMITED",
      429,
      details,
    );
    this.retryAfter = retryAfter;
    this.limit = limit;
    this.remaining = remaining;
  }

  override toJSON(): Record<string, unknown> {
    return {
      ...super.toJSON(),
      retryAfter: this.retryAfter,
      limit: this.limit,
      remaining: this.remaining,
    };
  }
}

/**
 * Internal server error for unexpected failures
 */
export class InternalError extends AppError {
  constructor(
    message = "An unexpected error occurred",
    details?: Record<string, unknown>,
  ) {
    super(message, "INTERNAL_ERROR", 500, details, false);
  }
}

/**
 * Service unavailable error for maintenance or overload
 */
export class ServiceUnavailableError extends AppError {
  public readonly retryAfter: number | undefined;

  constructor(
    message = "Service temporarily unavailable",
    retryAfter?: number,
    details?: Record<string, unknown>,
  ) {
    super(message, "SERVICE_UNAVAILABLE", 503, details);
    this.retryAfter = retryAfter;
  }

  override toJSON(): Record<string, unknown> {
    return {
      ...super.toJSON(),
      retryAfter: this.retryAfter,
    };
  }
}

/**
 * Timeout error for operations that exceed time limits
 */
export class TimeoutError extends AppError {
  public readonly timeoutMs: number;
  public readonly operation: string;

  constructor(
    operation: string,
    timeoutMs: number,
    details?: Record<string, unknown>,
  ) {
    super(
      `Operation '${operation}' timed out after ${timeoutMs}ms`,
      "TIMEOUT",
      408,
      details,
    );
    this.operation = operation;
    this.timeoutMs = timeoutMs;
  }

  override toJSON(): Record<string, unknown> {
    return {
      ...super.toJSON(),
      operation: this.operation,
      timeoutMs: this.timeoutMs,
    };
  }
}

/**
 * Bad request error for malformed requests
 */
export class BadRequestError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, "BAD_REQUEST", 400, details);
  }
}

/**
 * Payload too large error for oversized requests
 */
export class PayloadTooLargeError extends AppError {
  public readonly maxSize: number;
  public readonly actualSize: number;

  constructor(
    maxSize: number,
    actualSize: number,
    details?: Record<string, unknown>,
  ) {
    super(
      `Payload size ${actualSize} exceeds maximum allowed size of ${maxSize}`,
      "PAYLOAD_TOO_LARGE",
      413,
      details,
    );
    this.maxSize = maxSize;
    this.actualSize = actualSize;
  }

  override toJSON(): Record<string, unknown> {
    return {
      ...super.toJSON(),
      maxSize: this.maxSize,
      actualSize: this.actualSize,
    };
  }
}

/**
 * Unprocessable entity error for valid but semantically incorrect requests
 */
export class UnprocessableEntityError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, "UNPROCESSABLE_ENTITY", 422, details);
  }
}

// ============================================================================
// Error Factory Functions
// ============================================================================

/**
 * Create a validation error with field errors
 */
export function createValidationError(
  errors: Array<{ field: string; message: string; code?: string }>,
  details?: Record<string, unknown>,
): ValidationError {
  return new ValidationError("Validation failed", errors, details);
}

/**
 * Create a not found error for a resource
 */
export function createNotFoundError(
  resourceType: string,
  resourceId: string,
): NotFoundError {
  return new NotFoundError(resourceType, resourceId);
}

/**
 * Create an unauthorized error
 */
export function createUnauthorizedError(
  message?: string,
  reason?: string,
): UnauthorizedError {
  return new UnauthorizedError(message, reason);
}

/**
 * Create a forbidden error
 */
export function createForbiddenError(
  message?: string,
  requiredPermission?: string,
  resource?: string,
): ForbiddenError {
  return new ForbiddenError(message, requiredPermission, resource);
}

/**
 * Create a conflict error
 */
export function createConflictError(
  message: string,
  conflictingField?: string,
  existingValue?: string,
): ConflictError {
  return new ConflictError(message, conflictingField, existingValue);
}

/**
 * Create a rate limit error
 */
export function createRateLimitError(
  retryAfter: number,
  limit: number,
  remaining?: number,
): RateLimitError {
  return new RateLimitError(retryAfter, limit, remaining);
}

/**
 * Create a timeout error
 */
export function createTimeoutError(
  operation: string,
  timeoutMs: number,
): TimeoutError {
  return new TimeoutError(operation, timeoutMs);
}

// ============================================================================
// Error Type Guards
// ============================================================================

/**
 * Check if an error is an AppError
 */
export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

/**
 * Check if an error is operational (expected, handled)
 */
export function isOperationalError(error: unknown): boolean {
  return isAppError(error) && error.isOperational;
}

/**
 * Check if an error is a validation error
 */
export function isValidationError(error: unknown): error is ValidationError {
  return error instanceof ValidationError;
}

/**
 * Check if an error is a not found error
 */
export function isNotFoundError(error: unknown): error is NotFoundError {
  return error instanceof NotFoundError;
}

/**
 * Check if an error is an unauthorized error
 */
export function isUnauthorizedError(
  error: unknown,
): error is UnauthorizedError {
  return error instanceof UnauthorizedError;
}

/**
 * Check if an error is a forbidden error
 */
export function isForbiddenError(error: unknown): error is ForbiddenError {
  return error instanceof ForbiddenError;
}

// ============================================================================
// Error Wrapping Utilities
// ============================================================================

/**
 * Wrap an unknown error into an AppError
 */
export function wrapError(error: unknown, defaultMessage?: string): AppError {
  if (isAppError(error)) {
    return error;
  }

  if (error instanceof Error) {
    return new InternalError(error.message || defaultMessage);
  }

  return new InternalError(defaultMessage || "An unexpected error occurred");
}

/**
 * Extract error message from unknown error
 */
export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === "string") {
    return error;
  }

  return "An unknown error occurred";
}

/**
 * Extract error code from unknown error
 */
export function getErrorCode(error: unknown): string {
  if (isAppError(error)) {
    return error.code;
  }

  return "UNKNOWN_ERROR";
}
