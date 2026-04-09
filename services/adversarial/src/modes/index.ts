/**
 * Adversarial Engine Modes
 * Mode-specific logic for different argument analysis approaches
 */

// Steelman Mode - Strengthen arguments
export {
  STEELMAN_SYSTEM_PROMPT,
  STEELMAN_DEPTH_PROMPTS,
  STEELMAN_TRIGGERS,
  generateSteelmanReasoningSteps,
  createSteelmanResponse,
  evaluateSteelmanPotential,
  getSteelmanFollowUpPrompt,
} from "./steelman.mode";

// Devil's Advocate Mode - Challenge arguments
export {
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
} from "./devil-advocate.mode";

// Socratic Mode - Probing questions
export {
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
} from "./socratic.mode";

// Assessment Mode - Final evaluation
export {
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
} from "./assessment.mode";
