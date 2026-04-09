/**
 * Evidence Filter DTO
 *
 * Data transfer object for filtering and querying evidence.
 */

import { z } from "zod";
import {
  EvidenceTypeSchema,
  ReliabilityScoreSchema,
  EvidenceStatusSchema,
} from "../entities/evidence.entity";

/**
 * Sort direction
 */
export const SortDirection = {
  ASC: "ASC",
  DESC: "DESC",
} as const;

export type SortDirection = (typeof SortDirection)[keyof typeof SortDirection];

/**
 * Sortable fields for evidence
 */
export const EvidenceSortField = {
  CREATED_AT: "created_at",
  UPDATED_AT: "updated_at",
  TITLE: "title",
  TYPE: "type",
  RELIABILITY: "reliability",
  STATUS: "status",
} as const;

export type EvidenceSortField =
  (typeof EvidenceSortField)[keyof typeof EvidenceSortField];

/**
 * Schema for evidence filter/query parameters
 */
export const EvidenceFilterSchema = z.object({
  // Case filter (required for most queries)
  caseId: z.string().uuid().optional(),

  // Multiple cases filter
  caseIds: z.array(z.string().uuid()).optional(),

  // Organization filter
  organizationId: z.string().uuid().optional(),

  // Type filters
  type: EvidenceTypeSchema.optional(),
  types: z.array(EvidenceTypeSchema).optional(),

  // Status filters
  status: EvidenceStatusSchema.optional(),
  statuses: z.array(EvidenceStatusSchema).optional(),

  // Reliability filters
  reliability: ReliabilityScoreSchema.optional(),
  reliabilities: z.array(ReliabilityScoreSchema).optional(),

  // Tag filters
  tags: z.array(z.string()).optional(),
  tagMatchMode: z.enum(["ANY", "ALL"]).default("ANY"),

  // Text search
  search: z.string().max(500).optional(),
  searchFields: z
    .array(z.enum(["title", "description", "content"]))
    .default(["title", "description"]),

  // Creator filter
  createdBy: z.string().uuid().optional(),

  // Date range filters
  createdAfter: z.string().datetime().optional(),
  createdBefore: z.string().datetime().optional(),
  updatedAfter: z.string().datetime().optional(),
  updatedBefore: z.string().datetime().optional(),

  // Linked entity filters
  linkedToHypothesis: z.string().uuid().optional(),
  linkedToEntity: z.string().uuid().optional(),
  hasLinkedHypotheses: z.boolean().optional(),
  hasLinkedEntities: z.boolean().optional(),

  // File filters
  hasFile: z.boolean().optional(),
  mimeType: z.string().optional(),
  minFileSize: z.number().int().nonnegative().optional(),
  maxFileSize: z.number().int().nonnegative().optional(),

  // Deletion filter
  includeDeleted: z.boolean().default(false),
  onlyDeleted: z.boolean().default(false),

  // Sorting
  sortBy: z
    .enum([
      "created_at",
      "updated_at",
      "title",
      "type",
      "reliability",
      "status",
    ])
    .default("created_at"),
  sortDirection: z.enum(["ASC", "DESC"]).default("DESC"),

  // Pagination
  page: z.number().int().positive().default(1),
  pageSize: z.number().int().positive().max(100).default(20),
  offset: z.number().int().nonnegative().optional(),
  limit: z.number().int().positive().max(100).optional(),
});

export type EvidenceFilter = z.infer<typeof EvidenceFilterSchema>;

/**
 * Paginated result wrapper
 */
export interface PaginatedResult<T> {
  data: T[];
  pagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
  filters: Partial<EvidenceFilter>;
}

/**
 * Evidence statistics for a case
 */
export interface EvidenceStatistics {
  caseId: string;
  totalCount: number;
  byType: Record<string, number>;
  byReliability: Record<string, number>;
  byStatus: Record<string, number>;
  totalFileSize: number;
  recentActivity: {
    created: number;
    modified: number;
    viewed: number;
  };
}

/**
 * Validate and parse evidence filter input
 */
export function parseEvidenceFilter(input: unknown): EvidenceFilter {
  return EvidenceFilterSchema.parse(input);
}

/**
 * Build SQL WHERE clause from filter
 */
export function buildFilterWhereClause(filter: EvidenceFilter): {
  sql: string;
  params: unknown[];
} {
  const conditions: string[] = [];
  const params: unknown[] = [];
  let paramIndex = 1;

  // Case filter
  if (filter.caseId) {
    conditions.push(`case_id = ?`);
    params.push(filter.caseId);
  }

  if (filter.caseIds && filter.caseIds.length > 0) {
    const placeholders = filter.caseIds.map(() => "?").join(", ");
    conditions.push(`case_id IN (${placeholders})`);
    params.push(...filter.caseIds);
  }

  // Organization filter
  if (filter.organizationId) {
    conditions.push(`organization_id = ?`);
    params.push(filter.organizationId);
  }

  // Type filters
  if (filter.type) {
    conditions.push(`type = ?`);
    params.push(filter.type);
  }

  if (filter.types && filter.types.length > 0) {
    const placeholders = filter.types.map(() => "?").join(", ");
    conditions.push(`type IN (${placeholders})`);
    params.push(...filter.types);
  }

  // Status filters
  if (filter.status) {
    conditions.push(`status = ?`);
    params.push(filter.status);
  }

  if (filter.statuses && filter.statuses.length > 0) {
    const placeholders = filter.statuses.map(() => "?").join(", ");
    conditions.push(`status IN (${placeholders})`);
    params.push(...filter.statuses);
  }

  // Reliability filters
  if (filter.reliability) {
    conditions.push(`reliability = ?`);
    params.push(filter.reliability);
  }

  if (filter.reliabilities && filter.reliabilities.length > 0) {
    const placeholders = filter.reliabilities.map(() => "?").join(", ");
    conditions.push(`reliability IN (${placeholders})`);
    params.push(...filter.reliabilities);
  }

  // Creator filter
  if (filter.createdBy) {
    conditions.push(`created_by = ?`);
    params.push(filter.createdBy);
  }

  // Date range filters
  if (filter.createdAfter) {
    conditions.push(`created_at >= ?`);
    params.push(filter.createdAfter);
  }

  if (filter.createdBefore) {
    conditions.push(`created_at <= ?`);
    params.push(filter.createdBefore);
  }

  if (filter.updatedAfter) {
    conditions.push(`updated_at >= ?`);
    params.push(filter.updatedAfter);
  }

  if (filter.updatedBefore) {
    conditions.push(`updated_at <= ?`);
    params.push(filter.updatedBefore);
  }

  // Text search
  if (filter.search) {
    const searchConditions: string[] = [];
    const searchTerm = `%${filter.search}%`;

    if (filter.searchFields.includes("title")) {
      searchConditions.push(`title LIKE ?`);
      params.push(searchTerm);
    }
    if (filter.searchFields.includes("description")) {
      searchConditions.push(`description LIKE ?`);
      params.push(searchTerm);
    }
    if (filter.searchFields.includes("content")) {
      searchConditions.push(`content LIKE ?`);
      params.push(searchTerm);
    }

    if (searchConditions.length > 0) {
      conditions.push(`(${searchConditions.join(" OR ")})`);
    }
  }

  // Has file filter
  if (filter.hasFile !== undefined) {
    if (filter.hasFile) {
      conditions.push(`file_metadata IS NOT NULL`);
    } else {
      conditions.push(`file_metadata IS NULL`);
    }
  }

  // Deletion filter
  if (!filter.includeDeleted && !filter.onlyDeleted) {
    conditions.push(`is_deleted = 0`);
  } else if (filter.onlyDeleted) {
    conditions.push(`is_deleted = 1`);
  }

  const sql = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  return { sql, params };
}

/**
 * Build SQL ORDER BY clause from filter
 */
export function buildFilterOrderByClause(filter: EvidenceFilter): string {
  const direction = filter.sortDirection === "ASC" ? "ASC" : "DESC";
  return `ORDER BY ${filter.sortBy} ${direction}`;
}

/**
 * Build SQL LIMIT/OFFSET clause from filter
 */
export function buildFilterLimitClause(filter: EvidenceFilter): {
  sql: string;
  params: unknown[];
} {
  const limit = filter.limit ?? filter.pageSize;
  const offset = filter.offset ?? (filter.page - 1) * filter.pageSize;

  return {
    sql: "LIMIT ? OFFSET ?",
    params: [limit, offset],
  };
}
