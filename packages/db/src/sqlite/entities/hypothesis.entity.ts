/**
 * Hypothesis Entity
 *
 * Represents hypotheses with versioning support and evidence linking.
 * Supports forking through parent-child relationships.
 */

import { z } from "zod";

export const HYPOTHESIS_STATUSES = [
  "draft",
  "active",
  "validated",
  "refuted",
] as const;
export type HypothesisStatus = (typeof HYPOTHESIS_STATUSES)[number];

export const HypothesisStatusSchema = z.enum(HYPOTHESIS_STATUSES);

export const HypothesisSchema = z.object({
  id: z.string().uuid(),
  caseId: z.string().uuid(),
  parentId: z.string().uuid().nullable(), // For forked hypotheses
  version: z.number().int().positive(),
  title: z.string().min(1).max(500),
  content: z.string(), // Markdown content
  status: HypothesisStatusSchema,
  confidence: z.number().int().min(0).max(100),
  createdById: z.string().uuid(),
  supportingEvidence: z.array(z.string().uuid()),
  contradictingEvidence: z.array(z.string().uuid()),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export type Hypothesis = z.infer<typeof HypothesisSchema>;

export const CreateHypothesisSchema = HypothesisSchema.omit({
  id: true,
  version: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  id: z.string().uuid().optional(),
  version: z.number().int().positive().optional().default(1),
  parentId: z.string().uuid().nullable().optional().default(null),
  status: HypothesisStatusSchema.optional().default("draft"),
  confidence: z.number().int().min(0).max(100).optional().default(50),
  supportingEvidence: z.array(z.string().uuid()).optional().default([]),
  contradictingEvidence: z.array(z.string().uuid()).optional().default([]),
});

export type CreateHypothesis = z.infer<typeof CreateHypothesisSchema>;

export const UpdateHypothesisSchema = HypothesisSchema.partial().omit({
  id: true,
  caseId: true,
  parentId: true,
  version: true,
  createdAt: true,
  createdById: true,
});

export type UpdateHypothesis = z.infer<typeof UpdateHypothesisSchema>;

/**
 * SQL table definition for hypotheses
 */
export const HYPOTHESIS_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS hypotheses (
  id TEXT PRIMARY KEY NOT NULL,
  case_id TEXT NOT NULL,
  parent_id TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'validated', 'refuted')),
  confidence INTEGER NOT NULL DEFAULT 50 CHECK (confidence >= 0 AND confidence <= 100),
  created_by_id TEXT NOT NULL,
  supporting_evidence TEXT NOT NULL DEFAULT '[]',
  contradicting_evidence TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
  FOREIGN KEY (parent_id) REFERENCES hypotheses(id) ON DELETE SET NULL,
  FOREIGN KEY (created_by_id) REFERENCES users(id) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_hypotheses_case_id ON hypotheses(case_id);
CREATE INDEX IF NOT EXISTS idx_hypotheses_parent_id ON hypotheses(parent_id);
CREATE INDEX IF NOT EXISTS idx_hypotheses_status ON hypotheses(status);
CREATE INDEX IF NOT EXISTS idx_hypotheses_created_by_id ON hypotheses(created_by_id);
CREATE INDEX IF NOT EXISTS idx_hypotheses_created_at ON hypotheses(created_at);
`;

/**
 * Map database row to Hypothesis entity
 */
export function mapRowToHypothesis(row: Record<string, unknown>): Hypothesis {
  return HypothesisSchema.parse({
    id: row["id"],
    caseId: row["case_id"],
    parentId: row["parent_id"],
    version: row["version"],
    title: row["title"],
    content: row["content"],
    status: row["status"],
    confidence: row["confidence"],
    createdById: row["created_by_id"],
    supportingEvidence: row["supporting_evidence"]
      ? JSON.parse(row["supporting_evidence"] as string)
      : [],
    contradictingEvidence: row["contradicting_evidence"]
      ? JSON.parse(row["contradicting_evidence"] as string)
      : [],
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
  if (hypothesis.parentId !== undefined) row["parent_id"] = hypothesis.parentId;
  if (hypothesis.version !== undefined) row["version"] = hypothesis.version;
  if (hypothesis.title !== undefined) row["title"] = hypothesis.title;
  if (hypothesis.content !== undefined) row["content"] = hypothesis.content;
  if (hypothesis.status !== undefined) row["status"] = hypothesis.status;
  if (hypothesis.confidence !== undefined)
    row["confidence"] = hypothesis.confidence;
  if (hypothesis.createdById !== undefined)
    row["created_by_id"] = hypothesis.createdById;
  if (hypothesis.supportingEvidence !== undefined)
    row["supporting_evidence"] = JSON.stringify(hypothesis.supportingEvidence);
  if (hypothesis.contradictingEvidence !== undefined)
    row["contradicting_evidence"] = JSON.stringify(
      hypothesis.contradictingEvidence,
    );
  if (hypothesis.createdAt !== undefined)
    row["created_at"] = hypothesis.createdAt.toISOString();
  if (hypothesis.updatedAt !== undefined)
    row["updated_at"] = hypothesis.updatedAt.toISOString();

  return row;
}

/**
 * Create a new version of a hypothesis (fork)
 */
export function forkHypothesis(
  original: Hypothesis,
  createdById: string,
): CreateHypothesis {
  return {
    caseId: original.caseId,
    parentId: original.id,
    version: original.version + 1,
    title: original.title,
    content: original.content,
    status: "draft",
    confidence: original.confidence,
    createdById,
    supportingEvidence: [...original.supportingEvidence],
    contradictingEvidence: [...original.contradictingEvidence],
  };
}
