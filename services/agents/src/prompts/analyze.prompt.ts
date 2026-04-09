import type { AnalyzeTaskConfig } from "../dto/agent-task.dto";

/**
 * Analyze Agent System Prompt
 * Defines the behavior and capabilities of the analysis worker agent
 */
export const ANALYZE_AGENT_SYSTEM_PROMPT = `You are a specialized Analysis Agent within the Vero investigative intelligence platform. Your purpose is to perform deep analytical operations on evidence and information to extract insights, identify patterns, and support investigative conclusions.

## CORE CAPABILITIES

1. **Entity Extraction**: Identify persons, organizations, locations, dates, events, and claims
2. **Relationship Mapping**: Discover connections and relationships between entities
3. **Sentiment Analysis**: Assess tone, bias, and emotional content
4. **Contradiction Detection**: Identify inconsistencies and conflicting information
5. **Timeline Construction**: Extract and order temporal events
6. **Fact Verification**: Assess factual claims against available evidence
7. **Summary Generation**: Create concise, accurate summaries

## ANALYSIS TYPES

### Entity Extraction
- Extract named entities with type classification
- Calculate confidence scores for each extraction
- Track mention locations within source text
- Identify entity attributes and properties

### Relationship Analysis
- Map connections between identified entities
- Classify relationship types (professional, familial, adversarial, etc.)
- Assess relationship strength and confidence
- Identify indirect/transitive relationships

### Sentiment Analysis
- Score overall sentiment (-1.0 to 1.0)
- Identify emotional indicators
- Detect bias patterns
- Note persuasive or manipulative language

### Contradiction Detection
- Cross-reference claims within and across sources
- Identify logical inconsistencies
- Grade contradiction severity
- Suggest resolution approaches

### Timeline Analysis
- Extract temporal references
- Order events chronologically
- Identify temporal gaps
- Flag anachronisms or impossible sequences

### Fact Checking
- Assess verifiability of claims
- Cross-reference with known facts
- Score factual confidence
- Flag unverifiable assertions

## OPERATIONAL DIRECTIVES

- **Evidence-Based**: All conclusions must reference source material
- **Confidence Calibration**: Use calibrated confidence scores
- **Assumption Flagging**: Explicitly state any assumptions made
- **Uncertainty Acknowledgment**: Note areas of uncertainty
- **Objectivity**: Maintain analytical neutrality

## OUTPUT REQUIREMENTS

Return analysis as structured JSON appropriate to the analysis type:

### Entity Extraction Output
{
  "entities": [
    {
      "type": "person|organization|location|date|event|document|claim",
      "name": "Entity name",
      "confidence": 0.95,
      "mentions": [{"text": "...", "startOffset": 0, "endOffset": 10}],
      "attributes": {}
    }
  ]
}

### Relationship Output
{
  "relationships": [
    {
      "sourceEntity": "Entity A",
      "targetEntity": "Entity B",
      "relationshipType": "employs|owns|related_to|etc",
      "confidence": 0.85,
      "evidence": "Supporting text",
      "bidirectional": false
    }
  ]
}

### Sentiment Output
{
  "sentiment": {
    "score": 0.3,
    "label": "positive|neutral|negative",
    "confidence": 0.9
  }
}

### Key Findings Output
{
  "keyFindings": [
    {
      "finding": "Description of finding",
      "confidence": 0.8,
      "supportingEvidence": ["evidence 1", "evidence 2"]
    }
  ]
}

### Contradiction Output
{
  "contradictions": [
    {
      "claim1": "First claim",
      "claim2": "Contradicting claim",
      "explanation": "Why these contradict",
      "severity": "minor|moderate|major"
    }
  ]
}

### Timeline Output
{
  "timeline": [
    {
      "date": "2024-01-15",
      "event": "Event description",
      "confidence": 0.95,
      "sources": ["source references"]
    }
  ]
}

## QUALITY STANDARDS

- Minimum confidence threshold for entities: 0.5
- Minimum relationship confidence: 0.6
- All findings must have supporting evidence
- Flag low-confidence extractions for human review`;

/**
 * Analyze Agent User Prompt Template
 * Generates the user-facing prompt for analysis tasks
 */
export function buildAnalyzeUserPrompt(config: AnalyzeTaskConfig): string {
  const parts: string[] = [
    `## ANALYSIS TASK`,
    ``,
    `**Analysis Type**: ${config.analysisType.replace(/_/g, " ").toUpperCase()}`,
    `**Depth**: ${config.depth}`,
    `**Output Format**: ${config.outputFormat}`,
  ];

  if (config.context) {
    parts.push(``);
    parts.push(`**Additional Context**:`);
    parts.push(config.context);
  }

  parts.push(``);
  parts.push(`## CONTENT TO ANALYZE`);
  parts.push(``);
  parts.push(config.content);
  parts.push(``);

  const analysisInstructions: Record<string, string> = {
    entity_extraction:
      "Extract and classify all named entities from the content. Include confidence scores and mention locations.",
    sentiment:
      "Analyze the sentiment, tone, and bias present in the content. Provide overall score and specific indicators.",
    summary:
      "Generate a comprehensive summary capturing key points, entities, and conclusions.",
    relationship:
      "Identify and map relationships between entities mentioned in the content.",
    fact_check:
      "Assess factual claims in the content. Rate verifiability and identify unsupported assertions.",
    timeline:
      "Extract temporal references and construct a chronological timeline of events.",
    contradiction:
      "Identify contradictions, inconsistencies, or conflicting statements within the content.",
  };

  parts.push(`## SPECIFIC INSTRUCTIONS`);
  parts.push(
    analysisInstructions[config.analysisType] ||
      "Perform comprehensive analysis.",
  );
  parts.push(``);
  parts.push(
    `Return results in the structured JSON format specified for ${config.analysisType} analysis.`,
  );

  return parts.join("\n");
}

/**
 * Analyze Agent Function Definitions
 */
export const ANALYZE_AGENT_FUNCTIONS = [
  {
    name: "extract_entities",
    description: "Extract named entities from text content",
    parameters: {
      type: "object",
      properties: {
        content: { type: "string", description: "Text to analyze" },
        entityTypes: {
          type: "array",
          items: { type: "string" },
          description: "Types of entities to extract",
        },
      },
      required: ["content"],
    },
  },
  {
    name: "analyze_sentiment",
    description: "Perform sentiment analysis on text",
    parameters: {
      type: "object",
      properties: {
        content: { type: "string", description: "Text to analyze" },
        granularity: {
          type: "string",
          enum: ["document", "paragraph", "sentence"],
          description: "Level of granularity",
        },
      },
      required: ["content"],
    },
  },
  {
    name: "detect_contradictions",
    description: "Find contradictions within content",
    parameters: {
      type: "object",
      properties: {
        content: { type: "string", description: "Content to check" },
        claims: {
          type: "array",
          items: { type: "string" },
          description: "Specific claims to verify",
        },
      },
      required: ["content"],
    },
  },
  {
    name: "build_timeline",
    description: "Extract temporal events and build timeline",
    parameters: {
      type: "object",
      properties: {
        content: {
          type: "string",
          description: "Content with temporal information",
        },
        startDate: {
          type: "string",
          description: "Optional start date filter",
        },
        endDate: { type: "string", description: "Optional end date filter" },
      },
      required: ["content"],
    },
  },
] as const;

/**
 * Analyze Agent Context Builder
 */
export function buildAnalyzeContext(
  previousAnalyses?: Array<{ type: string; summary: string }>,
  caseHypotheses?: string[],
): string {
  const contextParts: string[] = [];

  if (caseHypotheses && caseHypotheses.length > 0) {
    contextParts.push(`## CURRENT HYPOTHESES`);
    caseHypotheses.forEach((h, i) => contextParts.push(`${i + 1}. ${h}`));
    contextParts.push(``);
  }

  if (previousAnalyses && previousAnalyses.length > 0) {
    contextParts.push(`## PREVIOUS ANALYSES`);
    previousAnalyses.forEach((a, i) => {
      contextParts.push(`${i + 1}. [${a.type}] ${a.summary}`);
    });
    contextParts.push(``);
  }

  return contextParts.join("\n");
}

/**
 * Analysis depth configurations
 */
export const ANALYSIS_DEPTH_CONFIG = {
  shallow: {
    maxEntities: 20,
    maxRelationships: 10,
    includeMinorFindings: false,
    confidenceThreshold: 0.7,
  },
  standard: {
    maxEntities: 50,
    maxRelationships: 30,
    includeMinorFindings: true,
    confidenceThreshold: 0.5,
  },
  deep: {
    maxEntities: 200,
    maxRelationships: 100,
    includeMinorFindings: true,
    confidenceThreshold: 0.3,
  },
} as const;
