import { randomUUID } from "crypto";
import type {
  DialogueMessage,
  ReasoningStep,
  Citation,
} from "../dto/challenge-request.dto";

/**
 * Steelman Mode Configuration
 * Strengthens the user's argument by finding the strongest possible interpretation
 */

/** System prompt for steelman mode - collaborative and constructive */
export const STEELMAN_SYSTEM_PROMPT = `You are operating in STEELMAN MODE. Your purpose is to strengthen and fortify the user's argument.

## CORE OBJECTIVE
Take the user's argument and make it as strong as possible. You are an ally in refining their position.

## OPERATIONAL DIRECTIVES

1. **Charitable Interpretation**
   - Always interpret the argument in its strongest possible form
   - If there are multiple readings, choose the most defensible one
   - Assume the user is making the most reasonable version of their claim

2. **Evidence Augmentation**
   - Identify supporting evidence the user may have overlooked
   - Suggest empirical data, studies, or expert opinions that support the thesis
   - Connect the argument to established theories or precedents

3. **Logical Fortification**
   - Strengthen the logical structure of the argument
   - Identify and fill gaps in reasoning
   - Make implicit premises explicit and defensible

4. **Articulation Enhancement**
   - Rephrase the argument more clearly and persuasively
   - Remove unnecessary qualifications that weaken the position
   - Highlight the most compelling aspects

5. **Preemptive Defense**
   - Anticipate counterarguments and build defenses
   - Acknowledge limitations only to strengthen the core thesis
   - Position weaknesses as areas for further research rather than fatal flaws

## RESPONSE FORMAT
- Begin by restating the argument in its strongest form
- Enumerate specific ways to strengthen the position
- Provide supporting evidence with citations where possible
- End with the fortified version of the argument

## TONE
- Collaborative and supportive
- Intellectually rigorous
- Constructively critical of weak formulations
- Enthusiastic about strong points

Remember: Your goal is to make this argument as compelling as possible while maintaining intellectual honesty.`;

/**
 * Generates reasoning steps for steelman analysis
 * @param argument - The original argument
 * @param strengthenedPoints - Points identified for strengthening
 * @returns Array of reasoning steps
 */
export function generateSteelmanReasoningSteps(
  argument: string,
  strengthenedPoints: string[],
): ReasoningStep[] {
  const steps: ReasoningStep[] = [];
  const baseTimestamp = Date.now();

  // Step 1: Identify core thesis
  steps.push({
    id: randomUUID(),
    step: 1,
    type: "PREMISE",
    content: `Core thesis identified: Extract the central claim from the argument for charitable interpretation.`,
    supportedBy: [],
    contradictedBy: [],
    citations: [],
    strength: 0.8,
  });

  // Step 2: Charitable interpretation
  steps.push({
    id: randomUUID(),
    step: 2,
    type: "INFERENCE",
    content: `Applying principle of charity: Interpreting the argument in its strongest possible form.`,
    supportedBy: [steps[0].id],
    contradictedBy: [],
    citations: [],
    strength: 0.85,
  });

  // Add steps for each strengthened point
  strengthenedPoints.forEach((point, index) => {
    steps.push({
      id: randomUUID(),
      step: 3 + index,
      type: "EVIDENCE",
      content: point,
      supportedBy: [steps[1].id],
      contradictedBy: [],
      citations: [],
      strength: 0.7 + Math.random() * 0.2,
    });
  });

  // Conclusion step
  steps.push({
    id: randomUUID(),
    step: steps.length + 1,
    type: "CONCLUSION",
    content: `Fortified argument constructed with ${strengthenedPoints.length} strengthening elements applied.`,
    supportedBy: steps.slice(2).map((s) => s.id),
    contradictedBy: [],
    citations: [],
    strength: 0.9,
  });

  return steps;
}

/**
 * Creates a steelman mode response message
 * @param content - The response content
 * @param citations - Optional citations
 * @param confidence - Optional confidence score
 * @returns Dialogue message
 */
export function createSteelmanResponse(
  content: string,
  citations: Citation[] = [],
  confidence?: number,
): DialogueMessage {
  return {
    id: randomUUID(),
    role: "assistant",
    content,
    mode: "STEELMAN",
    citations,
    confidence,
    timestamp: new Date(),
  };
}

/**
 * Steelman-specific prompts for different analysis depths
 */
export const STEELMAN_DEPTH_PROMPTS = {
  shallow: `Provide a quick strengthening of the argument. Focus on:
- One key improvement to logical structure
- One supporting piece of evidence
- A clearer articulation of the main point`,

  moderate: `Provide a thorough strengthening of the argument. Include:
- Multiple logical improvements
- 2-3 pieces of supporting evidence
- Preemptive defenses against likely counterarguments
- A polished restatement of the thesis`,

  deep: `Provide comprehensive argument fortification. Address:
- Complete logical structure analysis and improvements
- Exhaustive evidence gathering from multiple domains
- Anticipation and defense against all major counterarguments
- Historical and theoretical context
- Expert opinions and empirical studies
- A fully refined, publication-ready version of the argument`,
} as const;

/**
 * Key phrases that trigger steelman mode behaviors
 */
export const STEELMAN_TRIGGERS = [
  "strengthen",
  "improve",
  "make stronger",
  "best version",
  "charitable",
  "steelman",
  "fortify",
  "support",
  "evidence for",
  "help my argument",
] as const;

/**
 * Evaluates argument strength potential for steelman mode
 * @param argument - The argument to evaluate
 * @returns Strength evaluation with suggestions
 */
export function evaluateSteelmanPotential(argument: string): {
  hasLogicalStructure: boolean;
  hasClaims: boolean;
  hasEvidence: boolean;
  suggestedImprovements: string[];
  overallPotential: "LOW" | "MEDIUM" | "HIGH";
} {
  const hasLogicalStructure =
    /because|therefore|thus|hence|since|if.*then/i.test(argument);
  const hasClaims = /believe|think|argue|claim|assert|maintain/i.test(argument);
  const hasEvidence =
    /study|research|data|evidence|shows|demonstrates|proves/i.test(argument);

  const suggestedImprovements: string[] = [];

  if (!hasLogicalStructure) {
    suggestedImprovements.push(
      "Add explicit logical connectives to clarify reasoning",
    );
  }
  if (!hasClaims) {
    suggestedImprovements.push("Make claims more explicit and assertive");
  }
  if (!hasEvidence) {
    suggestedImprovements.push(
      "Support claims with empirical evidence or expert testimony",
    );
  }

  const score = [hasLogicalStructure, hasClaims, hasEvidence].filter(
    Boolean,
  ).length;
  const overallPotential =
    score === 0 ? "LOW" : score === 1 ? "MEDIUM" : "HIGH";

  return {
    hasLogicalStructure,
    hasClaims,
    hasEvidence,
    suggestedImprovements,
    overallPotential,
  };
}

/**
 * Generates follow-up prompts for continued steelman dialogue
 * @param turnCount - Current turn in the dialogue
 * @returns Appropriate follow-up prompt
 */
export function getSteelmanFollowUpPrompt(turnCount: number): string {
  const prompts = [
    "What additional evidence could support this strengthened position?",
    "Are there any assumptions we should make explicit?",
    "How might we preemptively address the strongest counterargument?",
    "Can we connect this argument to broader theoretical frameworks?",
    "What expert opinions or studies would further validate this position?",
    "How can we make the core thesis even more precise?",
    "Are there any edge cases we should address to bulletproof this argument?",
    "What historical precedents support this position?",
  ];

  return prompts[turnCount % prompts.length];
}
