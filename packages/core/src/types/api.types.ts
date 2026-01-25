import { z } from "zod";

/**
 * Pagination parameters for list queries
 */
export const PaginationParamsSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  offset: z.coerce.number().int().nonnegative().optional(),
});

export type PaginationParams = z.infer<typeof PaginationParamsSchema>;

/**
 * Pagination metadata in responses
 */
export const PaginationMetaSchema = z.object({
  page: z.number().int().positive(),
  limit: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
  hasNextPage: z.boolean(),
  hasPreviousPage: z.boolean(),
});

export type PaginationMeta = z.infer<typeof PaginationMetaSchema>;

/**
 * Sort direction
 */
export const SortDirection = {
  ASC: "ASC",
  DESC: "DESC",
} as const;

export type SortDirection = (typeof SortDirection)[keyof typeof SortDirection];

export const SortDirectionSchema = z.enum(["ASC", "DESC"]);

/**
 * Sort parameters for list queries
 */
export const SortParamsSchema = z.object({
  field: z.string(),
  direction: SortDirectionSchema.default("ASC"),
});

export type SortParams = z.infer<typeof SortParamsSchema>;

/**
 * Filter operators for query building
 */
export const FilterOperator = {
  EQ: "EQ",
  NEQ: "NEQ",
  GT: "GT",
  GTE: "GTE",
  LT: "LT",
  LTE: "LTE",
  IN: "IN",
  NIN: "NIN",
  CONTAINS: "CONTAINS",
  STARTS_WITH: "STARTS_WITH",
  ENDS_WITH: "ENDS_WITH",
  IS_NULL: "IS_NULL",
  IS_NOT_NULL: "IS_NOT_NULL",
  BETWEEN: "BETWEEN",
} as const;

export type FilterOperator =
  (typeof FilterOperator)[keyof typeof FilterOperator];

export const FilterOperatorSchema = z.enum([
  "EQ",
  "NEQ",
  "GT",
  "GTE",
  "LT",
  "LTE",
  "IN",
  "NIN",
  "CONTAINS",
  "STARTS_WITH",
  "ENDS_WITH",
  "IS_NULL",
  "IS_NOT_NULL",
  "BETWEEN",
]);

/**
 * Filter parameters for query building
 */
export const FilterParamsSchema = z.object({
  field: z.string(),
  operator: FilterOperatorSchema,
  value: z.unknown(),
});

export type FilterParams = z.infer<typeof FilterParamsSchema>;

/**
 * Query parameters combining pagination, sort, and filters
 */
export const QueryParamsSchema = z.object({
  pagination: PaginationParamsSchema.optional(),
  sort: z.array(SortParamsSchema).optional(),
  filters: z.array(FilterParamsSchema).optional(),
  search: z.string().optional(),
  include: z.array(z.string()).optional(),
});

export type QueryParams = z.infer<typeof QueryParamsSchema>;

/**
 * API error codes
 */
export const ApiErrorCode = {
  VALIDATION_ERROR: "VALIDATION_ERROR",
  NOT_FOUND: "NOT_FOUND",
  UNAUTHORIZED: "UNAUTHORIZED",
  FORBIDDEN: "FORBIDDEN",
  CONFLICT: "CONFLICT",
  RATE_LIMITED: "RATE_LIMITED",
  INTERNAL_ERROR: "INTERNAL_ERROR",
  SERVICE_UNAVAILABLE: "SERVICE_UNAVAILABLE",
  BAD_REQUEST: "BAD_REQUEST",
  TIMEOUT: "TIMEOUT",
  PAYLOAD_TOO_LARGE: "PAYLOAD_TOO_LARGE",
  UNPROCESSABLE_ENTITY: "UNPROCESSABLE_ENTITY",
} as const;

export type ApiErrorCode = (typeof ApiErrorCode)[keyof typeof ApiErrorCode];

export const ApiErrorCodeSchema = z.enum([
  "VALIDATION_ERROR",
  "NOT_FOUND",
  "UNAUTHORIZED",
  "FORBIDDEN",
  "CONFLICT",
  "RATE_LIMITED",
  "INTERNAL_ERROR",
  "SERVICE_UNAVAILABLE",
  "BAD_REQUEST",
  "TIMEOUT",
  "PAYLOAD_TOO_LARGE",
  "UNPROCESSABLE_ENTITY",
]);

/**
 * Validation error detail
 */
export const ValidationErrorDetailSchema = z.object({
  field: z.string(),
  message: z.string(),
  code: z.string().optional(),
  received: z.unknown().optional(),
  expected: z.unknown().optional(),
});

export type ValidationErrorDetail = z.infer<typeof ValidationErrorDetailSchema>;

/**
 * API error schema
 */
export const ApiErrorSchema = z.object({
  code: ApiErrorCodeSchema,
  message: z.string(),
  details: z.record(z.string(), z.unknown()).optional(),
  validationErrors: z.array(ValidationErrorDetailSchema).optional(),
  stack: z.string().optional(),
  requestId: z.string().uuid().optional(),
  timestamp: z.coerce.date(),
});

export type ApiError = z.infer<typeof ApiErrorSchema>;

/**
 * Generic API response wrapper
 */
export const ApiResponseSchema = <T extends z.ZodTypeAny>(dataSchema: T) =>
  z.object({
    success: z.literal(true),
    data: dataSchema,
    pagination: PaginationMetaSchema.optional(),
    meta: z
      .object({
        requestId: z.string().uuid(),
        timestamp: z.coerce.date(),
        duration: z.number().nonnegative().optional(),
      })
      .optional(),
  });

/**
 * API error response wrapper
 */
export const ApiErrorResponseSchema = z.object({
  success: z.literal(false),
  error: ApiErrorSchema,
  meta: z
    .object({
      requestId: z.string().uuid(),
      timestamp: z.coerce.date(),
    })
    .optional(),
});

export type ApiErrorResponse = z.infer<typeof ApiErrorResponseSchema>;

/**
 * Type helper for API responses
 */
export type ApiResponse<T> =
  | {
      success: true;
      data: T;
      pagination?: PaginationMeta;
      meta?: {
        requestId: string;
        timestamp: Date;
        duration?: number;
      };
    }
  | ApiErrorResponse;

/**
 * Batch operation request
 */
export const BatchOperationSchema = z.object({
  operations: z.array(
    z.object({
      id: z.string(),
      method: z.enum(["CREATE", "UPDATE", "DELETE"]),
      resourceType: z.string(),
      resourceId: z.string().uuid().optional(),
      data: z.record(z.string(), z.unknown()).optional(),
    }),
  ),
  transactional: z.boolean().default(false),
  stopOnError: z.boolean().default(true),
});

export type BatchOperation = z.infer<typeof BatchOperationSchema>;

/**
 * Batch operation result
 */
export const BatchResultSchema = z.object({
  results: z.array(
    z.object({
      id: z.string(),
      success: z.boolean(),
      data: z.unknown().optional(),
      error: ApiErrorSchema.optional(),
    }),
  ),
  totalOperations: z.number().int().positive(),
  successfulOperations: z.number().int().nonnegative(),
  failedOperations: z.number().int().nonnegative(),
});

export type BatchResult = z.infer<typeof BatchResultSchema>;

/**
 * Webhook event payload
 */
export const WebhookEventSchema = z.object({
  id: z.string().uuid(),
  type: z.string(),
  resourceType: z.string(),
  resourceId: z.string().uuid(),
  organizationId: z.string().uuid(),
  data: z.record(z.string(), z.unknown()),
  previousData: z.record(z.string(), z.unknown()).optional(),
  timestamp: z.coerce.date(),
  version: z.string().default("1.0"),
});

export type WebhookEvent = z.infer<typeof WebhookEventSchema>;

/**
 * Health check response
 */
export const HealthCheckSchema = z.object({
  status: z.enum(["healthy", "degraded", "unhealthy"]),
  version: z.string(),
  uptime: z.number().nonnegative(),
  timestamp: z.coerce.date(),
  services: z.record(
    z.string(),
    z.object({
      status: z.enum(["healthy", "degraded", "unhealthy"]),
      latencyMs: z.number().nonnegative().optional(),
      message: z.string().optional(),
    }),
  ),
});

export type HealthCheck = z.infer<typeof HealthCheckSchema>;

/**
 * Rate limit information
 */
export const RateLimitInfoSchema = z.object({
  limit: z.number().int().positive(),
  remaining: z.number().int().nonnegative(),
  reset: z.coerce.date(),
  retryAfter: z.number().int().nonnegative().optional(),
});

export type RateLimitInfo = z.infer<typeof RateLimitInfoSchema>;

/**
 * API request context
 */
export const RequestContextSchema = z.object({
  requestId: z.string().uuid(),
  userId: z.string().uuid().optional(),
  organizationId: z.string().uuid().optional(),
  sessionId: z.string().uuid().optional(),
  ipAddress: z.string().ip().optional(),
  userAgent: z.string().optional(),
  timestamp: z.coerce.date(),
  traceId: z.string().optional(),
  spanId: z.string().optional(),
});

export type RequestContext = z.infer<typeof RequestContextSchema>;

/**
 * File upload request
 */
export const FileUploadRequestSchema = z.object({
  filename: z.string().max(255),
  contentType: z.string(),
  size: z.number().int().positive(),
  checksum: z.string().optional(),
});

export type FileUploadRequest = z.infer<typeof FileUploadRequestSchema>;

/**
 * File upload response with presigned URL
 */
export const FileUploadResponseSchema = z.object({
  uploadUrl: z.string().url(),
  fileId: z.string().uuid(),
  expiresAt: z.coerce.date(),
  fields: z.record(z.string(), z.string()).optional(),
});

export type FileUploadResponse = z.infer<typeof FileUploadResponseSchema>;

/**
 * Search request
 */
export const SearchRequestSchema = z.object({
  query: z.string().min(1).max(500),
  resourceTypes: z.array(z.string()).optional(),
  filters: z.array(FilterParamsSchema).optional(),
  pagination: PaginationParamsSchema.optional(),
  highlight: z.boolean().default(false),
  fuzzy: z.boolean().default(false),
  minScore: z.number().min(0).max(1).optional(),
});

export type SearchRequest = z.infer<typeof SearchRequestSchema>;

/**
 * Search result item
 */
export const SearchResultItemSchema = z.object({
  id: z.string().uuid(),
  resourceType: z.string(),
  score: z.number().min(0).max(1),
  highlights: z.record(z.string(), z.array(z.string())).optional(),
  data: z.record(z.string(), z.unknown()),
});

export type SearchResultItem = z.infer<typeof SearchResultItemSchema>;

/**
 * Search response
 */
export const SearchResponseSchema = z.object({
  results: z.array(SearchResultItemSchema),
  pagination: PaginationMetaSchema,
  facets: z
    .record(
      z.string(),
      z.array(
        z.object({
          value: z.string(),
          count: z.number().int().nonnegative(),
        }),
      ),
    )
    .optional(),
  took: z.number().int().nonnegative(),
});

export type SearchResponse = z.infer<typeof SearchResponseSchema>;
