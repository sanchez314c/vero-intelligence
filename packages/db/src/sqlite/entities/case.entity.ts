/**
 * Case Entity
 *
 * Represents an investigation case containing evidence,
 * hypotheses, and timeline events.
 */

import { z } from "zod";

export const CASE_STATUSES = ["draft", "active", "closed", "archived"] as const;
export type CaseStatus = (typeof CASE_STATUSES)[number];

export const CASE_PRIORITIES = ["low", "medium", "high", "critical"] as const;
export type CasePriority = (typeof CASE_PRIORITIES)[number];

export const CaseStatusSchema = z.enum(CASE_STATUSES);
export const CasePrioritySchema = z.enum(CASE_PRIORITIES);

export const CaseMetadataSchema = z
  .object({
    source: z.string().optional(),
    category: z.string().optional(),
    confidentiality: z
      .enum(["public", "internal", "confidential", "restricted"])
      .optional(),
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

export const CaseSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(1).max(500),
  description: z.string().nullable(),
  organizationId: z.string().uuid(),
  status: CaseStatusSchema,
  createdById: z.string().uuid(),
  assignedToId: z.string().uuid().nullable(),
  priority: CasePrioritySchema,
  tags: z.array(z.string()),
  metadata: CaseMetadataSchema.nullable(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
  closedAt: z.coerce.date().nullable(),
  deletedAt: z.coerce.date().nullable(),
});

export type Case = z.infer<typeof CaseSchema>;

export const CreateCaseSchema = CaseSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  closedAt: true,
  deletedAt: true,
}).extend({
  id: z.string().uuid().optional(),
  status: CaseStatusSchema.optional().default("draft"),
  priority: CasePrioritySchema.optional().default("medium"),
  tags: z.array(z.string()).optional().default([]),
  description: z.string().nullable().optional().default(null),
  assignedToId: z.string().uuid().nullable().optional().default(null),
  metadata: CaseMetadataSchema.nullable().optional().default(null),
});

export type CreateCase = z.infer<typeof CreateCaseSchema>;

export const UpdateCaseSchema = CaseSchema.partial().omit({
  id: true,
  createdAt: true,
  createdById: true,
  organizationId: true,
});

export type UpdateCase = z.infer<typeof UpdateCaseSchema>;

/**
 * SQL table definition for cases
 */
export const CASE_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS cases (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  organization_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'closed', 'archived')),
  created_by_id TEXT NOT NULL,
  assigned_to_id TEXT,
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  tags TEXT NOT NULL DEFAULT '[]',
  metadata TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  closed_at TEXT,
  deleted_at TEXT,
  FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by_id) REFERENCES users(id) ON DELETE RESTRICT,
  FOREIGN KEY (assigned_to_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_cases_organization_id ON cases(organization_id);
CREATE INDEX IF NOT EXISTS idx_cases_status ON cases(status);
CREATE INDEX IF NOT EXISTS idx_cases_priority ON cases(priority);
CREATE INDEX IF NOT EXISTS idx_cases_created_by_id ON cases(created_by_id);
CREATE INDEX IF NOT EXISTS idx_cases_assigned_to_id ON cases(assigned_to_id);
CREATE INDEX IF NOT EXISTS idx_cases_deleted_at ON cases(deleted_at);
CREATE INDEX IF NOT EXISTS idx_cases_created_at ON cases(created_at);
`;

/**
 * Map database row to Case entity
 */
export function mapRowToCase(row: Record<string, unknown>): Case {
  return CaseSchema.parse({
    id: row["id"],
    title: row["title"],
    description: row["description"],
    organizationId: row["organization_id"],
    status: row["status"],
    createdById: row["created_by_id"],
    assignedToId: row["assigned_to_id"],
    priority: row["priority"],
    tags: row["tags"] ? JSON.parse(row["tags"] as string) : [],
    metadata: row["metadata"] ? JSON.parse(row["metadata"] as string) : null,
    createdAt: row["created_at"],
    updatedAt: row["updated_at"],
    closedAt: row["closed_at"],
    deletedAt: row["deleted_at"],
  });
}

/**
 * Map Case entity to database row
 */
export function mapCaseToRow(
  caseEntity: Partial<Case>,
): Record<string, unknown> {
  const row: Record<string, unknown> = {};

  if (caseEntity.id !== undefined) row["id"] = caseEntity.id;
  if (caseEntity.title !== undefined) row["title"] = caseEntity.title;
  if (caseEntity.description !== undefined)
    row["description"] = caseEntity.description;
  if (caseEntity.organizationId !== undefined)
    row["organization_id"] = caseEntity.organizationId;
  if (caseEntity.status !== undefined) row["status"] = caseEntity.status;
  if (caseEntity.createdById !== undefined)
    row["created_by_id"] = caseEntity.createdById;
  if (caseEntity.assignedToId !== undefined)
    row["assigned_to_id"] = caseEntity.assignedToId;
  if (caseEntity.priority !== undefined) row["priority"] = caseEntity.priority;
  if (caseEntity.tags !== undefined)
    row["tags"] = JSON.stringify(caseEntity.tags);
  if (caseEntity.metadata !== undefined)
    row["metadata"] = caseEntity.metadata
      ? JSON.stringify(caseEntity.metadata)
      : null;
  if (caseEntity.createdAt !== undefined)
    row["created_at"] = caseEntity.createdAt.toISOString();
  if (caseEntity.updatedAt !== undefined)
    row["updated_at"] = caseEntity.updatedAt.toISOString();
  if (caseEntity.closedAt !== undefined)
    row["closed_at"] = caseEntity.closedAt?.toISOString() ?? null;
  if (caseEntity.deletedAt !== undefined)
    row["deleted_at"] = caseEntity.deletedAt?.toISOString() ?? null;

  return row;
}
