import { z } from "zod";

/**
 * Hypothesis lifecycle status
 */
export const HypothesisStatus = {
  DRAFT: "DRAFT",
  ACTIVE: "ACTIVE",
  VALIDATED: "VALIDATED",
  REFUTED: "REFUTED",
} as const;

export type HypothesisStatus =
  (typeof HypothesisStatus)[keyof typeof HypothesisStatus];

export const HypothesisStatusSchema = z.enum([
  "DRAFT",
  "ACTIVE",
  "VALIDATED",
  "REFUTED",
]);

/**
 * Evidence relationship type for hypothesis support/contradiction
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
 * Link between hypothesis and evidence with relationship metadata
 */
export const HypothesisEvidenceLinkSchema = z.object({
  evidenceId: z.string().uuid(),
  relationType: EvidenceRelationTypeSchema,
  strength: z.number().min(0).max(1),
  reasoning: z.string().max(2000).optional(),
  linkedBy: z.string().uuid(),
  linkedAt: z.coerce.date(),
});

export type HypothesisEvidenceLink = z.infer<
  typeof HypothesisEvidenceLinkSchema
>;

/**
 * Confidence score assessment for a hypothesis
 */
export const ConfidenceScoreSchema = z.object({
  id: z.string().uuid(),
  hypothesisId: z.string().uuid(),
  score: z.number().min(0).max(1),
  reasoning: z.string().max(5000),
  supportingEvidenceCount: z.number().int().nonnegative(),
  contradictingEvidenceCount: z.number().int().nonnegative(),
  assessedBy: z.string().uuid(),
  assessedAt: z.coerce.date(),
  assessmentMethod: z.enum(["MANUAL", "AI_ASSISTED", "AUTOMATED"]),
  factors: z
    .array(
      z.object({
        name: z.string(),
        weight: z.number().min(0).max(1),
        score: z.number().min(0).max(1),
        notes: z.string().optional(),
      }),
    )
    .default([]),
});

export type ConfidenceScore = z.infer<typeof ConfidenceScoreSchema>;

/**
 * Version history entry for hypothesis evolution tracking
 */
export const HypothesisVersionSchema = z.object({
  id: z.string().uuid(),
  hypothesisId: z.string().uuid(),
  version: z.number().int().positive(),
  statement: z.string(),
  rationale: z.string().optional(),
  status: HypothesisStatusSchema,
  confidence: z.number().min(0).max(1).optional(),
  changedBy: z.string().uuid(),
  changedAt: z.coerce.date(),
  changeReason: z.string().max(1000).optional(),
  diff: z.string().optional(),
});

export type HypothesisVersion = z.infer<typeof HypothesisVersionSchema>;

/**
 * Alternative competing hypothesis for ACH analysis
 */
export const CompetingHypothesisSchema = z.object({
  hypothesisId: z.string().uuid(),
  relationship: z.enum([
    "MUTUALLY_EXCLUSIVE",
    "PARTIALLY_OVERLAPPING",
    "SUBSET",
    "SUPERSET",
  ]),
  notes: z.string().max(1000).optional(),
});

export type CompetingHypothesis = z.infer<typeof CompetingHypothesisSchema>;

/**
 * Core Hypothesis entity schema
 */
export const HypothesisSchema = z.object({
  id: z.string().uuid(),
  caseId: z.string().uuid(),
  statement: z.string().min(1).max(5000),
  rationale: z.string().max(10000).optional(),
  status: HypothesisStatusSchema,
  confidence: z.number().min(0).max(1).optional(),
  version: z.number().int().positive().default(1),
  parentHypothesisId: z.string().uuid().optional(),
  competingHypotheses: z.array(CompetingHypothesisSchema).default([]),
  evidenceLinks: z.array(HypothesisEvidenceLinkSchema).default([]),
  tags: z.array(z.string().max(50)).default([]),
  metadata: z.record(z.string(), z.unknown()).default({}),
  createdBy: z.string().uuid(),
  organizationId: z.string().uuid(),
  validatedAt: z.coerce.date().optional(),
  validatedBy: z.string().uuid().optional(),
  refutedAt: z.coerce.date().optional(),
  refutedBy: z.string().uuid().optional(),
  refutationReason: z.string().max(2000).optional(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export type Hypothesis = z.infer<typeof HypothesisSchema>;

/**
 * Schema for creating a new hypothesis
 */
export const HypothesisCreateSchema = z.object({
  caseId: z.string().uuid(),
  statement: z.string().min(1).max(5000),
  rationale: z.string().max(10000).optional(),
  status: HypothesisStatusSchema.default("DRAFT"),
  confidence: z.number().min(0).max(1).optional(),
  parentHypothesisId: z.string().uuid().optional(),
  tags: z.array(z.string().max(50)).default([]),
  metadata: z.record(z.string(), z.unknown()).default({}),
  createdBy: z.string().uuid(),
  organizationId: z.string().uuid(),
});

export type HypothesisCreate = z.infer<typeof HypothesisCreateSchema>;

/**
 * Schema for updating a hypothesis
 */
export const HypothesisUpdateSchema = z.object({
  statement: z.string().min(1).max(5000).optional(),
  rationale: z.string().max(10000).optional(),
  status: HypothesisStatusSchema.optional(),
  confidence: z.number().min(0).max(1).optional(),
  competingHypotheses: z.array(CompetingHypothesisSchema).optional(),
  tags: z.array(z.string().max(50)).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
  validatedAt: z.coerce.date().optional(),
  validatedBy: z.string().uuid().optional(),
  refutedAt: z.coerce.date().optional(),
  refutedBy: z.string().uuid().optional(),
  refutationReason: z.string().max(2000).optional(),
});

export type HypothesisUpdate = z.infer<typeof HypothesisUpdateSchema>;

/**
 * Schema for linking evidence to a hypothesis
 */
export const LinkEvidenceSchema = z.object({
  evidenceId: z.string().uuid(),
  relationType: EvidenceRelationTypeSchema,
  strength: z.number().min(0).max(1).default(0.5),
  reasoning: z.string().max(2000).optional(),
});

export type LinkEvidence = z.infer<typeof LinkEvidenceSchema>;

/**
 * Extended hypothesis with full evidence details
 */
export const HypothesisWithEvidenceSchema = HypothesisSchema.extend({
  linkedEvidence: z.array(
    z.object({
      evidence: z.object({
        id: z.string().uuid(),
        title: z.string(),
        type: z.string(),
        reliability: z.string(),
      }),
      link: HypothesisEvidenceLinkSchema,
    }),
  ),
  confidenceHistory: z.array(ConfidenceScoreSchema).default([]),
  versionHistory: z.array(HypothesisVersionSchema).default([]),
});

export type HypothesisWithEvidence = z.infer<
  typeof HypothesisWithEvidenceSchema
>;

/**
 * ACH (Analysis of Competing Hypotheses) matrix cell
 */
export const ACHMatrixCellSchema = z.object({
  hypothesisId: z.string().uuid(),
  evidenceId: z.string().uuid(),
  consistency: z.enum([
    "VERY_CONSISTENT",
    "CONSISTENT",
    "NEUTRAL",
    "INCONSISTENT",
    "VERY_INCONSISTENT",
  ]),
  weight: z.number().min(0).max(1),
  notes: z.string().max(500).optional(),
});

export type ACHMatrixCell = z.infer<typeof ACHMatrixCellSchema>;

/**
 * Complete ACH matrix for a case
 */
export const ACHMatrixSchema = z.object({
  caseId: z.string().uuid(),
  hypotheses: z.array(z.string().uuid()),
  evidence: z.array(z.string().uuid()),
  cells: z.array(ACHMatrixCellSchema),
  scores: z.record(z.string().uuid(), z.number()),
  generatedAt: z.coerce.date(),
  generatedBy: z.string().uuid(),
});

export type ACHMatrix = z.infer<typeof ACHMatrixSchema>;
