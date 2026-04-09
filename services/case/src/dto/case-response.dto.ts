/**
 * Case Response DTO
 *
 * Data transfer objects for case API responses.
 * Includes schemas for single case, list, and pagination metadata.
 *
 * @module @vero/case-service/dto
 */

import { z } from "zod";
import {
  CaseEntitySchema,
  CaseWithCountsSchema,
  CaseStatus,
  CasePriority,
  CaseClassification,
} from "../entities/case.entity";

/**
 * Standard API response wrapper
 */
export const ApiResponseSchema = <T extends z.ZodTypeAny>(dataSchema: T) =>
  z.object({
    success: z.boolean(),
    data: dataSchema.optional(),
    error: z
      .object({
        code: z.string(),
        message: z.string(),
        details: z.unknown().optional(),
      })
      .optional(),
    meta: z.record(z.unknown()).optional(),
  });

/**
 * Single case response schema
 */
export const CaseResponseSchema = CaseWithCountsSchema.extend({
  /** Computed field: whether case is overdue */
  isOverdue: z.boolean(),

  /** Computed field: days until due (negative if overdue) */
  daysUntilDue: z.number().nullable(),
});

export type CaseResponse = z.infer<typeof CaseResponseSchema>;

/**
 * Case summary for list views (lighter weight)
 */
export const CaseSummaryResponseSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  status: z.string() as z.ZodType<CaseStatus>,
  priority: z.string() as z.ZodType<CasePriority>,
  classification: z.string() as z.ZodType<CaseClassification>,
  assignedToId: z.string().uuid().nullable(),
  evidenceCount: z.number().int().nonnegative(),
  dueDate: z.coerce.date().nullable(),
  isOverdue: z.boolean(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export type CaseSummaryResponse = z.infer<typeof CaseSummaryResponseSchema>;

/**
 * Pagination metadata
 */
export const PaginationMetaSchema = z.object({
  /** Current page number (1-indexed) */
  page: z.number().int().positive(),

  /** Items per page */
  limit: z.number().int().positive(),

  /** Total items matching filter */
  totalItems: z.number().int().nonnegative(),

  /** Total pages */
  totalPages: z.number().int().nonnegative(),

  /** Whether there are more pages */
  hasNextPage: z.boolean(),

  /** Whether there are previous pages */
  hasPreviousPage: z.boolean(),
});

export type PaginationMeta = z.infer<typeof PaginationMetaSchema>;

/**
 * Paginated case list response
 */
export const CaseListResponseSchema = z.object({
  items: z.array(CaseSummaryResponseSchema),
  pagination: PaginationMetaSchema,
});

export type CaseListResponse = z.infer<typeof CaseListResponseSchema>;

/**
 * Status transition history item
 */
export const StatusHistoryItemSchema = z.object({
  id: z.string().uuid(),
  fromStatus: z.string().nullable() as z.ZodType<CaseStatus | null>,
  toStatus: z.string() as z.ZodType<CaseStatus>,
  changedById: z.string().uuid(),
  changedByName: z.string().optional(),
  reason: z.string().nullable(),
  createdAt: z.coerce.date(),
});

export type StatusHistoryItem = z.infer<typeof StatusHistoryItemSchema>;

/**
 * Assignment history item
 */
export const AssignmentHistoryItemSchema = z.object({
  id: z.string().uuid(),
  fromUserId: z.string().uuid().nullable(),
  fromUserName: z.string().nullable().optional(),
  toUserId: z.string().uuid().nullable(),
  toUserName: z.string().nullable().optional(),
  assignedById: z.string().uuid(),
  assignedByName: z.string().optional(),
  reason: z.string().nullable(),
  createdAt: z.coerce.date(),
});

export type AssignmentHistoryItem = z.infer<typeof AssignmentHistoryItemSchema>;

/**
 * Case with full history
 */
export const CaseWithHistoryResponseSchema = CaseResponseSchema.extend({
  statusHistory: z.array(StatusHistoryItemSchema),
  assignmentHistory: z.array(AssignmentHistoryItemSchema),
});

export type CaseWithHistoryResponse = z.infer<
  typeof CaseWithHistoryResponseSchema
>;

/**
 * Create pagination metadata from query results
 *
 * @param totalItems - Total items matching filter
 * @param page - Current page
 * @param limit - Items per page
 * @returns PaginationMeta object
 */
export function createPaginationMeta(
  totalItems: number,
  page: number,
  limit: number,
): PaginationMeta {
  const totalPages = Math.ceil(totalItems / limit);

  return {
    page,
    limit,
    totalItems,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
  };
}

/**
 * Transform case entity to response DTO
 *
 * @param caseEntity - Raw case entity
 * @param counts - Relationship counts
 * @returns Case response with computed fields
 */
export function toCaseResponse(
  caseEntity: z.infer<typeof CaseEntitySchema>,
  counts: {
    evidenceCount: number;
    hypothesisCount: number;
    timelineEventCount: number;
  },
): CaseResponse {
  const now = new Date();
  const dueDate = caseEntity.dueDate;

  let isOverdue = false;
  let daysUntilDue: number | null = null;

  if (dueDate) {
    const msPerDay = 24 * 60 * 60 * 1000;
    daysUntilDue = Math.ceil((dueDate.getTime() - now.getTime()) / msPerDay);
    isOverdue = daysUntilDue < 0 && caseEntity.status !== "CLOSED";
  }

  return {
    ...caseEntity,
    ...counts,
    isOverdue,
    daysUntilDue,
  };
}

/**
 * Transform case entity to summary response DTO
 *
 * @param caseEntity - Raw case entity
 * @param evidenceCount - Evidence count for the case
 * @returns Case summary response
 */
export function toCaseSummaryResponse(
  caseEntity: z.infer<typeof CaseEntitySchema>,
  evidenceCount: number,
): CaseSummaryResponse {
  const now = new Date();
  const dueDate = caseEntity.dueDate;

  let isOverdue = false;

  if (dueDate) {
    const msPerDay = 24 * 60 * 60 * 1000;
    const daysUntilDue = Math.ceil(
      (dueDate.getTime() - now.getTime()) / msPerDay,
    );
    isOverdue = daysUntilDue < 0 && caseEntity.status !== "CLOSED";
  }

  return {
    id: caseEntity.id,
    title: caseEntity.title,
    status: caseEntity.status,
    priority: caseEntity.priority,
    classification: caseEntity.classification,
    assignedToId: caseEntity.assignedToId,
    evidenceCount,
    dueDate: caseEntity.dueDate,
    isOverdue,
    createdAt: caseEntity.createdAt,
    updatedAt: caseEntity.updatedAt,
  };
}

/**
 * Error response codes
 */
export const CaseErrorCodes = {
  CASE_NOT_FOUND: "CASE_NOT_FOUND",
  INVALID_STATUS_TRANSITION: "INVALID_STATUS_TRANSITION",
  INSUFFICIENT_PERMISSIONS: "INSUFFICIENT_PERMISSIONS",
  INSUFFICIENT_CLEARANCE: "INSUFFICIENT_CLEARANCE",
  CASE_ALREADY_CLOSED: "CASE_ALREADY_CLOSED",
  VALIDATION_ERROR: "VALIDATION_ERROR",
  ASSIGNMENT_FAILED: "ASSIGNMENT_FAILED",
  USER_NOT_FOUND: "USER_NOT_FOUND",
} as const;

export type CaseErrorCode =
  (typeof CaseErrorCodes)[keyof typeof CaseErrorCodes];

/**
 * Create error response
 *
 * @param code - Error code
 * @param message - Human-readable message
 * @param details - Additional error details
 * @returns Error response object
 */
export function createCaseErrorResponse(
  code: CaseErrorCode,
  message: string,
  details?: unknown,
): {
  success: false;
  error: {
    code: CaseErrorCode;
    message: string;
    details?: unknown;
  };
} {
  return {
    success: false,
    error: {
      code,
      message,
      ...(details !== undefined && { details }),
    },
  };
}

/**
 * Create success response
 *
 * @param data - Response data
 * @param meta - Optional metadata
 * @returns Success response object
 */
export function createCaseSuccessResponse<T>(
  data: T,
  meta?: Record<string, unknown>,
): {
  success: true;
  data: T;
  meta?: Record<string, unknown>;
} {
  return {
    success: true,
    data,
    ...(meta !== undefined && { meta }),
  };
}
