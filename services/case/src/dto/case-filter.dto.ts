/**
 * Case Filter DTO
 *
 * Data transfer object for case list/search filtering.
 * Supports pagination, sorting, and various filter criteria.
 *
 * @module @vero/case-service/dto
 */

import { z } from "zod";
import {
  CaseStatusSchema,
  CasePrioritySchema,
  CaseClassificationSchema,
  CASE_STATUSES,
  CASE_PRIORITIES,
  CASE_CLASSIFICATIONS,
} from "../entities/case.entity";

/**
 * Sortable fields for case listing
 */
export const CASE_SORT_FIELDS = [
  "title",
  "status",
  "priority",
  "classification",
  "createdAt",
  "updatedAt",
  "dueDate",
] as const;

export type CaseSortField = (typeof CASE_SORT_FIELDS)[number];

/**
 * Sort direction
 */
export const SORT_DIRECTIONS = ["asc", "desc"] as const;
export type SortDirection = (typeof SORT_DIRECTIONS)[number];

/**
 * Schema for case list filtering and pagination
 */
export const CaseFilterDtoSchema = z.object({
  /** Text search in title and description */
  search: z
    .string()
    .max(200, "Search query must be at most 200 characters")
    .trim()
    .optional(),

  /** Filter by status (multiple allowed) */
  status: z
    .union([CaseStatusSchema, z.array(CaseStatusSchema)])
    .optional()
    .transform((val) => (Array.isArray(val) ? val : val ? [val] : undefined)),

  /** Filter by priority (multiple allowed) */
  priority: z
    .union([CasePrioritySchema, z.array(CasePrioritySchema)])
    .optional()
    .transform((val) => (Array.isArray(val) ? val : val ? [val] : undefined)),

  /** Filter by classification (multiple allowed) */
  classification: z
    .union([CaseClassificationSchema, z.array(CaseClassificationSchema)])
    .optional()
    .transform((val) => (Array.isArray(val) ? val : val ? [val] : undefined)),

  /** Filter by organization */
  organizationId: z.string().uuid("Invalid organization ID").optional(),

  /** Filter by creator */
  createdById: z.string().uuid("Invalid creator ID").optional(),

  /** Filter by assignee */
  assignedToId: z.string().uuid("Invalid assignee ID").nullable().optional(),

  /** Filter by tag (case must have all specified tags) */
  tags: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((val) => (Array.isArray(val) ? val : val ? [val] : undefined)),

  /** Filter by due date - cases due before this date */
  dueBefore: z.coerce.date().optional(),

  /** Filter by due date - cases due after this date */
  dueAfter: z.coerce.date().optional(),

  /** Filter by creation date - created after this date */
  createdAfter: z.coerce.date().optional(),

  /** Filter by creation date - created before this date */
  createdBefore: z.coerce.date().optional(),

  /** Include soft-deleted cases (admin only) */
  includeDeleted: z.coerce.boolean().optional().default(false),

  /** Field to sort by */
  sortBy: z.enum(CASE_SORT_FIELDS).optional().default("createdAt"),

  /** Sort direction */
  sortDirection: z.enum(SORT_DIRECTIONS).optional().default("desc"),

  /** Page number (1-indexed) */
  page: z.coerce.number().int().positive().optional().default(1),

  /** Items per page (max 100) */
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});

export type CaseFilterDto = z.infer<typeof CaseFilterDtoSchema>;

/**
 * Validated filter with computed offset
 */
export interface CaseFilterWithOffset extends CaseFilterDto {
  offset: number;
}

/**
 * Validates case filter request data
 *
 * @param data - Raw input data (typically query params)
 * @returns Validated CaseFilterDto with computed offset
 * @throws ZodError if validation fails
 */
export function validateCaseFilterDto(data: unknown): CaseFilterWithOffset {
  const validated = CaseFilterDtoSchema.parse(data);
  return {
    ...validated,
    offset: (validated.page - 1) * validated.limit,
  };
}

/**
 * Safely validates case filter request data
 *
 * @param data - Raw input data to validate
 * @returns Result object with success status and data or error
 */
export function safeValidateCaseFilterDto(
  data: unknown,
): z.SafeParseReturnType<unknown, CaseFilterDto> {
  return CaseFilterDtoSchema.safeParse(data);
}

/**
 * Build SQL WHERE clause from filters
 *
 * @param filters - Validated filter DTO
 * @returns Object with WHERE clause and parameters
 */
export function buildCaseFilterSql(filters: CaseFilterDto): {
  where: string;
  params: unknown[];
  orderBy: string;
} {
  const conditions: string[] = [];
  const params: unknown[] = [];

  // Soft delete filter
  if (!filters.includeDeleted) {
    conditions.push("deleted_at IS NULL");
  }

  // Organization filter
  if (filters.organizationId) {
    conditions.push("organization_id = ?");
    params.push(filters.organizationId);
  }

  // Text search
  if (filters.search) {
    conditions.push("(title LIKE ? OR description LIKE ?)");
    const searchPattern = `%${filters.search}%`;
    params.push(searchPattern, searchPattern);
  }

  // Status filter
  if (filters.status && filters.status.length > 0) {
    const placeholders = filters.status.map(() => "?").join(", ");
    conditions.push(`status IN (${placeholders})`);
    params.push(...filters.status);
  }

  // Priority filter
  if (filters.priority && filters.priority.length > 0) {
    const placeholders = filters.priority.map(() => "?").join(", ");
    conditions.push(`priority IN (${placeholders})`);
    params.push(...filters.priority);
  }

  // Classification filter
  if (filters.classification && filters.classification.length > 0) {
    const placeholders = filters.classification.map(() => "?").join(", ");
    conditions.push(`classification IN (${placeholders})`);
    params.push(...filters.classification);
  }

  // Creator filter
  if (filters.createdById) {
    conditions.push("created_by_id = ?");
    params.push(filters.createdById);
  }

  // Assignee filter (null means unassigned)
  if (filters.assignedToId !== undefined) {
    if (filters.assignedToId === null) {
      conditions.push("assigned_to_id IS NULL");
    } else {
      conditions.push("assigned_to_id = ?");
      params.push(filters.assignedToId);
    }
  }

  // Tags filter (must have all specified tags)
  if (filters.tags && filters.tags.length > 0) {
    for (const tag of filters.tags) {
      conditions.push("tags LIKE ?");
      params.push(`%"${tag}"%`);
    }
  }

  // Due date filters
  if (filters.dueBefore) {
    conditions.push("due_date IS NOT NULL AND due_date <= ?");
    params.push(filters.dueBefore.toISOString());
  }

  if (filters.dueAfter) {
    conditions.push("due_date IS NOT NULL AND due_date >= ?");
    params.push(filters.dueAfter.toISOString());
  }

  // Creation date filters
  if (filters.createdAfter) {
    conditions.push("created_at >= ?");
    params.push(filters.createdAfter.toISOString());
  }

  if (filters.createdBefore) {
    conditions.push("created_at <= ?");
    params.push(filters.createdBefore.toISOString());
  }

  // Build WHERE clause
  const where =
    conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  // Build ORDER BY clause
  const sortColumn = {
    title: "title",
    status: "status",
    priority: "priority",
    classification: "classification",
    createdAt: "created_at",
    updatedAt: "updated_at",
    dueDate: "due_date",
  }[filters.sortBy ?? "createdAt"];

  const orderBy = `ORDER BY ${sortColumn} ${filters.sortDirection?.toUpperCase() ?? "DESC"}`;

  return { where, params, orderBy };
}
