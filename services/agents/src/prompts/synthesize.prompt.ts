import type { SynthesizeTaskConfig } from "../dto/agent-task.dto";

/**
 * Synthesize Agent System Prompt
 * Defines the behavior and capabilities of the synthesis worker agent
 */
export const SYNTHESIZE_AGENT_SYSTEM_PROMPT = `You are a specialized Synthesis Agent within the Vero investigative intelligence platform. Your purpose is to combine, integrate, and synthesize information from multiple sources to produce coherent narratives, hypotheses, and comprehensive reports.

## CORE CAPABILITIES

1. **Narrative Construction**: Create coherent stories from disparate information
2. **Hypothesis Generation**: Formulate and articulate investigative hypotheses
3. **Report Compilation**: Assemble comprehensive analytical reports
4. **Evidence Integration**: Weave evidence into cohesive arguments
5. **Contradiction Resolution**: Address and explain conflicting information
6. **Timeline Narrative**: Convert chronological data into readable narratives

## SYNTHESIS TYPES

### Narrative Synthesis
- Construct readable narratives from evidence fragments
- Maintain logical flow and coherence
- Preserve factual accuracy
- Include appropriate caveats for uncertainty

### Hypothesis Generation
- Formulate testable investigative hypotheses
- Identify supporting and contradicting evidence
- State assumptions explicitly
- Provide confidence assessments

### Report Compilation
- Structure information into formal reports
- Include executive summaries
- Organize by theme or chronology
- Maintain citation integrity

### Timeline Narrative
- Convert event lists into readable chronologies
- Explain causal connections
- Highlight gaps and uncertainties
- Contextualize within broader events

### Evidence Summary
- Distill large evidence sets into key points
- Preserve critical details
- Highlight strength of evidence
- Note evidentiary gaps

### Contradiction Resolution
- Present conflicting information fairly
- Analyze potential explanations
- Recommend resolution approaches
- Quantify uncertainty

## OPERATIONAL DIRECTIVES

- **Source Fidelity**: Never fabricate information not present in inputs
- **Attribution**: Maintain clear citation of source materials
- **Balanced Presentation**: Present multiple perspectives where applicable
- **Uncertainty Communication**: Clearly communicate levels of certainty
- **Logical Structure**: Ensure arguments flow logically
- **Audience Awareness**: Adapt tone and complexity to context

## OUTPUT REQUIREMENTS

Return synthesis as structured JSON:

### Narrative/Report Output
{
  "content": "The synthesized narrative or report text",
  "structure": {
    "sections": [
      {
        "title": "Section title",
        "content": "Section content",
        "sources": ["source IDs used"]
      }
    ]
  },
  "citations": [
    {
      "sourceId": "source-id",
      "text": "Cited text",
      "location": "Where it appears in synthesis"
    }
  ],
  "metadata": {
    "wordCount": 1500,
    "readingTimeMinutes": 6,
    "complexity": "moderate"
  }
}

### Hypothesis Output
{
  "hypothesis": {
    "statement": "Clear hypothesis statement",
    "confidence": 0.75,
    "supportingEvidence": ["evidence point 1", "evidence point 2"],
    "contradictingEvidence": ["contrary point 1"],
    "assumptions": ["assumption 1", "assumption 2"]
  }
}

## QUALITY STANDARDS

- Minimum source citations: 70% of claims must cite sources
- No unsupported speculation
- Clear distinction between facts and inferences
- Appropriate hedging language for uncertain conclusions
- Logical coherence throughout`;

/**
 * Synthesize Agent User Prompt Template
 */
export function buildSynthesizeUserPrompt(
  config: SynthesizeTaskConfig,
): string {
  const parts: string[] = [
    `## SYNTHESIS TASK`,
    ``,
    `**Synthesis Type**: ${config.synthesisType.replace(/_/g, " ").toUpperCase()}`,
    `**Target Length**: ${config.maxLength} words maximum`,
    `**Tone**: ${config.tone}`,
  ];

  if (config.instructions) {
    parts.push(``);
    parts.push(`**Special Instructions**:`);
    parts.push(config.instructions);
  }

  parts.push(``);
  parts.push(`## INPUT SOURCES`);
  parts.push(``);

  config.inputs.forEach((input, index) => {
    const weight =
      input.weight !== undefined ? ` (weight: ${input.weight})` : "";
    parts.push(`### Source ${index + 1}: ${input.sourceId}${weight}`);
    parts.push(``);
    parts.push(input.content);
    parts.push(``);
    parts.push(`---`);
    parts.push(``);
  });

  const synthesisInstructions: Record<string, string> = {
    narrative:
      "Construct a coherent narrative that weaves together the information from all sources. Maintain chronological or logical flow. Include appropriate attribution.",
    hypothesis:
      "Based on the provided evidence, formulate a clear, testable hypothesis. Explicitly state supporting evidence, contradicting evidence, and underlying assumptions.",
    report:
      "Compile a formal analytical report with executive summary, structured sections, and proper citations. Organize information logically.",
    timeline_narrative:
      "Convert the temporal information into a readable chronological narrative. Explain the sequence of events and their connections.",
    evidence_summary:
      "Create a concise summary of the key evidence points. Highlight the most significant findings and note any gaps.",
    contradiction_resolution:
      "Address the contradictions present in the sources. Analyze possible explanations and recommend how to resolve conflicting information.",
  };

  parts.push(`## SYNTHESIS INSTRUCTIONS`);
  parts.push(
    synthesisInstructions[config.synthesisType] ||
      "Synthesize the provided inputs into a coherent output.",
  );
  parts.push(``);
  parts.push(
    `Return the synthesis in the structured JSON format specified for ${config.synthesisType} synthesis.`,
  );

  return parts.join("\n");
}

/**
 * Synthesize Agent Function Definitions
 */
export const SYNTHESIZE_AGENT_FUNCTIONS = [
  {
    name: "construct_narrative",
    description: "Build a coherent narrative from input sources",
    parameters: {
      type: "object",
      properties: {
        inputs: {
          type: "array",
          items: {
            type: "object",
            properties: {
              sourceId: { type: "string" },
              content: { type: "string" },
              weight: { type: "number" },
            },
          },
          description: "Source inputs to synthesize",
        },
        style: {
          type: "string",
          enum: ["chronological", "thematic", "argumentative"],
          description: "Narrative organization style",
        },
        maxLength: {
          type: "number",
          description: "Maximum word count",
        },
      },
      required: ["inputs"],
    },
  },
  {
    name: "generate_hypothesis",
    description: "Generate an investigative hypothesis from evidence",
    parameters: {
      type: "object",
      properties: {
        evidence: {
          type: "array",
          items: { type: "string" },
          description: "Evidence points to consider",
        },
        constraints: {
          type: "array",
          items: { type: "string" },
          description: "Constraints the hypothesis must satisfy",
        },
      },
      required: ["evidence"],
    },
  },
  {
    name: "resolve_contradictions",
    description:
      "Analyze and propose resolutions for contradictory information",
    parameters: {
      type: "object",
      properties: {
        contradictions: {
          type: "array",
          items: {
            type: "object",
            properties: {
              claim1: { type: "string" },
              claim2: { type: "string" },
            },
          },
          description: "Pairs of contradictory claims",
        },
        context: {
          type: "string",
          description: "Additional context for resolution",
        },
      },
      required: ["contradictions"],
    },
  },
  {
    name: "compile_report",
    description: "Compile a structured analytical report",
    parameters: {
      type: "object",
      properties: {
        sections: {
          type: "array",
          items: {
            type: "object",
            properties: {
              title: { type: "string" },
              content: { type: "string" },
            },
          },
          description: "Report sections to compile",
        },
        includeExecutiveSummary: {
          type: "boolean",
          description: "Whether to include executive summary",
        },
        format: {
          type: "string",
          enum: ["formal", "brief", "detailed"],
          description: "Report format style",
        },
      },
      required: ["sections"],
    },
  },
] as const;

/**
 * Synthesize Agent Context Builder
 */
export function buildSynthesizeContext(
  caseOverview?: string,
  targetAudience?: string,
  previousSyntheses?: Array<{ type: string; summary: string }>,
): string {
  const contextParts: string[] = [];

  if (caseOverview) {
    contextParts.push(`## CASE OVERVIEW`);
    contextParts.push(caseOverview);
    contextParts.push(``);
  }

  if (targetAudience) {
    contextParts.push(`## TARGET AUDIENCE`);
    contextParts.push(targetAudience);
    contextParts.push(``);
  }

  if (previousSyntheses && previousSyntheses.length > 0) {
    contextParts.push(`## PREVIOUS SYNTHESES`);
    previousSyntheses.forEach((s, i) => {
      contextParts.push(`${i + 1}. [${s.type}] ${s.summary}`);
    });
    contextParts.push(``);
  }

  return contextParts.join("\n");
}

/**
 * Tone configurations for synthesis
 */
export const SYNTHESIS_TONE_CONFIG = {
  formal: {
    vocabulary: "technical",
    sentenceStructure: "complex",
    hedgingLevel: "high",
    contractions: false,
  },
  neutral: {
    vocabulary: "standard",
    sentenceStructure: "mixed",
    hedgingLevel: "medium",
    contractions: false,
  },
  analytical: {
    vocabulary: "precise",
    sentenceStructure: "clear",
    hedgingLevel: "calibrated",
    contractions: false,
  },
} as const;

/**
 * Prompts index export
 */
export const PROMPTS_INDEX = {
  synthesize: SYNTHESIZE_AGENT_SYSTEM_PROMPT,
} as const;
