import { z } from "zod";

/**
 * Agent Type Enumeration
 * Defines the types of worker agents available in the system
 */
export const AgentTypeSchema = z.enum(["search", "analyze", "synthesize"]);
export type AgentType = z.infer<typeof AgentTypeSchema>;

/**
 * Agent Priority Levels
 * Higher priority tasks are processed first in the queue
 */
export const AgentPrioritySchema = z.enum([
  "low",
  "normal",
  "high",
  "critical",
]);
export type AgentPriority = z.infer<typeof AgentPrioritySchema>;

/**
 * Priority numeric mapping for queue ordering
 */
export const PRIORITY_VALUES: Record<AgentPriority, number> = {
  low: 1,
  normal: 2,
  high: 3,
  critical: 4,
} as const;

/**
 * Agent State Machine States
 */
export const AgentStateSchema = z.enum([
  "idle",
  "queued",
  "running",
  "completed",
  "failed",
  "cancelled",
]);
export type AgentState = z.infer<typeof AgentStateSchema>;

/**
 * Search Task Configuration
 */
export const SearchTaskConfigSchema = z.object({
  query: z.string().min(1, "Search query is required"),
  sources: z.array(z.string()).optional().default([]),
  maxResults: z.number().int().min(1).max(100).optional().default(10),
  filters: z.record(z.string(), z.unknown()).optional().default({}),
  includeMetadata: z.boolean().optional().default(true),
});
export type SearchTaskConfig = z.infer<typeof SearchTaskConfigSchema>;

/**
 * Analyze Task Configuration
 */
export const AnalyzeTaskConfigSchema = z.object({
  content: z.string().min(1, "Content to analyze is required"),
  analysisType: z.enum([
    "entity_extraction",
    "sentiment",
    "summary",
    "relationship",
    "fact_check",
    "timeline",
    "contradiction",
  ]),
  context: z.string().optional(),
  depth: z.enum(["shallow", "standard", "deep"]).optional().default("standard"),
  outputFormat: z
    .enum(["text", "json", "structured"])
    .optional()
    .default("json"),
});
export type AnalyzeTaskConfig = z.infer<typeof AnalyzeTaskConfigSchema>;

/**
 * Synthesize Task Configuration
 */
export const SynthesizeTaskConfigSchema = z.object({
  inputs: z
    .array(
      z.object({
        sourceId: z.string(),
        content: z.string(),
        weight: z.number().min(0).max(1).optional().default(1),
      }),
    )
    .min(1, "At least one input is required"),
  synthesisType: z.enum([
    "narrative",
    "hypothesis",
    "report",
    "timeline_narrative",
    "evidence_summary",
    "contradiction_resolution",
  ]),
  instructions: z.string().optional(),
  maxLength: z.number().int().min(100).max(10000).optional().default(2000),
  tone: z
    .enum(["formal", "neutral", "analytical"])
    .optional()
    .default("analytical"),
});
export type SynthesizeTaskConfig = z.infer<typeof SynthesizeTaskConfigSchema>;

/**
 * Union of all task configurations
 */
export const TaskConfigSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("search"), config: SearchTaskConfigSchema }),
  z.object({ type: z.literal("analyze"), config: AnalyzeTaskConfigSchema }),
  z.object({
    type: z.literal("synthesize"),
    config: SynthesizeTaskConfigSchema,
  }),
]);
export type TaskConfig = z.infer<typeof TaskConfigSchema>;

/**
 * Create Agent Task DTO
 * Used when submitting a new task to the orchestrator
 */
export const CreateAgentTaskDtoSchema = z.object({
  /** Unique identifier for the task */
  taskId: z.string().uuid().optional(),

  /** Type of agent to execute the task */
  agentType: AgentTypeSchema,

  /** Task priority level */
  priority: AgentPrioritySchema.optional().default("normal"),

  /** Associated case ID */
  caseId: z.string().uuid().optional(),

  /** User ID who initiated the task */
  userId: z.string().uuid(),

  /** Organization ID for multi-tenancy */
  organizationId: z.string().uuid(),

  /** Task-specific configuration */
  config: z.union([
    SearchTaskConfigSchema,
    AnalyzeTaskConfigSchema,
    SynthesizeTaskConfigSchema,
  ]),

  /** Optional metadata */
  metadata: z.record(z.string(), z.unknown()).optional().default({}),

  /** Timeout in milliseconds */
  timeout: z.number().int().min(5000).max(600000).optional().default(120000),

  /** Number of retry attempts on failure */
  maxRetries: z.number().int().min(0).max(5).optional().default(3),

  /** Dependent task IDs that must complete first */
  dependencies: z.array(z.string().uuid()).optional().default([]),

  /** Callback URL for task completion notification */
  callbackUrl: z.string().url().optional(),
});

export type CreateAgentTaskDto = z.infer<typeof CreateAgentTaskDtoSchema>;

/**
 * Agent Task Entity
 * Full task representation with state information
 */
export const AgentTaskSchema = CreateAgentTaskDtoSchema.extend({
  taskId: z.string().uuid(),
  state: AgentStateSchema,
  createdAt: z.string().datetime(),
  startedAt: z.string().datetime().optional(),
  completedAt: z.string().datetime().optional(),
  attempt: z.number().int().min(1),
  error: z.string().optional(),
  progressPercent: z.number().min(0).max(100).optional().default(0),
  progressMessage: z.string().optional(),
});

export type AgentTask = z.infer<typeof AgentTaskSchema>;

/**
 * Batch Task Submission DTO
 */
export const BatchCreateTasksDtoSchema = z.object({
  tasks: z.array(CreateAgentTaskDtoSchema).min(1).max(50),
  sequential: z.boolean().optional().default(false),
  stopOnFailure: z.boolean().optional().default(false),
});

export type BatchCreateTasksDto = z.infer<typeof BatchCreateTasksDtoSchema>;

/**
 * Task Query Parameters DTO
 */
export const TaskQueryParamsSchema = z.object({
  caseId: z.string().uuid().optional(),
  userId: z.string().uuid().optional(),
  organizationId: z.string().uuid().optional(),
  agentType: AgentTypeSchema.optional(),
  state: AgentStateSchema.optional(),
  priority: AgentPrioritySchema.optional(),
  limit: z.number().int().min(1).max(100).optional().default(20),
  offset: z.number().int().min(0).optional().default(0),
  sortBy: z
    .enum(["createdAt", "priority", "state"])
    .optional()
    .default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("desc"),
});

export type TaskQueryParams = z.infer<typeof TaskQueryParamsSchema>;

/**
 * Cancel Task DTO
 */
export const CancelTaskDtoSchema = z.object({
  taskId: z.string().uuid(),
  reason: z.string().optional(),
});

export type CancelTaskDto = z.infer<typeof CancelTaskDtoSchema>;

/**
 * Validates CreateAgentTaskDto
 */
export function validateCreateAgentTaskDto(data: unknown): CreateAgentTaskDto {
  return CreateAgentTaskDtoSchema.parse(data);
}

/**
 * Safely validates CreateAgentTaskDto
 */
export function safeValidateCreateAgentTaskDto(
  data: unknown,
): z.SafeParseReturnType<unknown, CreateAgentTaskDto> {
  return CreateAgentTaskDtoSchema.safeParse(data);
}

/**
 * Validates BatchCreateTasksDto
 */
export function validateBatchCreateTasksDto(
  data: unknown,
): BatchCreateTasksDto {
  return BatchCreateTasksDtoSchema.parse(data);
}

/**
 * Validates TaskQueryParams
 */
export function validateTaskQueryParams(data: unknown): TaskQueryParams {
  return TaskQueryParamsSchema.parse(data);
}

/**
 * Validates CancelTaskDto
 */
export function validateCancelTaskDto(data: unknown): CancelTaskDto {
  return CancelTaskDtoSchema.parse(data);
}
