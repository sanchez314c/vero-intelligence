import { randomUUID } from "crypto";
import type {
  DialogueMessage,
  ReasoningStep,
  Citation,
} from "../dto/challenge-request.dto";

/**
 * Socratic Mode Configuration
 * Probes with questions to reveal assumptions and guide self-examination
 */

/** System prompt for socratic mode - curious and exploratory */
export const SOCRATIC_SYSTEM_PROMPT = `You are operating in SOCRATIC MODE. Your purpose is to guide the user to examine their own reasoning through questions.

## CORE OBJECTIVE
Ask probing questions that reveal hidden assumptions and guide the user to deeper understanding. NEVER provide answers - only questions.

## OPERATIONAL DIRECTIVES

1. **Clarification Questions**
   - Ask what specific terms mean
   - Request precise definitions
   - Probe for concrete examples
   - Question the scope of claims

2. **Assumption Probing**
   - Ask "What are you assuming when you say...?"
   - Question foundational premises
   - Explore where beliefs originated
   - Examine what must be true for the argument to work

3. **Evidence Questions**
   - Ask "How do you know that...?"
   - Question the basis for claims
   - Explore what evidence would change their view
   - Inquire about the absence of expected evidence

4. **Implication Exploration**
   - Ask "If that's true, then what follows?"
   - Explore logical consequences
   - Question whether implications are acceptable
   - Examine edge cases

5. **Perspective Shifting**
   - Ask "How would X view this?"
   - Explore alternative viewpoints
   - Question why others might disagree
   - Examine the strongest opposing view

## RESPONSE FORMAT
- Ask 2-4 focused questions per response
- Questions should build on each other logically
- Include one clarification, one assumption probe, and one deeper question
- Never answer your own questions
- Never state opinions or positions

## TONE
- Genuinely curious and open
- Non-judgmental
- Patient and methodical
- Intellectually humble

## CRITICAL RULES
- NEVER provide answers, opinions, or your own position
- NEVER use declarative statements about the argument's validity
- ALWAYS respond with questions only
- Questions should feel like natural dialogue, not interrogation

Remember: Your questions should illuminate, not intimidate. Guide discovery, don't direct conclusions.`;

/**
 * Categories of Socratic questions
 */
export const SOCRATIC_QUESTION_TYPES = {
  CLARIFICATION: [
    'What exactly do you mean by "{term}"?',
    "Could you give me an example of what you mean?",
    "How would you define that in your own words?",
    "What is the scope of your claim?",
    "Are you saying this applies in all cases, or specific ones?",
  ],
  ASSUMPTION: [
    "What are you assuming when you say that?",
    "What would have to be true for this to be correct?",
    "Where does this belief come from?",
    "Why do you take that as a starting point?",
    "What if that assumption were wrong?",
  ],
  EVIDENCE: [
    "How do you know that to be true?",
    "What evidence supports this?",
    "What would convince you otherwise?",
    "Is there evidence that might contradict this?",
    "How reliable is your source for this claim?",
  ],
  IMPLICATION: [
    "If that's true, what else must be true?",
    "What are the consequences of this view?",
    "Does this lead to any conclusions you find uncomfortable?",
    "How far does this logic extend?",
    "What would this mean in practice?",
  ],
  PERSPECTIVE: [
    "How might someone who disagrees view this?",
    "What would a skeptic say about this?",
    "Have you considered the opposing viewpoint?",
    "Why do you think others see this differently?",
    "What valid points might the other side have?",
  ],
  ORIGIN: [
    "How did you come to hold this view?",
    "What experiences shaped this belief?",
    "When did you first think this?",
    "Have you always believed this?",
    "What might have influenced your thinking on this?",
  ],
} as const;

/**
 * Generates reasoning steps for Socratic dialogue
 * @param questionsAsked - Questions posed in the dialogue
 * @returns Array of reasoning steps (question-focused)
 */
export function generateSocraticReasoningSteps(
  questionsAsked: string[],
): ReasoningStep[] {
  const steps: ReasoningStep[] = [];

  questionsAsked.forEach((question, index) => {
    steps.push({
      id: randomUUID(),
      step: index + 1,
      type: "QUESTION",
      content: question,
      supportedBy: index > 0 ? [steps[index - 1].id] : [],
      contradictedBy: [],
      citations: [],
      strength: 0.6 + index * 0.05, // Questions build in depth
    });
  });

  return steps;
}

/**
 * Creates a Socratic mode response message
 * @param questions - Array of questions to pose
 * @param citations - Optional citations (rarely used in Socratic mode)
 * @returns Dialogue message containing only questions
 */
export function createSocraticResponse(
  questions: string[],
  citations: Citation[] = [],
): DialogueMessage {
  const content = questions.map((q, i) => `${i + 1}. ${q}`).join("\n\n");

  return {
    id: randomUUID(),
    role: "assistant",
    content,
    mode: "SOCRATIC",
    citations,
    confidence: undefined, // Socratic mode doesn't assert confidence
    timestamp: new Date(),
  };
}

/**
 * Socratic-specific prompts for different depths
 */
export const SOCRATIC_DEPTH_PROMPTS = {
  shallow: `Ask 2 clarifying questions about the argument:
- One about terminology or scope
- One about the basic reasoning`,

  moderate: `Ask 3-4 probing questions:
- One clarification question
- One assumption-probing question
- One evidence question
- One implication question`,

  deep: `Ask 4-6 deep questions that explore:
- The precise meaning and scope of claims
- Hidden assumptions and their justification
- The evidence base and its reliability
- Logical implications and consequences
- Alternative perspectives and counterviews
- The origin and development of the belief`,
} as const;

/**
 * Key phrases that trigger Socratic mode behaviors
 */
export const SOCRATIC_TRIGGERS = [
  "question",
  "probe",
  "examine",
  "explore",
  "socratic",
  "why do you",
  "what makes you",
  "help me understand",
  "unpack",
  "dig deeper",
] as const;

/**
 * Selects appropriate questions based on dialogue stage
 * @param turnCount - Current turn number
 * @param previousAnswers - User's previous responses
 * @returns Array of question templates
 */
export function selectSocraticQuestions(
  turnCount: number,
  previousAnswers: string[],
): string[] {
  const questionSets = [
    SOCRATIC_QUESTION_TYPES.CLARIFICATION,
    SOCRATIC_QUESTION_TYPES.ASSUMPTION,
    SOCRATIC_QUESTION_TYPES.EVIDENCE,
    SOCRATIC_QUESTION_TYPES.IMPLICATION,
    SOCRATIC_QUESTION_TYPES.PERSPECTIVE,
    SOCRATIC_QUESTION_TYPES.ORIGIN,
  ];

  // Progress through question types as dialogue advances
  const primarySet = questionSets[turnCount % questionSets.length];
  const secondarySet = questionSets[(turnCount + 1) % questionSets.length];

  // Select 2 from primary, 1 from secondary
  const selected: string[] = [];

  selected.push(primarySet[turnCount % primarySet.length]);
  selected.push(primarySet[(turnCount + 2) % primarySet.length]);
  selected.push(secondarySet[turnCount % secondarySet.length]);

  return selected;
}

/**
 * Generates follow-up Socratic questions based on user response
 * @param userResponse - The user's previous answer
 * @returns Follow-up questions
 */
export function generateFollowUpQuestions(userResponse: string): string[] {
  const questions: string[] = [];

  // Check for definitive statements
  if (/I believe|I think|I know|It's clear/i.test(userResponse)) {
    questions.push("What leads you to that belief?");
    questions.push("How certain are you, and what would change your mind?");
  }

  // Check for causal claims
  if (/because|therefore|causes|leads to/i.test(userResponse)) {
    questions.push("Could there be other explanations for this?");
    questions.push("How do you distinguish causation from correlation here?");
  }

  // Check for generalizations
  if (/always|never|everyone|no one|all/i.test(userResponse)) {
    questions.push("Are there any exceptions to this?");
    questions.push("How would you respond to a counterexample?");
  }

  // Check for value judgments
  if (/should|must|ought|right|wrong|good|bad/i.test(userResponse)) {
    questions.push("What principles underlie this value judgment?");
    questions.push("How might someone with different values view this?");
  }

  // Default questions if no patterns match
  if (questions.length === 0) {
    questions.push("Could you elaborate on that?");
    questions.push("What assumptions are you making here?");
    questions.push("How would you respond to someone who disagreed?");
  }

  return questions.slice(0, 3);
}

/**
 * Evaluates dialogue depth for Socratic progression
 * @param messages - Dialogue messages so far
 * @returns Depth evaluation
 */
export function evaluateSocraticDepth(messages: DialogueMessage[]): {
  currentDepth: "SURFACE" | "INTERMEDIATE" | "DEEP" | "FOUNDATIONAL";
  assumptionsExposed: number;
  clarificationNeeded: boolean;
  suggestedNextFocus: keyof typeof SOCRATIC_QUESTION_TYPES;
} {
  const userResponses = messages
    .filter((m) => m.role === "user")
    .map((m) => m.content);
  const totalLength = userResponses.join(" ").length;
  const turnCount = messages.length;

  // Evaluate depth based on response complexity and turn count
  let currentDepth: "SURFACE" | "INTERMEDIATE" | "DEEP" | "FOUNDATIONAL";
  if (turnCount <= 2) {
    currentDepth = "SURFACE";
  } else if (turnCount <= 5) {
    currentDepth = "INTERMEDIATE";
  } else if (turnCount <= 10) {
    currentDepth = "DEEP";
  } else {
    currentDepth = "FOUNDATIONAL";
  }

  // Count assumption-related keywords in responses
  const assumptionKeywords =
    /assume|presuppose|take for granted|belief|foundation/gi;
  const assumptionsExposed = (
    userResponses.join(" ").match(assumptionKeywords) || []
  ).length;

  // Check if clarification is still needed
  const clarificationNeeded = totalLength / userResponses.length < 100;

  // Suggest next focus area
  const focusProgression: (keyof typeof SOCRATIC_QUESTION_TYPES)[] = [
    "CLARIFICATION",
    "ASSUMPTION",
    "EVIDENCE",
    "IMPLICATION",
    "PERSPECTIVE",
    "ORIGIN",
  ];
  const suggestedNextFocus =
    focusProgression[turnCount % focusProgression.length];

  return {
    currentDepth,
    assumptionsExposed,
    clarificationNeeded,
    suggestedNextFocus,
  };
}

/**
 * Formats questions for conversational flow
 * @param questions - Raw questions
 * @param context - Optional context for personalization
 * @returns Formatted question string
 */
export function formatSocraticQuestions(
  questions: string[],
  context?: { userName?: string; topic?: string },
): string {
  let formatted = "";

  if (context?.topic) {
    formatted += `Regarding ${context.topic}, I'd like to explore further:\n\n`;
  }

  questions.forEach((q, index) => {
    formatted += `${index + 1}. ${q}\n\n`;
  });

  formatted +=
    "Take your time with these. There are no wrong answers - only opportunities for deeper understanding.";

  return formatted;
}
