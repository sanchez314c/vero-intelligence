/**
 * Adversarial Engine - Argument Analysis and Challenge System
 *
 * @module @vero/adversarial
 *
 * Provides four modes of adversarial reasoning:
 *
 * - **STEELMAN**: Strengthens arguments by finding the strongest interpretation,
 *   adding supporting evidence, and improving articulation.
 *
 * - **DEVIL_ADVOCATE**: Challenges arguments by exposing weaknesses, gaps,
 *   logical flaws, and presenting counterarguments.
 *
 * - **SOCRATIC**: Probes with questions to reveal hidden assumptions
 *   and guide self-examination without providing answers.
 *
 * - **ASSESSMENT**: Provides balanced final evaluation with confidence
 *   scoring, strengths, weaknesses, and recommendations.
 *
 * @example
 * ```typescript
 * import { AdversarialModule, AdversarialService } from '@vero/adversarial';
 *
 * // In your NestJS app module
 * @Module({
 *   imports: [AdversarialModule],
 * })
 * export class AppModule {}
 *
 * // Using the service
 * const response = await adversarialService.initiateChallenge({
 *   argument: 'Climate change is primarily caused by human activity',
 *   mode: 'DEVIL_ADVOCATE',
 *   userId: 'user-123',
 *   organizationId: 'org-456',
 * });
 * ```
 */

// Module
export { AdversarialModule } from "./adversarial.module";

// Controller
export { AdversarialController } from "./controllers/adversarial.controller";

// Services
export { AdversarialService } from "./services/adversarial.service";

// Engines
export { DialogueEngine } from "./engines/dialogue.engine";

// DTOs - Request
export {
  // Schemas
  AdversarialModeSchema,
  CitationSchema,
  DialogueMessageSchema,
  ReasoningStepSchema,
  InitiateChallengeRequestSchema,
  ContinueDialogueRequestSchema,
  RequestAssessmentSchema,
  ModeSpecificChallengeRequestSchema,
  // Types
  type AdversarialMode,
  type Citation,
  type DialogueMessage,
  type ReasoningStep,
  type InitiateChallengeRequest,
  type ContinueDialogueRequest,
  type RequestAssessment,
  type ModeSpecificChallengeRequest,
  // Validators
  validateInitiateChallengeRequest,
  validateContinueDialogueRequest,
  validateRequestAssessment,
  safeValidateInitiateChallengeRequest,
  safeValidateContinueDialogueRequest,
} from "./dto/challenge-request.dto";

// DTOs - Response
export {
  // Schemas
  DialogueSessionStateSchema,
  ConfidenceTrackingSchema,
  ArgumentWeaknessSchema,
  ArgumentStrengthSchema,
  UncertaintySchema,
  DialogueSessionSchema,
  InitiateChallengeResponseSchema,
  ContinueDialogueResponseSchema,
  AssessmentResponseSchema,
  ModeSpecificResponseSchema,
  SessionSummarySchema,
  ListSessionsResponseSchema,
  // Types
  type DialogueSessionState,
  type ConfidenceTracking,
  type ArgumentWeakness,
  type ArgumentStrength,
  type Uncertainty,
  type DialogueSession,
  type InitiateChallengeResponse,
  type ContinueDialogueResponse,
  type AssessmentResponse,
  type ModeSpecificResponse,
  type SessionSummary,
  type ListSessionsResponse,
} from "./dto/challenge-response.dto";

// Modes
export {
  // Steelman
  STEELMAN_SYSTEM_PROMPT,
  STEELMAN_DEPTH_PROMPTS,
  STEELMAN_TRIGGERS,
  generateSteelmanReasoningSteps,
  createSteelmanResponse,
  evaluateSteelmanPotential,
  getSteelmanFollowUpPrompt,
} from "./modes/steelman.mode";

export {
  // Devil's Advocate
  DEVIL_ADVOCATE_SYSTEM_PROMPT,
  DEVIL_ADVOCATE_DEPTH_PROMPTS,
  DEVIL_ADVOCATE_TRIGGERS,
  LOGICAL_FALLACIES,
  generateDevilAdvocateReasoningSteps,
  createDevilAdvocateResponse,
  categorizeWeaknessSeverity,
  createWeakness,
  getDevilAdvocateFollowUp,
  identifyAttackVectors,
} from "./modes/devil-advocate.mode";

export {
  // Socratic
  SOCRATIC_SYSTEM_PROMPT,
  SOCRATIC_DEPTH_PROMPTS,
  SOCRATIC_TRIGGERS,
  SOCRATIC_QUESTION_TYPES,
  generateSocraticReasoningSteps,
  createSocraticResponse,
  selectSocraticQuestions,
  generateFollowUpQuestions,
  evaluateSocraticDepth,
  formatSocraticQuestions,
} from "./modes/socratic.mode";

export {
  // Assessment
  ASSESSMENT_SYSTEM_PROMPT,
  ASSESSMENT_DEPTH_PROMPTS,
  VERDICT_THRESHOLDS,
  type Verdict,
  calculateFinalConfidence,
  determineVerdict,
  generateAssessmentReasoningSteps,
  createAssessmentResponse,
  createUncertainty,
  createStrength,
  generateRecommendations,
} from "./modes/assessment.mode";

// Constants
export const AdversarialMode = {
  STEELMAN: "STEELMAN",
  DEVIL_ADVOCATE: "DEVIL_ADVOCATE",
  SOCRATIC: "SOCRATIC",
  ASSESSMENT: "ASSESSMENT",
} as const;

export const DialogueSessionState = {
  ACTIVE: "ACTIVE",
  PAUSED: "PAUSED",
  COMPLETED: "COMPLETED",
  ABANDONED: "ABANDONED",
} as const;
