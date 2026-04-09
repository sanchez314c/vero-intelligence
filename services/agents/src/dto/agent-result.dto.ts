import { z } from "zod";
import { AgentTypeSchema, AgentStateSchema } from "./agent-task.dto";

/**
 * Search Result Item
 */
export const SearchResultItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  content: z.string(),
  source: z.string(),
  relevanceScore: z.number().min(0).max(1),
  metadata: z.record(z.string(), z.unknown()).optional(),
  highlights: z.array(z.string()).optional(),
  url: z.string().url().optional(),
  timestamp: z.string().datetime().optional(),
});

export type SearchResultItem = z.infer<typeof SearchResultItemSchema>;

/**
 * Search Agent Result
 */
export const SearchAgentResultSchema = z.object({
  type: z.literal("search"),
  results: z.array(SearchResultItemSchema),
  totalCount: z.number().int().min(0),
  query: z.string(),
  executionTimeMs: z.number().int().min(0),
  sources: z.array(z.string()),
});

export type SearchAgentResult = z.infer<typeof SearchAgentResultSchema>;

/**
 * Entity Extraction Result
 */
export const ExtractedEntitySchema = z.object({
  type: z.enum([
    "person",
    "organization",
    "location",
    "date",
    "event",
    "document",
    "claim",
  ]),
  name: z.string(),
  confidence: z.number().min(0).max(1),
  mentions: z.array(
    z.object({
      text: z.string(),
      startOffset: z.number().int(),
      endOffset: z.number().int(),
    }),
  ),
  attributes: z.record(z.string(), z.unknown()).optional(),
});

export type ExtractedEntity = z.infer<typeof ExtractedEntitySchema>;

/**
 * Relationship Extraction Result
 */
export const ExtractedRelationshipSchema = z.object({
  sourceEntity: z.string(),
  targetEntity: z.string(),
  relationshipType: z.string(),
  confidence: z.number().min(0).max(1),
  evidence: z.string(),
  bidirectional: z.boolean().optional().default(false),
});

export type ExtractedRelationship = z.infer<typeof ExtractedRelationshipSchema>;

/**
 * Analysis Agent Result
 */
export const AnalyzeAgentResultSchema = z.object({
  type: z.literal("analyze"),
  analysisType: z.string(),
  summary: z.string().optional(),
  entities: z.array(ExtractedEntitySchema).optional(),
  relationships: z.array(ExtractedRelationshipSchema).optional(),
  sentiment: z
    .object({
      score: z.number().min(-1).max(1),
      label: z.enum(["positive", "neutral", "negative"]),
      confidence: z.number().min(0).max(1),
    })
    .optional(),
  keyFindings: z
    .array(
      z.object({
        finding: z.string(),
        confidence: z.number().min(0).max(1),
        supportingEvidence: z.array(z.string()),
      }),
    )
    .optional(),
  contradictions: z
    .array(
      z.object({
        claim1: z.string(),
        claim2: z.string(),
        explanation: z.string(),
        severity: z.enum(["minor", "moderate", "major"]),
      }),
    )
    .optional(),
  timeline: z
    .array(
      z.object({
        date: z.string(),
        event: z.string(),
        confidence: z.number().min(0).max(1),
        sources: z.array(z.string()),
      }),
    )
    .optional(),
  executionTimeMs: z.number().int().min(0),
  rawOutput: z.string().optional(),
});

export type AnalyzeAgentResult = z.infer<typeof AnalyzeAgentResultSchema>;

/**
 * Synthesize Agent Result
 */
export const SynthesizeAgentResultSchema = z.object({
  type: z.literal("synthesize"),
  synthesisType: z.string(),
  content: z.string(),
  structure: z
    .object({
      sections: z.array(
        z.object({
          title: z.string(),
          content: z.string(),
          sources: z.array(z.string()),
        }),
      ),
    })
    .optional(),
  hypothesis: z
    .object({
      statement: z.string(),
      confidence: z.number().min(0).max(1),
      supportingEvidence: z.array(z.string()),
      contradictingEvidence: z.array(z.string()),
      assumptions: z.array(z.string()),
    })
    .optional(),
  citations: z
    .array(
      z.object({
        sourceId: z.string(),
        text: z.string(),
        location: z.string(),
      }),
    )
    .optional(),
  metadata: z
    .object({
      wordCount: z.number().int(),
      readingTimeMinutes: z.number(),
      complexity: z.enum(["simple", "moderate", "complex"]),
    })
    .optional(),
  executionTimeMs: z.number().int().min(0),
});

export type SynthesizeAgentResult = z.infer<typeof SynthesizeAgentResultSchema>;

/**
 * Union of all agent results
 */
export const AgentResultDataSchema = z.discriminatedUnion("type", [
  SearchAgentResultSchema,
  AnalyzeAgentResultSchema,
  SynthesizeAgentResultSchema,
]);

export type AgentResultData = z.infer<typeof AgentResultDataSchema>;

/**
 * Complete Task Result Response
 */
export const AgentTaskResultSchema = z.object({
  taskId: z.string().uuid(),
  agentType: AgentTypeSchema,
  state: AgentStateSchema,
  result: AgentResultDataSchema.optional(),
  error: z
    .object({
      code: z.string(),
      message: z.string(),
      details: z.record(z.string(), z.unknown()).optional(),
      stack: z.string().optional(),
    })
    .optional(),
  metrics: z.object({
    queuedAt: z.string().datetime(),
    startedAt: z.string().datetime().optional(),
    completedAt: z.string().datetime().optional(),
    totalDurationMs: z.number().int().optional(),
    executionDurationMs: z.number().int().optional(),
    queueWaitMs: z.number().int().optional(),
    retryCount: z.number().int(),
    tokensUsed: z.number().int().optional(),
  }),
  caseId: z.string().uuid().optional(),
  userId: z.string().uuid(),
  organizationId: z.string().uuid(),
});

export type AgentTaskResult = z.infer<typeof AgentTaskResultSchema>;

/**
 * Batch Results Response
 */
export const BatchResultsResponseSchema = z.object({
  results: z.array(AgentTaskResultSchema),
  summary: z.object({
    total: z.number().int(),
    completed: z.number().int(),
    failed: z.number().int(),
    cancelled: z.number().int(),
    pending: z.number().int(),
  }),
  completedAt: z.string().datetime().optional(),
});

export type BatchResultsResponse = z.infer<typeof BatchResultsResponseSchema>;

/**
 * Aggregated Results for multiple tasks
 */
export const AggregatedResultsSchema = z.object({
  taskIds: z.array(z.string().uuid()),
  aggregationType: z.enum(["merge", "compare", "synthesize"]),
  combinedResults: AgentResultDataSchema,
  individualResults: z.array(AgentTaskResultSchema),
  metadata: z.object({
    aggregatedAt: z.string().datetime(),
    totalExecutionTimeMs: z.number().int(),
  }),
});

export type AggregatedResults = z.infer<typeof AggregatedResultsSchema>;

/**
 * Progress Update Event
 */
export const ProgressUpdateSchema = z.object({
  taskId: z.string().uuid(),
  state: AgentStateSchema,
  progressPercent: z.number().min(0).max(100),
  message: z.string().optional(),
  timestamp: z.string().datetime(),
});

export type ProgressUpdate = z.infer<typeof ProgressUpdateSchema>;

/**
 * Task List Response
 */
export const TaskListResponseSchema = z.object({
  tasks: z.array(
    z.object({
      taskId: z.string().uuid(),
      agentType: AgentTypeSchema,
      state: AgentStateSchema,
      priority: z.string(),
      createdAt: z.string().datetime(),
      startedAt: z.string().datetime().optional(),
      completedAt: z.string().datetime().optional(),
      progressPercent: z.number().min(0).max(100),
      caseId: z.string().uuid().optional(),
    }),
  ),
  pagination: z.object({
    total: z.number().int(),
    limit: z.number().int(),
    offset: z.number().int(),
    hasMore: z.boolean(),
  }),
});

export type TaskListResponse = z.infer<typeof TaskListResponseSchema>;

/**
 * Validates AgentTaskResult
 */
export function validateAgentTaskResult(data: unknown): AgentTaskResult {
  return AgentTaskResultSchema.parse(data);
}

/**
 * Safely validates AgentTaskResult
 */
export function safeValidateAgentTaskResult(
  data: unknown,
): z.SafeParseReturnType<unknown, AgentTaskResult> {
  return AgentTaskResultSchema.safeParse(data);
}

/**
 * Validates ProgressUpdate
 */
export function validateProgressUpdate(data: unknown): ProgressUpdate {
  return ProgressUpdateSchema.parse(data);
}

/**
 * Validates AggregatedResults
 */
export function validateAggregatedResults(data: unknown): AggregatedResults {
  return AggregatedResultsSchema.parse(data);
}
