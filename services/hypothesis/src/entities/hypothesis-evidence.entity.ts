/**
 * Hypothesis-Evidence Link Entity
 *
 * Represents the relationship between hypotheses and evidence items,
 * including ACH matrix ratings and relationship metadata.
 */

import { z } from "zod";

/**
 * ACH Matrix consistency ratings
 * Used to evaluate how each piece of evidence relates to each hypothesis
 */
export const ACHConsistencyRating = {
  CONSISTENT: "CONSISTENT",
  INCONSISTENT: "INCONSISTENT",
  NEUTRAL: "NEUTRAL",
  NOT_APPLICABLE: "NOT_APPLICABLE",
} as const;

export type ACHConsistencyRating =
  (typeof ACHConsistencyRating)[keyof typeof ACHConsistencyRating];

export const ACHConsistencyRatingSchema = z.enum([
  "CONSISTENT",
  "INCONSISTENT",
  "NEUTRAL",
  "NOT_APPLICABLE",
]);

/**
 * Evidence relation type for hypothesis support/contradiction
 */
export const EvidenceRelationType = {
  SUPPORTS: "SUPPORTS",
  CONTRADICTS: "CONTRADICTS",
  NEUTRAL: "NEUTRAL",
  REQUIRES_ANALYSIS: "REQUIRES_ANALYSIS",
} as const;

export type EvidenceRelationType =
  (typeof EvidenceRelationType)[keyof typeof EvidenceRelationType];

export const EvidenceRelationTypeSchema = z.enum([
  "SUPPORTS",
  "CONTRADICTS",
  "NEUTRAL",
  "REQUIRES_ANALYSIS",
]);

/**
 * Hypothesis-Evidence link schema
 */
export const HypothesisEvidenceSchema = z.object({
  id: z.string().uuid(),
  hypothesisId: z.string().uuid(),
  evidenceId: z.string().uuid(),
  relationType: EvidenceRelationTypeSchema,
  achRating: ACHConsistencyRatingSchema,
  strength: z.number().min(0).max(1),
  weight: z.number().min(0).max(1),
  reasoning: z.string().max(2000).nullable(),
  notes: z.string().max(1000).nullable(),
  linkedBy: z.string().uuid(),
  linkedAt: z.coerce.date(),
  updatedBy: z.string().uuid().nullable(),
  updatedAt: z.coerce.date(),
});

export type HypothesisEvidence = z.infer<typeof HypothesisEvidenceSchema>;

/**
 * Schema for creating a new hypothesis-evidence link
 */
export const CreateHypothesisEvidenceSchema = z.object({
  hypothesisId: z.string().uuid(),
  evidenceId: z.string().uuid(),
  relationType: EvidenceRelationTypeSchema.default("REQUIRES_ANALYSIS"),
  achRating: ACHConsistencyRatingSchema.default("NEUTRAL"),
  strength: z.number().min(0).max(1).default(0.5),
  weight: z.number().min(0).max(1).default(1),
  reasoning: z.string().max(2000).optional(),
  notes: z.string().max(1000).optional(),
  linkedBy: z.string().uuid(),
});

export type CreateHypothesisEvidence = z.infer<
  typeof CreateHypothesisEvidenceSchema
>;

/**
 * Schema for updating a hypothesis-evidence link
 */
export const UpdateHypothesisEvidenceSchema = z.object({
  relationType: EvidenceRelationTypeSchema.optional(),
  achRating: ACHConsistencyRatingSchema.optional(),
  strength: z.number().min(0).max(1).optional(),
  weight: z.number().min(0).max(1).optional(),
  reasoning: z.string().max(2000).nullable().optional(),
  notes: z.string().max(1000).nullable().optional(),
  updatedBy: z.string().uuid(),
});

export type UpdateHypothesisEvidence = z.infer<
  typeof UpdateHypothesisEvidenceSchema
>;

/**
 * ACH Matrix cell representation
 */
export interface ACHMatrixCell {
  hypothesisId: string;
  evidenceId: string;
  rating: ACHConsistencyRating;
  weight: number;
  notes: string | null;
}

/**
 * Complete ACH Matrix for a case
 */
export interface ACHMatrix {
  caseId: string;
  hypotheses: Array<{
    id: string;
    statement: string;
    status: string;
    confidence: number;
    weightedScore: number;
  }>;
  evidence: Array<{
    id: string;
    title: string;
    type: string;
    reliability: number;
  }>;
  cells: ACHMatrixCell[];
  scores: Record<string, number>;
  generatedAt: Date;
  generatedBy: string;
}

/**
 * SQL table definition for hypothesis-evidence links
 */
export const HYPOTHESIS_EVIDENCE_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS hypothesis_evidence (
  id TEXT PRIMARY KEY NOT NULL,
  hypothesis_id TEXT NOT NULL,
  evidence_id TEXT NOT NULL,
  relation_type TEXT NOT NULL DEFAULT 'REQUIRES_ANALYSIS' CHECK (
    relation_type IN ('SUPPORTS', 'CONTRADICTS', 'NEUTRAL', 'REQUIRES_ANALYSIS')
  ),
  ach_rating TEXT NOT NULL DEFAULT 'NEUTRAL' CHECK (
    ach_rating IN ('CONSISTENT', 'INCONSISTENT', 'NEUTRAL', 'NOT_APPLICABLE')
  ),
  strength REAL NOT NULL DEFAULT 0.5 CHECK (strength >= 0 AND strength <= 1),
  weight REAL NOT NULL DEFAULT 1 CHECK (weight >= 0 AND weight <= 1),
  reasoning TEXT,
  notes TEXT,
  linked_by TEXT NOT NULL,
  linked_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_by TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (hypothesis_id) REFERENCES hypotheses(id) ON DELETE CASCADE,
  FOREIGN KEY (evidence_id) REFERENCES evidence(id) ON DELETE CASCADE,
  FOREIGN KEY (linked_by) REFERENCES users(id) ON DELETE RESTRICT,
  FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL,
  UNIQUE(hypothesis_id, evidence_id)
);

CREATE INDEX IF NOT EXISTS idx_hypothesis_evidence_hypothesis_id ON hypothesis_evidence(hypothesis_id);
CREATE INDEX IF NOT EXISTS idx_hypothesis_evidence_evidence_id ON hypothesis_evidence(evidence_id);
CREATE INDEX IF NOT EXISTS idx_hypothesis_evidence_relation_type ON hypothesis_evidence(relation_type);
CREATE INDEX IF NOT EXISTS idx_hypothesis_evidence_ach_rating ON hypothesis_evidence(ach_rating);
CREATE INDEX IF NOT EXISTS idx_hypothesis_evidence_linked_at ON hypothesis_evidence(linked_at);
`;

/**
 * Map database row to HypothesisEvidence entity
 */
export function mapRowToHypothesisEvidence(
  row: Record<string, unknown>,
): HypothesisEvidence {
  return HypothesisEvidenceSchema.parse({
    id: row["id"],
    hypothesisId: row["hypothesis_id"],
    evidenceId: row["evidence_id"],
    relationType: row["relation_type"],
    achRating: row["ach_rating"],
    strength: row["strength"],
    weight: row["weight"],
    reasoning: row["reasoning"] ?? null,
    notes: row["notes"] ?? null,
    linkedBy: row["linked_by"],
    linkedAt: row["linked_at"],
    updatedBy: row["updated_by"] ?? null,
    updatedAt: row["updated_at"],
  });
}

/**
 * Map HypothesisEvidence entity to database row
 */
export function mapHypothesisEvidenceToRow(
  link: Partial<HypothesisEvidence>,
): Record<string, unknown> {
  const row: Record<string, unknown> = {};

  if (link.id !== undefined) row["id"] = link.id;
  if (link.hypothesisId !== undefined) row["hypothesis_id"] = link.hypothesisId;
  if (link.evidenceId !== undefined) row["evidence_id"] = link.evidenceId;
  if (link.relationType !== undefined) row["relation_type"] = link.relationType;
  if (link.achRating !== undefined) row["ach_rating"] = link.achRating;
  if (link.strength !== undefined) row["strength"] = link.strength;
  if (link.weight !== undefined) row["weight"] = link.weight;
  if (link.reasoning !== undefined) row["reasoning"] = link.reasoning;
  if (link.notes !== undefined) row["notes"] = link.notes;
  if (link.linkedBy !== undefined) row["linked_by"] = link.linkedBy;
  if (link.linkedAt !== undefined)
    row["linked_at"] = link.linkedAt.toISOString();
  if (link.updatedBy !== undefined) row["updated_by"] = link.updatedBy;
  if (link.updatedAt !== undefined)
    row["updated_at"] = link.updatedAt.toISOString();

  return row;
}

/**
 * Convert ACH rating to numeric score for calculations
 */
export function achRatingToScore(rating: ACHConsistencyRating): number {
  switch (rating) {
    case ACHConsistencyRating.CONSISTENT:
      return 1;
    case ACHConsistencyRating.NEUTRAL:
      return 0;
    case ACHConsistencyRating.INCONSISTENT:
      return -1;
    case ACHConsistencyRating.NOT_APPLICABLE:
      return 0;
    default:
      return 0;
  }
}

/**
 * Convert numeric score to ACH rating
 */
export function scoreToAchRating(score: number): ACHConsistencyRating {
  if (score > 0.5) return ACHConsistencyRating.CONSISTENT;
  if (score < -0.5) return ACHConsistencyRating.INCONSISTENT;
  return ACHConsistencyRating.NEUTRAL;
}
