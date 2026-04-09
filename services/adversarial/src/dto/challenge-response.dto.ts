import { z } from "zod";
import {
  AdversarialModeSchema,
  DialogueMessageSchema,
  ReasoningStepSchema,
  CitationSchema,
  type AdversarialMode,
  type DialogueMessage,
  type ReasoningStep,
  type Citation,
} from "./challenge-request.dto";

/**
 * Dialogue session state
 */
export const DialogueSessionState = {
  ACTIVE: "ACTIVE",
  PAUSED: "PAUSED",
  COMPLETED: "COMPLETED",
  ABANDONED: "ABANDONED",
} as const;

export type DialogueSessionState =
  (typeof DialogueSessionState)[keyof typeof DialogueSessionState];

export const DialogueSessionStateSchema = z.enum([
  "ACTIVE",
  "PAUSED",
  "COMPLETED",
  "ABANDONED",
]);

/**
 * Confidence tracking over dialogue turns
 */
export const ConfidenceTrackingSchema = z.object({
  turn: z.number().int().nonnegative(),
  confidence: z.number().min(0).max(100),
  delta: z.number(),
  reason: z.string().max(500).optional(),
  timestamp: z.coerce.date(),
});

export type ConfidenceTracking = z.infer<typeof ConfidenceTrackingSchema>;

/**
 * Weakness identified in the argument
 */
export const ArgumentWeaknessSchema = z.object({
  id: z.string().uuid(),
  type: z.enum([
    "LOGICAL_FALLACY",
    "UNSUPPORTED_CLAIM",
    "MISSING_EVIDENCE",
    "CONTRADICTORY",
    "OVERGENERALIZATION",
    "FALSE_DICHOTOMY",
    "CIRCULAR_REASONING",
    "AD_HOMINEM",
    "STRAW_MAN",
    "APPEAL_TO_AUTHORITY",
    "SLIPPERY_SLOPE",
    "OTHER",
  ]),
  description: z.string().min(1).max(1000),
  severity: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
  location: z.string().max(500).optional(),
  suggestedFix: z.string().max(1000).optional(),
});

export type ArgumentWeakness = z.infer<typeof ArgumentWeaknessSchema>;

/**
 * Strength identified in the argument
 */
export const ArgumentStrengthSchema = z.object({
  id: z.string().uuid(),
  type: z.enum([
    "WELL_SUPPORTED",
    "LOGICALLY_SOUND",
    "EMPIRICALLY_BACKED",
    "NOVEL_INSIGHT",
    "COMPREHENSIVE",
    "NUANCED",
    "FALSIFIABLE",
    "OTHER",
  ]),
  description: z.string().min(1).max(1000),
  impact: z.enum(["LOW", "MEDIUM", "HIGH"]),
  relatedCitations: z.array(z.string().uuid()).default([]),
});

export type ArgumentStrength = z.infer<typeof ArgumentStrengthSchema>;

/**
 * Uncertainty or unknown factor in the analysis
 */
export const UncertaintySchema = z.object({
  id: z.string().uuid(),
  description: z.string().min(1).max(1000),
  type: z.enum([
    "EMPIRICAL",
    "DEFINITIONAL",
    "METHODOLOGICAL",
    "EPISTEMIC",
    "ALEATORY",
  ]),
  impact: z.number().min(0).max(1),
  resolutionPath: z.string().max(500).optional(),
});

export type Uncertainty = z.infer<typeof UncertaintySchema>;

/**
 * Full dialogue session schema
 */
export const DialogueSessionSchema = z.object({
  id: z.string().uuid(),
  state: DialogueSessionStateSchema,
  currentMode: AdversarialModeSchema,
  originalArgument: z.string(),
  messages: z.array(DialogueMessageSchema),
  reasoningChain: z.array(ReasoningStepSchema).default([]),
  citations: z.array(CitationSchema).default([]),
  confidenceHistory: z.array(ConfidenceTrackingSchema).default([]),
  currentConfidence: z.number().min(0).max(100).optional(),
  turnCount: z.number().int().nonnegative(),
  maxTurns: z.number().int().positive(),
  hypothesisId: z.string().uuid().optional(),
  caseId: z.string().uuid().optional(),
  userId: z.string().uuid(),
  organizationId: z.string().uuid(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
  completedAt: z.coerce.date().optional(),
});

export type DialogueSession = z.infer<typeof DialogueSessionSchema>;

/**
 * Response for initiating a challenge
 */
export const InitiateChallengeResponseSchema = z.object({
  sessionId: z.string().uuid(),
  mode: AdversarialModeSchema,
  response: DialogueMessageSchema,
  turnCount: z.number().int().nonnegative(),
  maxTurns: z.number().int().positive(),
  initialConfidence: z.number().min(0).max(100).optional(),
});

export type InitiateChallengeResponse = z.infer<
  typeof InitiateChallengeResponseSchema
>;

/**
 * Response for continuing dialogue
 */
export const ContinueDialogueResponseSchema = z.object({
  sessionId: z.string().uuid(),
  mode: AdversarialModeSchema,
  response: DialogueMessageSchema,
  turnCount: z.number().int().nonnegative(),
  maxTurns: z.number().int().positive(),
  currentConfidence: z.number().min(0).max(100).optional(),
  confidenceDelta: z.number().optional(),
  isComplete: z.boolean(),
  suggestedNextMode: AdversarialModeSchema.optional(),
});

export type ContinueDialogueResponse = z.infer<
  typeof ContinueDialogueResponseSchema
>;

/**
 * Final assessment response
 */
export const AssessmentResponseSchema = z.object({
  sessionId: z.string().uuid(),
  originalArgument: z.string(),
  finalConfidence: z.number().min(0).max(100),
  verdict: z.enum([
    "STRONGLY_SUPPORTED",
    "MODERATELY_SUPPORTED",
    "WEAKLY_SUPPORTED",
    "INCONCLUSIVE",
    "WEAKLY_REFUTED",
    "MODERATELY_REFUTED",
    "STRONGLY_REFUTED",
  ]),
  summary: z.string().min(1).max(5000),
  strengths: z.array(ArgumentStrengthSchema),
  weaknesses: z.array(ArgumentWeaknessSchema),
  uncertainties: z.array(UncertaintySchema),
  reasoningChain: z.array(ReasoningStepSchema),
  confidenceHistory: z.array(ConfidenceTrackingSchema),
  recommendations: z.array(z.string().max(1000)),
  citationsUsed: z.array(CitationSchema),
  totalTurns: z.number().int().nonnegative(),
  modesUsed: z.array(AdversarialModeSchema),
  assessedAt: z.coerce.date(),
});

export type AssessmentResponse = z.infer<typeof AssessmentResponseSchema>;

/**
 * Mode-specific response for quick analysis
 */
export const ModeSpecificResponseSchema = z.object({
  mode: AdversarialModeSchema,
  argument: z.string(),
  analysis: z.string().min(1).max(10000),
  keyPoints: z.array(z.string().max(500)),
  confidence: z.number().min(0).max(100).optional(),
  citations: z.array(CitationSchema).default([]),
  followUpQuestions: z.array(z.string().max(500)).default([]),
  processedAt: z.coerce.date(),
});

export type ModeSpecificResponse = z.infer<typeof ModeSpecificResponseSchema>;

/**
 * Session summary for listing
 */
export const SessionSummarySchema = z.object({
  id: z.string().uuid(),
  state: DialogueSessionStateSchema,
  currentMode: AdversarialModeSchema,
  argumentPreview: z.string().max(200),
  turnCount: z.number().int().nonnegative(),
  currentConfidence: z.number().min(0).max(100).optional(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export type SessionSummary = z.infer<typeof SessionSummarySchema>;

/**
 * List sessions response
 */
export const ListSessionsResponseSchema = z.object({
  sessions: z.array(SessionSummarySchema),
  total: z.number().int().nonnegative(),
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
  hasMore: z.boolean(),
});

export type ListSessionsResponse = z.infer<typeof ListSessionsResponseSchema>;

// Re-export types from request DTOs for convenience
export type { AdversarialMode, DialogueMessage, ReasoningStep, Citation };
