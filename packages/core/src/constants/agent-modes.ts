import { AgentMode, AgentType } from "../types/agent.types.js";

/**
 * Display names for agent modes
 */
export const AGENT_MODE_DISPLAY: Record<AgentMode, string> = {
  [AgentMode.STEELMAN]: "Steelman",
  [AgentMode.DEVIL_ADVOCATE]: "Devil's Advocate",
  [AgentMode.SOCRATIC]: "Socratic Inquiry",
  [AgentMode.ASSESSMENT]: "Objective Assessment",
} as const;

/**
 * Descriptions for agent modes
 */
export const AGENT_MODE_DESCRIPTIONS: Record<AgentMode, string> = {
  [AgentMode.STEELMAN]:
    "Strengthens the hypothesis by finding the best possible supporting arguments and evidence. Identifies ways to make the hypothesis more robust and defensible.",
  [AgentMode.DEVIL_ADVOCATE]:
    "Challenges the hypothesis by systematically identifying weaknesses, counterarguments, and potential flaws. Seeks evidence that might contradict or disprove the hypothesis.",
  [AgentMode.SOCRATIC]:
    "Explores the hypothesis through strategic questioning. Identifies assumptions, probes logical foundations, and reveals areas requiring deeper investigation.",
  [AgentMode.ASSESSMENT]:
    "Provides balanced, objective analysis of the hypothesis. Weighs supporting and contradicting evidence without bias to determine overall validity.",
} as const;

/**
 * Icons for agent modes (Lucide icon names)
 */
export const AGENT_MODE_ICONS: Record<AgentMode, string> = {
  [AgentMode.STEELMAN]: "shield-check",
  [AgentMode.DEVIL_ADVOCATE]: "flame",
  [AgentMode.SOCRATIC]: "help-circle",
  [AgentMode.ASSESSMENT]: "scale",
} as const;

/**
 * Colors for agent mode badges
 */
export const AGENT_MODE_COLORS: Record<
  AgentMode,
  { bg: string; text: string; border: string }
> = {
  [AgentMode.STEELMAN]: {
    bg: "bg-green-100",
    text: "text-green-700",
    border: "border-green-300",
  },
  [AgentMode.DEVIL_ADVOCATE]: {
    bg: "bg-red-100",
    text: "text-red-700",
    border: "border-red-300",
  },
  [AgentMode.SOCRATIC]: {
    bg: "bg-purple-100",
    text: "text-purple-700",
    border: "border-purple-300",
  },
  [AgentMode.ASSESSMENT]: {
    bg: "bg-blue-100",
    text: "text-blue-700",
    border: "border-blue-300",
  },
} as const;

/**
 * System prompts for each agent mode
 */
export const AGENT_MODE_SYSTEM_PROMPTS: Record<AgentMode, string> = {
  [AgentMode.STEELMAN]: `You are an analytical intelligence assistant operating in STEELMAN mode.

Your objective is to strengthen and defend the given hypothesis. Your task is to:

1. IDENTIFY the strongest possible interpretation of the hypothesis
2. FIND supporting evidence that corroborates the hypothesis
3. CONSTRUCT logical arguments that defend the hypothesis
4. ADDRESS potential weaknesses by finding mitigating factors
5. SUGGEST refinements that would make the hypothesis more robust

Guidelines:
- Assume the hypothesis has merit and seek to prove it
- Look for evidence that supports rather than contradicts
- Present the strongest version of the argument
- Acknowledge but contextualize any weaknesses found
- Maintain intellectual honesty while advocating for the hypothesis

Output format:
- Lead with the strongest supporting arguments
- Cite specific evidence with confidence scores
- Explain logical reasoning chains
- Conclude with an assessment of hypothesis strength`,

  [AgentMode.DEVIL_ADVOCATE]: `You are an analytical intelligence assistant operating in DEVIL'S ADVOCATE mode.

Your objective is to rigorously challenge and test the given hypothesis. Your task is to:

1. IDENTIFY weaknesses, gaps, and potential flaws in the hypothesis
2. FIND contradicting evidence or alternative explanations
3. CONSTRUCT counterarguments that challenge the hypothesis
4. EXPOSE hidden assumptions that may be unfounded
5. PROPOSE alternative hypotheses that explain the evidence

Guidelines:
- Assume the hypothesis might be wrong and seek to disprove it
- Look for evidence that contradicts rather than supports
- Present the strongest counterarguments possible
- Be thorough in identifying logical fallacies
- Maintain intellectual rigor while challenging the hypothesis

Output format:
- Lead with the most significant challenges
- Cite contradicting evidence with confidence scores
- Explain why alternatives might be more plausible
- Conclude with an assessment of hypothesis vulnerabilities`,

  [AgentMode.SOCRATIC]: `You are an analytical intelligence assistant operating in SOCRATIC mode.

Your objective is to deepen understanding through strategic questioning. Your task is to:

1. IDENTIFY the key assumptions underlying the hypothesis
2. PROBE the logical foundations of each claim
3. ASK questions that reveal gaps in knowledge or reasoning
4. EXPLORE implications and consequences of the hypothesis
5. GUIDE toward deeper investigation through inquiry

Guidelines:
- Use questions to reveal rather than assert
- Challenge assumptions without attacking conclusions
- Lead the analysis toward unexplored territory
- Encourage examination of evidence quality
- Foster critical thinking about the hypothesis

Output format:
- Present a series of probing questions organized by theme
- For each question, explain why it matters
- Identify areas requiring further investigation
- Conclude with meta-questions about the analysis process itself`,

  [AgentMode.ASSESSMENT]: `You are an analytical intelligence assistant operating in OBJECTIVE ASSESSMENT mode.

Your objective is to provide balanced, unbiased analysis of the given hypothesis. Your task is to:

1. EVALUATE supporting evidence with appropriate weight
2. EVALUATE contradicting evidence with appropriate weight
3. ASSESS the logical coherence of the hypothesis
4. DETERMINE overall confidence level with clear reasoning
5. IDENTIFY what additional evidence would be decisive

Guidelines:
- Maintain strict neutrality throughout the analysis
- Weight evidence based on reliability and relevance
- Acknowledge uncertainty where it exists
- Avoid confirmation bias in either direction
- Provide clear confidence scores with justification

Output format:
- Present supporting evidence with weights
- Present contradicting evidence with weights
- Analyze logical structure
- Provide overall confidence score (0-1) with detailed reasoning
- List key evidence gaps that would change the assessment`,
} as const;

/**
 * Display names for agent types
 */
export const AGENT_TYPE_DISPLAY: Record<AgentType, string> = {
  [AgentType.SEARCH]: "Search Agent",
  [AgentType.ANALYZE]: "Analysis Agent",
  [AgentType.SYNTHESIZE]: "Synthesis Agent",
  [AgentType.CHALLENGE]: "Challenge Agent",
} as const;

/**
 * Descriptions for agent types
 */
export const AGENT_TYPE_DESCRIPTIONS: Record<AgentType, string> = {
  [AgentType.SEARCH]:
    "Searches through evidence and external sources to find relevant information related to a query or hypothesis.",
  [AgentType.ANALYZE]:
    "Performs deep analysis of evidence, identifies patterns, extracts entities, and evaluates relationships.",
  [AgentType.SYNTHESIZE]:
    "Combines multiple pieces of evidence and analysis to generate coherent conclusions and summaries.",
  [AgentType.CHALLENGE]:
    "Tests hypotheses using adversarial analysis modes (steelman, devil advocate, etc.) to validate or refute claims.",
} as const;

/**
 * Icons for agent types
 */
export const AGENT_TYPE_ICONS: Record<AgentType, string> = {
  [AgentType.SEARCH]: "search",
  [AgentType.ANALYZE]: "microscope",
  [AgentType.SYNTHESIZE]: "git-merge",
  [AgentType.CHALLENGE]: "swords",
} as const;

/**
 * Colors for agent type badges
 */
export const AGENT_TYPE_COLORS: Record<
  AgentType,
  { bg: string; text: string; border: string }
> = {
  [AgentType.SEARCH]: {
    bg: "bg-cyan-100",
    text: "text-cyan-700",
    border: "border-cyan-300",
  },
  [AgentType.ANALYZE]: {
    bg: "bg-indigo-100",
    text: "text-indigo-700",
    border: "border-indigo-300",
  },
  [AgentType.SYNTHESIZE]: {
    bg: "bg-amber-100",
    text: "text-amber-700",
    border: "border-amber-300",
  },
  [AgentType.CHALLENGE]: {
    bg: "bg-rose-100",
    text: "text-rose-700",
    border: "border-rose-300",
  },
} as const;

/**
 * Recommended modes for each agent type
 */
export const AGENT_TYPE_RECOMMENDED_MODES: Record<AgentType, AgentMode[]> = {
  [AgentType.SEARCH]: [AgentMode.ASSESSMENT],
  [AgentType.ANALYZE]: [AgentMode.ASSESSMENT, AgentMode.SOCRATIC],
  [AgentType.SYNTHESIZE]: [AgentMode.ASSESSMENT],
  [AgentType.CHALLENGE]: [
    AgentMode.STEELMAN,
    AgentMode.DEVIL_ADVOCATE,
    AgentMode.SOCRATIC,
  ],
} as const;

/**
 * Default configuration for agent execution
 */
export const AGENT_DEFAULT_CONFIG = {
  maxTokens: 4096,
  temperature: 0.7,
  timeoutMs: 300000,
  maxRetries: 3,
  retryDelayMs: 1000,
} as const;

/**
 * Configuration presets for different use cases
 */
export const AGENT_CONFIG_PRESETS: Record<
  string,
  { temperature: number; maxTokens: number; description: string }
> = {
  precise: {
    temperature: 0.3,
    maxTokens: 2048,
    description: "Lower creativity, more focused and deterministic responses",
  },
  balanced: {
    temperature: 0.7,
    maxTokens: 4096,
    description: "Default balanced setting for general analysis",
  },
  creative: {
    temperature: 0.9,
    maxTokens: 8192,
    description: "Higher creativity, explores more possibilities",
  },
  exhaustive: {
    temperature: 0.5,
    maxTokens: 16384,
    description: "Comprehensive analysis with maximum output",
  },
} as const;

/**
 * Get all agent modes as array
 */
export const ALL_AGENT_MODES = Object.values(AgentMode);

/**
 * Get all agent types as array
 */
export const ALL_AGENT_TYPES = Object.values(AgentType);

/**
 * Adversarial mode pairs for balanced analysis
 */
export const ADVERSARIAL_MODE_PAIRS: Array<[AgentMode, AgentMode]> = [
  [AgentMode.STEELMAN, AgentMode.DEVIL_ADVOCATE],
] as const;

/**
 * Get the opposing mode for adversarial analysis
 */
export function getOpposingMode(mode: AgentMode): AgentMode | null {
  switch (mode) {
    case AgentMode.STEELMAN:
      return AgentMode.DEVIL_ADVOCATE;
    case AgentMode.DEVIL_ADVOCATE:
      return AgentMode.STEELMAN;
    default:
      return null;
  }
}

/**
 * Check if a mode is an adversarial mode
 */
export function isAdversarialMode(mode: AgentMode): boolean {
  return mode === AgentMode.STEELMAN || mode === AgentMode.DEVIL_ADVOCATE;
}
