import { z } from "zod";

/**
 * Adversarial dialogue modes for argument analysis
 */
export const AdversarialMode = {
  STEELMAN: "STEELMAN",
  DEVIL_ADVOCATE: "DEVIL_ADVOCATE",
  SOCRATIC: "SOCRATIC",
  ASSESSMENT: "ASSESSMENT",
} as const;

export type AdversarialMode =
  (typeof AdversarialMode)[keyof typeof AdversarialMode];

export const AdversarialModeSchema = z.enum([
  "STEELMAN",
  "DEVIL_ADVOCATE",
  "SOCRATIC",
  "ASSESSMENT",
]);

/**
 * Citation reference for evidence-backed claims
 */
export const CitationSchema = z.object({
  id: z.string().uuid(),
  source: z.string().min(1).max(500),
  content: z.string().min(1).max(5000),
  url: z.string().url().optional(),
  retrievedAt: z.coerce.date().optional(),
  reliability: z.number().min(0).max(1).default(0.5),
});

export type Citation = z.infer<typeof CitationSchema>;

/**
 * A single message in the dialogue conversation
 */
export const DialogueMessageSchema = z.object({
  id: z.string().uuid(),
  role: z.enum(["user", "assistant", "system"]),
  content: z.string().min(1).max(50000),
  mode: AdversarialModeSchema.optional(),
  citations: z.array(CitationSchema).default([]),
  confidence: z.number().min(0).max(100).optional(),
  timestamp: z.coerce.date(),
});

export type DialogueMessage = z.infer<typeof DialogueMessageSchema>;

/**
 * Reasoning chain step for transparent thought process
 */
export const ReasoningStepSchema = z.object({
  id: z.string().uuid(),
  step: z.number().int().positive(),
  type: z.enum([
    "PREMISE",
    "INFERENCE",
    "EVIDENCE",
    "ASSUMPTION",
    "CONCLUSION",
    "COUNTERPOINT",
    "QUESTION",
  ]),
  content: z.string().min(1).max(2000),
  supportedBy: z.array(z.string().uuid()).default([]),
  contradictedBy: z.array(z.string().uuid()).default([]),
  citations: z.array(z.string().uuid()).default([]),
  strength: z.number().min(0).max(1).default(0.5),
});

export type ReasoningStep = z.infer<typeof ReasoningStepSchema>;

/**
 * Schema for initiating a new adversarial challenge
 */
export const InitiateChallengeRequestSchema = z.object({
  /** The argument or claim to be challenged */
  argument: z.string().min(1).max(10000),
  /** Initial mode for the dialogue */
  mode: AdversarialModeSchema,
  /** Optional context about the argument domain */
  context: z.string().max(5000).optional(),
  /** Optional hypothesis ID if linked to a case */
  hypothesisId: z.string().uuid().optional(),
  /** Optional case ID for context retrieval */
  caseId: z.string().uuid().optional(),
  /** User ID initiating the challenge */
  userId: z.string().uuid(),
  /** Organization ID for access control */
  organizationId: z.string().uuid(),
  /** Optional initial citations */
  citations: z.array(CitationSchema).default([]),
  /** Session configuration overrides */
  config: z
    .object({
      maxTurns: z.number().int().min(1).max(50).default(20),
      temperature: z.number().min(0).max(2).default(0.7),
      enableCitations: z.boolean().default(true),
      autoModeSwitch: z.boolean().default(false),
    })
    .default({}),
});

export type InitiateChallengeRequest = z.infer<
  typeof InitiateChallengeRequestSchema
>;

/**
 * Schema for continuing an existing dialogue
 */
export const ContinueDialogueRequestSchema = z.object({
  /** Session ID of the active dialogue */
  sessionId: z.string().uuid(),
  /** User's response message */
  message: z.string().min(1).max(10000),
  /** Optional mode switch request */
  switchMode: AdversarialModeSchema.optional(),
  /** Optional new citations to add */
  citations: z.array(CitationSchema).default([]),
  /** User ID for validation */
  userId: z.string().uuid(),
});

export type ContinueDialogueRequest = z.infer<
  typeof ContinueDialogueRequestSchema
>;

/**
 * Schema for requesting final assessment
 */
export const RequestAssessmentSchema = z.object({
  /** Session ID of the dialogue to assess */
  sessionId: z.string().uuid(),
  /** User ID for validation */
  userId: z.string().uuid(),
  /** Additional context for assessment */
  additionalContext: z.string().max(5000).optional(),
  /** Whether to include detailed reasoning chain */
  includeReasoningChain: z.boolean().default(true),
});

export type RequestAssessment = z.infer<typeof RequestAssessmentSchema>;

/**
 * Schema for mode-specific challenge request
 */
export const ModeSpecificChallengeRequestSchema = z.object({
  /** The argument to analyze */
  argument: z.string().min(1).max(10000),
  /** Specific mode to use */
  mode: AdversarialModeSchema,
  /** Maximum depth of analysis */
  depth: z.enum(["shallow", "moderate", "deep"]).default("moderate"),
  /** User ID */
  userId: z.string().uuid(),
  /** Organization ID */
  organizationId: z.string().uuid(),
  /** Optional domain expertise required */
  domain: z.string().max(100).optional(),
});

export type ModeSpecificChallengeRequest = z.infer<
  typeof ModeSpecificChallengeRequestSchema
>;

/**
 * Validates initiate challenge request
 * @param data - Raw input data
 * @returns Validated InitiateChallengeRequest
 * @throws ZodError if validation fails
 */
export function validateInitiateChallengeRequest(
  data: unknown,
): InitiateChallengeRequest {
  return InitiateChallengeRequestSchema.parse(data);
}

/**
 * Validates continue dialogue request
 * @param data - Raw input data
 * @returns Validated ContinueDialogueRequest
 * @throws ZodError if validation fails
 */
export function validateContinueDialogueRequest(
  data: unknown,
): ContinueDialogueRequest {
  return ContinueDialogueRequestSchema.parse(data);
}

/**
 * Validates request assessment request
 * @param data - Raw input data
 * @returns Validated RequestAssessment
 * @throws ZodError if validation fails
 */
export function validateRequestAssessment(data: unknown): RequestAssessment {
  return RequestAssessmentSchema.parse(data);
}

/**
 * Safely validates initiate challenge request
 * @param data - Raw input data
 * @returns SafeParseReturnType with success status
 */
export function safeValidateInitiateChallengeRequest(
  data: unknown,
): z.SafeParseReturnType<unknown, InitiateChallengeRequest> {
  return InitiateChallengeRequestSchema.safeParse(data);
}

/**
 * Safely validates continue dialogue request
 * @param data - Raw input data
 * @returns SafeParseReturnType with success status
 */
export function safeValidateContinueDialogueRequest(
  data: unknown,
): z.SafeParseReturnType<unknown, ContinueDialogueRequest> {
  return ContinueDialogueRequestSchema.safeParse(data);
}
