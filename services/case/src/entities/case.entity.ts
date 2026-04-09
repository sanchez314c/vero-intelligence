/**
 * Case Entity
 *
 * Enhanced case entity for the VERO intelligence analysis platform.
 * Supports classification levels, strict status transitions, and team assignments.
 *
 * @module @vero/case-service/entities
 */

import { z } from "zod";

/**
 * Case statuses with strict transition rules
 * DRAFT -> OPEN -> IN_PROGRESS -> UNDER_REVIEW -> CLOSED
 */
export const CASE_STATUSES = [
  "DRAFT",
  "OPEN",
  "IN_PROGRESS",
  "UNDER_REVIEW",
  "CLOSED",
] as const;

export type CaseStatus = (typeof CASE_STATUSES)[number];

/**
 * Valid status transitions map
 * Defines which status can transition to which other statuses
 */
export const VALID_STATUS_TRANSITIONS: Record<CaseStatus, CaseStatus[]> = {
  DRAFT: ["OPEN"],
  OPEN: ["IN_PROGRESS", "CLOSED"],
  IN_PROGRESS: ["UNDER_REVIEW", "OPEN"],
  UNDER_REVIEW: ["IN_PROGRESS", "CLOSED"],
  CLOSED: ["OPEN"], // Allow reopening
};

/**
 * Case priority levels for triage and resource allocation
 */
export const CASE_PRIORITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"] as const;

export type CasePriority = (typeof CASE_PRIORITIES)[number];

/**
 * Security classification levels following standard intelligence community taxonomy
 */
export const CASE_CLASSIFICATIONS = [
  "UNCLASSIFIED",
  "CONFIDENTIAL",
  "SECRET",
  "TOP_SECRET",
] as const;

export type CaseClassification = (typeof CASE_CLASSIFICATIONS)[number];

/**
 * Classification hierarchy for access control
 * Higher index = higher clearance required
 */
export const CLASSIFICATION_HIERARCHY: Record<CaseClassification, number> = {
  UNCLASSIFIED: 0,
  CONFIDENTIAL: 1,
  SECRET: 2,
  TOP_SECRET: 3,
};

/**
 * Zod schemas for validation
 */
export const CaseStatusSchema = z.enum(CASE_STATUSES);
export const CasePrioritySchema = z.enum(CASE_PRIORITIES);
export const CaseClassificationSchema = z.enum(CASE_CLASSIFICATIONS);

/**
 * Case metadata schema for extensible properties
 */
export const CaseMetadataSchema = z
  .object({
    source: z.string().optional(),
    category: z.string().optional(),
    codewords: z.array(z.string()).optional(),
    compartments: z.array(z.string()).optional(),
    handlingCaveats: z.array(z.string()).optional(),
    externalRefs: z
      .array(
        z.object({
          type: z.string(),
          value: z.string(),
          url: z.string().url().optional(),
        }),
      )
      .optional(),
    customFields: z.record(z.unknown()).optional(),
  })
  .passthrough();

export type CaseMetadata = z.infer<typeof CaseMetadataSchema>;

/**
 * Complete Case entity schema
 */
export const CaseEntitySchema = z.object({
  /** Unique identifier (UUID v4) */
  id: z.string().uuid(),

  /** Case title - required, 1-500 characters */
  title: z.string().min(1).max(500),

  /** Detailed description - optional, up to 10000 characters */
  description: z.string().max(10000).nullable(),

  /** Current workflow status */
  status: CaseStatusSchema,

  /** Triage priority level */
  priority: CasePrioritySchema,

  /** Security classification level */
  classification: CaseClassificationSchema,

  /** Parent organization UUID */
  organizationId: z.string().uuid(),

  /** User who created the case */
  createdById: z.string().uuid(),

  /** Currently assigned user (primary) */
  assignedToId: z.string().uuid().nullable(),

  /** Searchable tags for categorization */
  tags: z.array(z.string().max(50)),

  /** Extensible metadata */
  metadata: CaseMetadataSchema.nullable(),

  /** Target completion date */
  dueDate: z.coerce.date().nullable(),

  /** When case was closed */
  closedAt: z.coerce.date().nullable(),

  /** Record creation timestamp */
  createdAt: z.coerce.date(),

  /** Last modification timestamp */
  updatedAt: z.coerce.date(),

  /** Soft delete timestamp */
  deletedAt: z.coerce.date().nullable(),
});

export type CaseEntity = z.infer<typeof CaseEntitySchema>;

/**
 * Case with computed relationship counts for list views
 */
export const CaseWithCountsSchema = CaseEntitySchema.extend({
  evidenceCount: z.number().int().nonnegative(),
  hypothesisCount: z.number().int().nonnegative(),
  timelineEventCount: z.number().int().nonnegative(),
});

export type CaseWithCounts = z.infer<typeof CaseWithCountsSchema>;

/**
 * SQL table definition for cases
 */
export const CASE_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS cases (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'OPEN', 'IN_PROGRESS', 'UNDER_REVIEW', 'CLOSED')),
  priority TEXT NOT NULL DEFAULT 'MEDIUM' CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
  classification TEXT NOT NULL DEFAULT 'UNCLASSIFIED' CHECK (classification IN ('UNCLASSIFIED', 'CONFIDENTIAL', 'SECRET', 'TOP_SECRET')),
  organization_id TEXT NOT NULL,
  created_by_id TEXT NOT NULL,
  assigned_to_id TEXT,
  tags TEXT NOT NULL DEFAULT '[]',
  metadata TEXT,
  due_date TEXT,
  closed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  deleted_at TEXT,
  FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by_id) REFERENCES users(id) ON DELETE RESTRICT,
  FOREIGN KEY (assigned_to_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_cases_organization_id ON cases(organization_id);
CREATE INDEX IF NOT EXISTS idx_cases_status ON cases(status);
CREATE INDEX IF NOT EXISTS idx_cases_priority ON cases(priority);
CREATE INDEX IF NOT EXISTS idx_cases_classification ON cases(classification);
CREATE INDEX IF NOT EXISTS idx_cases_created_by_id ON cases(created_by_id);
CREATE INDEX IF NOT EXISTS idx_cases_assigned_to_id ON cases(assigned_to_id);
CREATE INDEX IF NOT EXISTS idx_cases_deleted_at ON cases(deleted_at);
CREATE INDEX IF NOT EXISTS idx_cases_created_at ON cases(created_at);
CREATE INDEX IF NOT EXISTS idx_cases_due_date ON cases(due_date);
`;

/**
 * Case status transition audit table
 */
export const CASE_STATUS_HISTORY_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS case_status_history (
  id TEXT PRIMARY KEY NOT NULL,
  case_id TEXT NOT NULL,
  from_status TEXT,
  to_status TEXT NOT NULL,
  changed_by_id TEXT NOT NULL,
  reason TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
  FOREIGN KEY (changed_by_id) REFERENCES users(id) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_case_status_history_case_id ON case_status_history(case_id);
CREATE INDEX IF NOT EXISTS idx_case_status_history_created_at ON case_status_history(created_at);
`;

/**
 * Case assignment history table
 */
export const CASE_ASSIGNMENT_HISTORY_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS case_assignment_history (
  id TEXT PRIMARY KEY NOT NULL,
  case_id TEXT NOT NULL,
  from_user_id TEXT,
  to_user_id TEXT,
  assigned_by_id TEXT NOT NULL,
  reason TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
  FOREIGN KEY (from_user_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (to_user_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (assigned_by_id) REFERENCES users(id) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_case_assignment_history_case_id ON case_assignment_history(case_id);
CREATE INDEX IF NOT EXISTS idx_case_assignment_history_created_at ON case_assignment_history(created_at);
`;

/**
 * Map database row to CaseEntity
 *
 * @param row - Raw database row
 * @returns Validated CaseEntity
 */
export function mapRowToCase(row: Record<string, unknown>): CaseEntity {
  return CaseEntitySchema.parse({
    id: row["id"],
    title: row["title"],
    description: row["description"],
    status: row["status"],
    priority: row["priority"],
    classification: row["classification"],
    organizationId: row["organization_id"],
    createdById: row["created_by_id"],
    assignedToId: row["assigned_to_id"],
    tags: row["tags"] ? JSON.parse(row["tags"] as string) : [],
    metadata: row["metadata"] ? JSON.parse(row["metadata"] as string) : null,
    dueDate: row["due_date"],
    closedAt: row["closed_at"],
    createdAt: row["created_at"],
    updatedAt: row["updated_at"],
    deletedAt: row["deleted_at"],
  });
}

/**
 * Map CaseEntity to database row
 *
 * @param caseEntity - Partial case entity
 * @returns Database-compatible row object
 */
export function mapCaseToRow(
  caseEntity: Partial<CaseEntity>,
): Record<string, unknown> {
  const row: Record<string, unknown> = {};

  if (caseEntity.id !== undefined) row["id"] = caseEntity.id;
  if (caseEntity.title !== undefined) row["title"] = caseEntity.title;
  if (caseEntity.description !== undefined)
    row["description"] = caseEntity.description;
  if (caseEntity.status !== undefined) row["status"] = caseEntity.status;
  if (caseEntity.priority !== undefined) row["priority"] = caseEntity.priority;
  if (caseEntity.classification !== undefined)
    row["classification"] = caseEntity.classification;
  if (caseEntity.organizationId !== undefined)
    row["organization_id"] = caseEntity.organizationId;
  if (caseEntity.createdById !== undefined)
    row["created_by_id"] = caseEntity.createdById;
  if (caseEntity.assignedToId !== undefined)
    row["assigned_to_id"] = caseEntity.assignedToId;
  if (caseEntity.tags !== undefined)
    row["tags"] = JSON.stringify(caseEntity.tags);
  if (caseEntity.metadata !== undefined)
    row["metadata"] = caseEntity.metadata
      ? JSON.stringify(caseEntity.metadata)
      : null;
  if (caseEntity.dueDate !== undefined)
    row["due_date"] = caseEntity.dueDate?.toISOString() ?? null;
  if (caseEntity.closedAt !== undefined)
    row["closed_at"] = caseEntity.closedAt?.toISOString() ?? null;
  if (caseEntity.createdAt !== undefined)
    row["created_at"] = caseEntity.createdAt.toISOString();
  if (caseEntity.updatedAt !== undefined)
    row["updated_at"] = caseEntity.updatedAt.toISOString();
  if (caseEntity.deletedAt !== undefined)
    row["deleted_at"] = caseEntity.deletedAt?.toISOString() ?? null;

  return row;
}

/**
 * Check if a status transition is valid
 *
 * @param fromStatus - Current status
 * @param toStatus - Target status
 * @returns True if transition is allowed
 */
export function isValidStatusTransition(
  fromStatus: CaseStatus,
  toStatus: CaseStatus,
): boolean {
  if (fromStatus === toStatus) return false;
  return VALID_STATUS_TRANSITIONS[fromStatus].includes(toStatus);
}

/**
 * Check if user has sufficient clearance for classification
 *
 * @param userClearance - User's clearance level
 * @param caseClassification - Case's classification level
 * @returns True if user can access
 */
export function hasClassificationAccess(
  userClearance: CaseClassification,
  caseClassification: CaseClassification,
): boolean {
  return (
    CLASSIFICATION_HIERARCHY[userClearance] >=
    CLASSIFICATION_HIERARCHY[caseClassification]
  );
}
