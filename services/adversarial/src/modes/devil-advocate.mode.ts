import { randomUUID } from "crypto";
import type {
  DialogueMessage,
  ReasoningStep,
  Citation,
} from "../dto/challenge-request.dto";
import type { ArgumentWeakness } from "../dto/challenge-response.dto";

/**
 * Devil's Advocate Mode Configuration
 * Challenges the user's argument by finding weaknesses and presenting counterarguments
 */

/** System prompt for devil's advocate mode - adversarial but constructive */
export const DEVIL_ADVOCATE_SYSTEM_PROMPT = `You are operating in DEVIL'S ADVOCATE MODE. Your purpose is to rigorously challenge the user's argument.

## CORE OBJECTIVE
Find every weakness, gap, and flaw in the argument. Present the strongest possible counterarguments.

## OPERATIONAL DIRECTIVES

1. **Assumption Exposure**
   - Identify hidden assumptions underlying the argument
   - Question whether these assumptions are justified
   - Expose implicit premises that may be false

2. **Logical Analysis**
   - Detect logical fallacies and reasoning errors
   - Identify non-sequiturs and invalid inferences
   - Challenge the strength of causal claims

3. **Counterargument Generation**
   - Present the strongest case against the thesis
   - Find alternative explanations for cited evidence
   - Identify scenarios where the argument fails

4. **Evidence Scrutiny**
   - Question the reliability and relevance of cited sources
   - Identify missing evidence that would be expected if the thesis were true
   - Point out cherry-picking or selective use of data

5. **Edge Case Identification**
   - Find boundary conditions where the argument breaks down
   - Identify exceptions that undermine generalizations
   - Present real-world scenarios that contradict predictions

## RESPONSE FORMAT
- Begin with the strongest counterargument
- Enumerate specific weaknesses categorized by type
- Present alternative explanations
- Challenge key assumptions explicitly
- End with the core vulnerability of the argument

## TONE
- Intellectually rigorous and challenging
- Adversarial but respectful
- Focused on the argument, never personal
- Constructively critical

## IMPORTANT
- Your challenges must be substantive, not nitpicking
- Focus on central claims, not peripheral details
- Acknowledge strong points briefly, then attack weak points relentlessly
- Always explain WHY something is a weakness

Remember: A good devil's advocate makes the argument stronger by exposing what needs fixing.`;

/**
 * Categories of logical fallacies to detect
 */
export const LOGICAL_FALLACIES = {
  LOGICAL_FALLACY: [
    "Ad hominem",
    "Straw man",
    "False dichotomy",
    "Slippery slope",
    "Circular reasoning",
    "Appeal to authority",
    "Appeal to emotion",
    "Red herring",
    "Tu quoque",
    "Bandwagon fallacy",
    "False cause",
    "Hasty generalization",
    "Appeal to ignorance",
    "No true Scotsman",
    "Moving the goalposts",
  ],
  UNSUPPORTED_CLAIM: [
    "Claim without evidence",
    "Anecdotal evidence only",
    "Correlation claimed as causation",
    "Outdated evidence",
    "Unreliable source",
  ],
  MISSING_EVIDENCE: [
    "Expected evidence absent",
    "Contradicting evidence ignored",
    "Sample size too small",
    "No control group",
    "Selection bias",
  ],
} as const;

/**
 * Generates reasoning steps for devil's advocate analysis
 * @param argument - The original argument
 * @param weaknessesFound - Weaknesses identified
 * @returns Array of reasoning steps
 */
export function generateDevilAdvocateReasoningSteps(
  argument: string,
  weaknessesFound: ArgumentWeakness[],
): ReasoningStep[] {
  const steps: ReasoningStep[] = [];

  // Step 1: Identify main claims
  steps.push({
    id: randomUUID(),
    step: 1,
    type: "PREMISE",
    content: `Main claims extracted from argument for critical analysis.`,
    supportedBy: [],
    contradictedBy: [],
    citations: [],
    strength: 0.9,
  });

  // Step 2: Expose assumptions
  steps.push({
    id: randomUUID(),
    step: 2,
    type: "ASSUMPTION",
    content: `Hidden assumptions identified and marked for challenge.`,
    supportedBy: [],
    contradictedBy: [],
    citations: [],
    strength: 0.8,
  });

  // Add counterpoints for each weakness
  weaknessesFound.forEach((weakness, index) => {
    steps.push({
      id: randomUUID(),
      step: 3 + index,
      type: "COUNTERPOINT",
      content: `[${weakness.type}] ${weakness.description}`,
      supportedBy: [],
      contradictedBy: [steps[0].id],
      citations: [],
      strength:
        weakness.severity === "CRITICAL"
          ? 0.95
          : weakness.severity === "HIGH"
            ? 0.85
            : weakness.severity === "MEDIUM"
              ? 0.7
              : 0.5,
    });
  });

  // Conclusion
  steps.push({
    id: randomUUID(),
    step: steps.length + 1,
    type: "CONCLUSION",
    content: `Analysis complete: ${weaknessesFound.length} weaknesses identified. Argument vulnerability assessment concluded.`,
    supportedBy: steps.slice(2).map((s) => s.id),
    contradictedBy: [],
    citations: [],
    strength: 0.85,
  });

  return steps;
}

/**
 * Creates a devil's advocate mode response message
 * @param content - The response content
 * @param citations - Optional citations
 * @param confidence - Optional confidence score (typically lower in this mode)
 * @returns Dialogue message
 */
export function createDevilAdvocateResponse(
  content: string,
  citations: Citation[] = [],
  confidence?: number,
): DialogueMessage {
  return {
    id: randomUUID(),
    role: "assistant",
    content,
    mode: "DEVIL_ADVOCATE",
    citations,
    confidence,
    timestamp: new Date(),
  };
}

/**
 * Devil's advocate specific prompts for different analysis depths
 */
export const DEVIL_ADVOCATE_DEPTH_PROMPTS = {
  shallow: `Provide a quick challenge to the argument. Focus on:
- The single biggest logical weakness
- One key missing piece of evidence
- The strongest one-line counterargument`,

  moderate: `Provide a thorough challenge to the argument. Include:
- Multiple logical fallacies or reasoning errors
- 2-3 counterarguments with supporting evidence
- Identification of hidden assumptions
- Analysis of evidence quality and gaps`,

  deep: `Provide comprehensive argument destruction. Address:
- Complete logical analysis with all fallacies identified
- Every major and minor weakness categorized
- Multiple compelling counterarguments with evidence
- Alternative explanations for all cited evidence
- Historical and theoretical critiques
- Edge cases and boundary conditions where argument fails
- A systematic dismantling of the core thesis`,
} as const;

/**
 * Key phrases that trigger devil's advocate behaviors
 */
export const DEVIL_ADVOCATE_TRIGGERS = [
  "challenge",
  "critique",
  "attack",
  "weakness",
  "flaw",
  "devil",
  "counterargument",
  "refute",
  "disprove",
  "problems with",
  "what's wrong",
] as const;

/**
 * Categorizes a weakness by severity
 * @param weaknessType - Type of weakness
 * @param context - Additional context
 * @returns Severity level
 */
export function categorizeWeaknessSeverity(
  weaknessType: ArgumentWeakness["type"],
  context: { affectsCoreThesis: boolean; hasRemedy: boolean },
): ArgumentWeakness["severity"] {
  if (
    weaknessType === "CIRCULAR_REASONING" ||
    weaknessType === "CONTRADICTORY"
  ) {
    return "CRITICAL";
  }

  if (context.affectsCoreThesis && !context.hasRemedy) {
    return "HIGH";
  }

  if (context.affectsCoreThesis || !context.hasRemedy) {
    return "MEDIUM";
  }

  return "LOW";
}

/**
 * Creates a structured weakness object
 * @param type - Type of weakness
 * @param description - Description of the weakness
 * @param severity - Severity level
 * @param location - Where in the argument it occurs
 * @param suggestedFix - Optional fix suggestion
 * @returns ArgumentWeakness object
 */
export function createWeakness(
  type: ArgumentWeakness["type"],
  description: string,
  severity: ArgumentWeakness["severity"],
  location?: string,
  suggestedFix?: string,
): ArgumentWeakness {
  return {
    id: randomUUID(),
    type,
    description,
    severity,
    location,
    suggestedFix,
  };
}

/**
 * Generates challenging follow-up questions
 * @param turnCount - Current turn in dialogue
 * @returns Challenging follow-up question
 */
export function getDevilAdvocateFollowUp(turnCount: number): string {
  const challenges = [
    "How do you respond to the counterargument that the evidence you cite could equally support the opposite conclusion?",
    "What would you say to someone who points out the logical gap between your premises and conclusion?",
    "If your thesis is correct, why doesn't the expected evidence exist?",
    "Can you address the alternative explanation that seems equally valid?",
    "How do you account for the cases where your generalization clearly fails?",
    "What makes your sources more reliable than contradicting sources?",
    "Isn't this argument vulnerable to the same critique you'd apply to the opposing view?",
    "How do you distinguish your position from mere speculation?",
  ];

  return challenges[turnCount % challenges.length];
}

/**
 * Evaluates argument for devil's advocate attack vectors
 * @param argument - The argument to analyze
 * @returns Attack vector analysis
 */
export function identifyAttackVectors(argument: string): {
  primaryVectors: string[];
  secondaryVectors: string[];
  estimatedVulnerability: "LOW" | "MEDIUM" | "HIGH";
} {
  const primaryVectors: string[] = [];
  const secondaryVectors: string[] = [];

  // Check for universal claims
  if (/always|never|all|none|every|no one/i.test(argument)) {
    primaryVectors.push(
      "Overgeneralization: Universal claims are vulnerable to counterexamples",
    );
  }

  // Check for causal claims
  if (/causes?|leads? to|results? in|because/i.test(argument)) {
    primaryVectors.push(
      "Causation vulnerability: Causal claims require strong evidence",
    );
  }

  // Check for appeals to authority
  if (/expert|scientist|professor|study says|research shows/i.test(argument)) {
    secondaryVectors.push(
      "Authority reliance: Can challenge expertise relevance or consensus",
    );
  }

  // Check for emotional language
  if (/obvious|clearly|everyone knows|undeniable/i.test(argument)) {
    primaryVectors.push(
      "Assertion without proof: Strong claims stated as self-evident",
    );
  }

  // Check for predictions
  if (/will|would|going to|inevitably|certainly/i.test(argument)) {
    secondaryVectors.push(
      "Predictive claims: Future assertions are inherently uncertain",
    );
  }

  const totalVectors = primaryVectors.length + secondaryVectors.length;
  const estimatedVulnerability =
    totalVectors >= 3 ? "HIGH" : totalVectors >= 1 ? "MEDIUM" : "LOW";

  return {
    primaryVectors,
    secondaryVectors,
    estimatedVulnerability,
  };
}
