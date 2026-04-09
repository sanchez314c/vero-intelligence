/**
 * Hypothesis Entity
 *
 * Core entity for hypotheses in VERO with full versioning,
 * status tracking, and evidence relationship support.
 */

import { z } from "zod";

/**
 * Hypothesis status enumeration
 * Tracks the lifecycle of a hypothesis through evaluation
 */
export const HypothesisStatus = {
  PROPOSED: "PROPOSED",
  UNDER_EVALUATION: "UNDER_EVALUATION",
  SUPPORTED: "SUPPORTED",
  WEAKENED: "WEAKENED",
  REFUTED: "REFUTED",
  INCONCLUSIVE: "INCONCLUSIVE",
} as const;

export type HypothesisStatus =
  (typeof HypothesisStatus)[keyof typeof HypothesisStatus];

export const HypothesisStatusSchema = z.enum([
  "PROPOSED",
  "UNDER_EVALUATION",
  "SUPPORTED",
  "WEAKENED",
  "REFUTED",
  "INCONCLUSIVE",
]);

/**
 * Hypothesis version record for audit trail
 */
export interface HypothesisVersion {
  version: number;
  statement: string;
  rationale: string | null;
  status: HypothesisStatus;
  confidence: number;
  changedBy: string;
  changedAt: Date;
  changeReason: string | null;
}

/**
 * Core Hypothesis entity schema
 */
export const HypothesisSchema = z.object({
  id: z.string().uuid(),
  caseId: z.string().uuid(),
  statement: z.string().min(1).max(5000),
  rationale: z.string().max(10000).nullable(),
  status: HypothesisStatusSchema,
  confidence: z.number().int().min(0).max(100),
  version: z.number().int().positive(),
  previousVersionId: z.string().uuid().nullable(),
  organizationId: z.string().uuid(),
  createdBy: z.string().uuid(),
  updatedBy: z.string().uuid().nullable(),
  tags: z.array(z.string().max(50)),
  metadata: z.record(z.string(), z.unknown()),
  isArchived: z.boolean(),
  archivedAt: z.coerce.date().nullable(),
  archivedBy: z.string().uuid().nullable(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export type Hypothesis = z.infer<typeof HypothesisSchema>;

/**
 * Hypothesis with version history and computed fields
 */
export interface HypothesisWithDetails extends Hypothesis {
  versionHistory: HypothesisVersion[];
  supportingEvidenceCount: number;
  contradictingEvidenceCount: number;
  neutralEvidenceCount: number;
}

/**
 * SQL table definition for hypotheses
 */
export const HYPOTHESIS_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS hypotheses (
  id TEXT PRIMARY KEY NOT NULL,
  case_id TEXT NOT NULL,
  statement TEXT NOT NULL,
  rationale TEXT,
  status TEXT NOT NULL DEFAULT 'PROPOSED' CHECK (
    status IN ('PROPOSED', 'UNDER_EVALUATION', 'SUPPORTED', 'WEAKENED', 'REFUTED', 'INCONCLUSIVE')
  ),
  confidence INTEGER NOT NULL DEFAULT 50 CHECK (confidence >= 0 AND confidence <= 100),
  version INTEGER NOT NULL DEFAULT 1,
  previous_version_id TEXT,
  organization_id TEXT NOT NULL,
  created_by TEXT NOT NULL,
  updated_by TEXT,
  tags TEXT NOT NULL DEFAULT '[]',
  metadata TEXT NOT NULL DEFAULT '{}',
  is_archived INTEGER NOT NULL DEFAULT 0,
  archived_at TEXT,
  archived_by TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
  FOREIGN KEY (previous_version_id) REFERENCES hypotheses(id) ON DELETE SET NULL,
  FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT,
  FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (archived_by) REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_hypotheses_case_id ON hypotheses(case_id);
CREATE INDEX IF NOT EXISTS idx_hypotheses_status ON hypotheses(status);
CREATE INDEX IF NOT EXISTS idx_hypotheses_organization_id ON hypotheses(organization_id);
CREATE INDEX IF NOT EXISTS idx_hypotheses_created_by ON hypotheses(created_by);
CREATE INDEX IF NOT EXISTS idx_hypotheses_created_at ON hypotheses(created_at);
CREATE INDEX IF NOT EXISTS idx_hypotheses_is_archived ON hypotheses(is_archived);
CREATE INDEX IF NOT EXISTS idx_hypotheses_previous_version_id ON hypotheses(previous_version_id);
`;

/**
 * SQL table definition for hypothesis version history
 */
export const HYPOTHESIS_VERSION_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS hypothesis_versions (
  id TEXT PRIMARY KEY NOT NULL,
  hypothesis_id TEXT NOT NULL,
  version INTEGER NOT NULL,
  statement TEXT NOT NULL,
  rationale TEXT,
  status TEXT NOT NULL,
  confidence INTEGER NOT NULL,
  changed_by TEXT NOT NULL,
  changed_at TEXT NOT NULL DEFAULT (datetime('now')),
  change_reason TEXT,
  FOREIGN KEY (hypothesis_id) REFERENCES hypotheses(id) ON DELETE CASCADE,
  FOREIGN KEY (changed_by) REFERENCES users(id) ON DELETE RESTRICT,
  UNIQUE(hypothesis_id, version)
);

CREATE INDEX IF NOT EXISTS idx_hypothesis_versions_hypothesis_id ON hypothesis_versions(hypothesis_id);
CREATE INDEX IF NOT EXISTS idx_hypothesis_versions_changed_at ON hypothesis_versions(changed_at);
`;

/**
 * Map database row to Hypothesis entity
 */
export function mapRowToHypothesis(row: Record<string, unknown>): Hypothesis {
  return HypothesisSchema.parse({
    id: row["id"],
    caseId: row["case_id"],
    statement: row["statement"],
    rationale: row["rationale"] ?? null,
    status: row["status"],
    confidence: row["confidence"],
    version: row["version"],
    previousVersionId: row["previous_version_id"] ?? null,
    organizationId: row["organization_id"],
    createdBy: row["created_by"],
    updatedBy: row["updated_by"] ?? null,
    tags: row["tags"] ? JSON.parse(row["tags"] as string) : [],
    metadata: row["metadata"] ? JSON.parse(row["metadata"] as string) : {},
    isArchived: Boolean(row["is_archived"]),
    archivedAt: row["archived_at"] ?? null,
    archivedBy: row["archived_by"] ?? null,
    createdAt: row["created_at"],
    updatedAt: row["updated_at"],
  });
}

/**
 * Map Hypothesis entity to database row
 */
export function mapHypothesisToRow(
  hypothesis: Partial<Hypothesis>,
): Record<string, unknown> {
  const row: Record<string, unknown> = {};

  if (hypothesis.id !== undefined) row["id"] = hypothesis.id;
  if (hypothesis.caseId !== undefined) row["case_id"] = hypothesis.caseId;
  if (hypothesis.statement !== undefined)
    row["statement"] = hypothesis.statement;
  if (hypothesis.rationale !== undefined)
    row["rationale"] = hypothesis.rationale;
  if (hypothesis.status !== undefined) row["status"] = hypothesis.status;
  if (hypothesis.confidence !== undefined)
    row["confidence"] = hypothesis.confidence;
  if (hypothesis.version !== undefined) row["version"] = hypothesis.version;
  if (hypothesis.previousVersionId !== undefined)
    row["previous_version_id"] = hypothesis.previousVersionId;
  if (hypothesis.organizationId !== undefined)
    row["organization_id"] = hypothesis.organizationId;
  if (hypothesis.createdBy !== undefined)
    row["created_by"] = hypothesis.createdBy;
  if (hypothesis.updatedBy !== undefined)
    row["updated_by"] = hypothesis.updatedBy;
  if (hypothesis.tags !== undefined)
    row["tags"] = JSON.stringify(hypothesis.tags);
  if (hypothesis.metadata !== undefined)
    row["metadata"] = JSON.stringify(hypothesis.metadata);
  if (hypothesis.isArchived !== undefined)
    row["is_archived"] = hypothesis.isArchived ? 1 : 0;
  if (hypothesis.archivedAt !== undefined)
    row["archived_at"] = hypothesis.archivedAt?.toISOString() ?? null;
  if (hypothesis.archivedBy !== undefined)
    row["archived_by"] = hypothesis.archivedBy;
  if (hypothesis.createdAt !== undefined)
    row["created_at"] = hypothesis.createdAt.toISOString();
  if (hypothesis.updatedAt !== undefined)
    row["updated_at"] = hypothesis.updatedAt.toISOString();

  return row;
}

/**
 * Map database row to HypothesisVersion
 */
export function mapRowToHypothesisVersion(
  row: Record<string, unknown>,
): HypothesisVersion {
  return {
    version: row["version"] as number,
    statement: row["statement"] as string,
    rationale: (row["rationale"] as string) ?? null,
    status: row["status"] as HypothesisStatus,
    confidence: row["confidence"] as number,
    changedBy: row["changed_by"] as string,
    changedAt: new Date(row["changed_at"] as string),
    changeReason: (row["change_reason"] as string) ?? null,
  };
}
