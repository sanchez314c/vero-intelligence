import { z } from "zod";

/**
 * AI Agent type classification
 */
export const AgentType = {
  SEARCH: "SEARCH",
  ANALYZE: "ANALYZE",
  SYNTHESIZE: "SYNTHESIZE",
  CHALLENGE: "CHALLENGE",
} as const;

export type AgentType = (typeof AgentType)[keyof typeof AgentType];

export const AgentTypeSchema = z.enum([
  "SEARCH",
  "ANALYZE",
  "SYNTHESIZE",
  "CHALLENGE",
]);

/**
 * Adversarial analysis modes for hypothesis testing
 */
export const AgentMode = {
  STEELMAN: "STEELMAN",
  DEVIL_ADVOCATE: "DEVIL_ADVOCATE",
  SOCRATIC: "SOCRATIC",
  ASSESSMENT: "ASSESSMENT",
} as const;

export type AgentMode = (typeof AgentMode)[keyof typeof AgentMode];

export const AgentModeSchema = z.enum([
  "STEELMAN",
  "DEVIL_ADVOCATE",
  "SOCRATIC",
  "ASSESSMENT",
]);

/**
 * Agent task execution status
 */
export const AgentStatus = {
  PENDING: "PENDING",
  QUEUED: "QUEUED",
  RUNNING: "RUNNING",
  COMPLETED: "COMPLETED",
  FAILED: "FAILED",
  CANCELLED: "CANCELLED",
  TIMEOUT: "TIMEOUT",
} as const;

export type AgentStatus = (typeof AgentStatus)[keyof typeof AgentStatus];

export const AgentStatusSchema = z.enum([
  "PENDING",
  "QUEUED",
  "RUNNING",
  "COMPLETED",
  "FAILED",
  "CANCELLED",
  "TIMEOUT",
]);

/**
 * Agent task priority for queue management
 */
export const AgentPriority = {
  LOW: "LOW",
  NORMAL: "NORMAL",
  HIGH: "HIGH",
  URGENT: "URGENT",
} as const;

export type AgentPriority = (typeof AgentPriority)[keyof typeof AgentPriority];

export const AgentPrioritySchema = z.enum(["LOW", "NORMAL", "HIGH", "URGENT"]);

/**
 * Citation reference for agent outputs
 */
export const CitationSchema = z.object({
  id: z.string().uuid(),
  evidenceId: z.string().uuid().optional(),
  sourceType: z.enum(["EVIDENCE", "EXTERNAL", "INFERENCE"]),
  title: z.string().max(500),
  excerpt: z.string().max(2000).optional(),
  url: z.string().url().optional(),
  pageNumber: z.number().int().positive().optional(),
  timestamp: z.string().optional(),
  confidence: z.number().min(0).max(1),
  relevance: z.number().min(0).max(1),
});

export type Citation = z.infer<typeof CitationSchema>;

/**
 * Reasoning step in agent analysis
 */
export const ReasoningStepSchema = z.object({
  id: z.string().uuid(),
  stepNumber: z.number().int().positive(),
  type: z.enum([
    "OBSERVATION",
    "INFERENCE",
    "CONCLUSION",
    "QUESTION",
    "ASSUMPTION",
  ]),
  content: z.string().max(5000),
  confidence: z.number().min(0).max(1),
  supportingCitations: z.array(z.string().uuid()).default([]),
  dependsOn: z.array(z.string().uuid()).default([]),
});

export type ReasoningStep = z.infer<typeof ReasoningStepSchema>;

/**
 * Agent task input specification
 */
export const AgentInputSchema = z.object({
  query: z.string().max(10000).optional(),
  hypothesisId: z.string().uuid().optional(),
  evidenceIds: z.array(z.string().uuid()).default([]),
  caseId: z.string().uuid(),
  context: z.string().max(50000).optional(),
  constraints: z
    .object({
      maxTokens: z.number().int().positive().max(100000).optional(),
      temperature: z.number().min(0).max(2).optional(),
      focusAreas: z.array(z.string()).default([]),
      excludeTopics: z.array(z.string()).default([]),
      requiredSources: z.array(z.string().uuid()).default([]),
      timeRange: z
        .object({
          start: z.coerce.date(),
          end: z.coerce.date(),
        })
        .optional(),
    })
    .default({}),
  systemPromptOverride: z.string().max(10000).optional(),
});

export type AgentInput = z.infer<typeof AgentInputSchema>;

/**
 * Agent task progress tracking
 */
export const AgentProgressSchema = z.object({
  percentage: z.number().min(0).max(100),
  currentStep: z.string().optional(),
  totalSteps: z.number().int().nonnegative().optional(),
  completedSteps: z.number().int().nonnegative().optional(),
  startedAt: z.coerce.date(),
  estimatedCompletionAt: z.coerce.date().optional(),
  tokensUsed: z.number().int().nonnegative().default(0),
  lastUpdateAt: z.coerce.date(),
});

export type AgentProgress = z.infer<typeof AgentProgressSchema>;

/**
 * Agent result output
 */
export const AgentResultSchema = z.object({
  taskId: z.string().uuid(),
  output: z.string(),
  summary: z.string().max(2000).optional(),
  confidence: z.number().min(0).max(1),
  reasoning: z.array(ReasoningStepSchema).default([]),
  citations: z.array(CitationSchema).default([]),
  suggestedFollowUps: z.array(z.string()).default([]),
  suggestedHypotheses: z
    .array(
      z.object({
        statement: z.string(),
        confidence: z.number().min(0).max(1),
        reasoning: z.string(),
      }),
    )
    .default([]),
  contradictions: z
    .array(
      z.object({
        description: z.string(),
        sourceA: z.string().uuid(),
        sourceB: z.string().uuid(),
        severity: z.enum(["LOW", "MEDIUM", "HIGH"]),
      }),
    )
    .default([]),
  gaps: z.array(z.string()).default([]),
  metadata: z
    .object({
      model: z.string(),
      tokensUsed: z.number().int().nonnegative(),
      processingTimeMs: z.number().int().nonnegative(),
      promptVersion: z.string().optional(),
    })
    .optional(),
});

export type AgentResult = z.infer<typeof AgentResultSchema>;

/**
 * Core Agent Task entity
 */
export const AgentTaskSchema = z.object({
  id: z.string().uuid(),
  type: AgentTypeSchema,
  mode: AgentModeSchema.optional(),
  status: AgentStatusSchema,
  priority: AgentPrioritySchema.default("NORMAL"),
  input: AgentInputSchema,
  progress: AgentProgressSchema.optional(),
  result: AgentResultSchema.optional(),
  error: z
    .object({
      code: z.string(),
      message: z.string(),
      details: z.record(z.string(), z.unknown()).optional(),
      retryable: z.boolean().default(false),
    })
    .optional(),
  retryCount: z.number().int().nonnegative().default(0),
  maxRetries: z.number().int().nonnegative().default(3),
  timeoutMs: z.number().int().positive().default(300000),
  caseId: z.string().uuid(),
  organizationId: z.string().uuid(),
  requestedBy: z.string().uuid(),
  assignedWorker: z.string().optional(),
  scheduledAt: z.coerce.date().optional(),
  startedAt: z.coerce.date().optional(),
  completedAt: z.coerce.date().optional(),
  cancelledAt: z.coerce.date().optional(),
  cancelledBy: z.string().uuid().optional(),
  cancellationReason: z.string().optional(),
  parentTaskId: z.string().uuid().optional(),
  childTaskIds: z.array(z.string().uuid()).default([]),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export type AgentTask = z.infer<typeof AgentTaskSchema>;

/**
 * Schema for creating a new agent task
 */
export const AgentTaskCreateSchema = z.object({
  type: AgentTypeSchema,
  mode: AgentModeSchema.optional(),
  priority: AgentPrioritySchema.default("NORMAL"),
  input: AgentInputSchema,
  caseId: z.string().uuid(),
  organizationId: z.string().uuid(),
  requestedBy: z.string().uuid(),
  timeoutMs: z.number().int().positive().default(300000),
  maxRetries: z.number().int().nonnegative().default(3),
  scheduledAt: z.coerce.date().optional(),
  parentTaskId: z.string().uuid().optional(),
});

export type AgentTaskCreate = z.infer<typeof AgentTaskCreateSchema>;

/**
 * Schema for updating an agent task
 */
export const AgentTaskUpdateSchema = z.object({
  status: AgentStatusSchema.optional(),
  priority: AgentPrioritySchema.optional(),
  progress: AgentProgressSchema.optional(),
  result: AgentResultSchema.optional(),
  error: AgentTaskSchema.shape.error.optional(),
  assignedWorker: z.string().optional(),
  retryCount: z.number().int().nonnegative().optional(),
});

export type AgentTaskUpdate = z.infer<typeof AgentTaskUpdateSchema>;

/**
 * Orchestration task for managing multiple agent tasks
 */
export const AgentOrchestrationSchema = z.object({
  id: z.string().uuid(),
  masterTaskId: z.string().uuid(),
  workerTasks: z.array(
    z.object({
      taskId: z.string().uuid(),
      type: AgentTypeSchema,
      status: AgentStatusSchema,
      weight: z.number().min(0).max(1).default(1),
    }),
  ),
  strategy: z.enum(["PARALLEL", "SEQUENTIAL", "ADAPTIVE"]),
  aggregationMethod: z.enum([
    "CONSENSUS",
    "WEIGHTED",
    "BEST_CONFIDENCE",
    "MERGE",
  ]),
  aggregatedResult: AgentResultSchema.optional(),
  progress: z.object({
    totalTasks: z.number().int().positive(),
    completedTasks: z.number().int().nonnegative(),
    failedTasks: z.number().int().nonnegative(),
    percentage: z.number().min(0).max(100),
  }),
  caseId: z.string().uuid(),
  organizationId: z.string().uuid(),
  requestedBy: z.string().uuid(),
  status: AgentStatusSchema,
  startedAt: z.coerce.date().optional(),
  completedAt: z.coerce.date().optional(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export type AgentOrchestration = z.infer<typeof AgentOrchestrationSchema>;

/**
 * Schema for creating an orchestration
 */
export const AgentOrchestrationCreateSchema = z.object({
  tasks: z.array(
    z.object({
      type: AgentTypeSchema,
      mode: AgentModeSchema.optional(),
      input: AgentInputSchema,
      weight: z.number().min(0).max(1).default(1),
    }),
  ),
  strategy: z.enum(["PARALLEL", "SEQUENTIAL", "ADAPTIVE"]).default("PARALLEL"),
  aggregationMethod: z
    .enum(["CONSENSUS", "WEIGHTED", "BEST_CONFIDENCE", "MERGE"])
    .default("WEIGHTED"),
  caseId: z.string().uuid(),
  organizationId: z.string().uuid(),
  requestedBy: z.string().uuid(),
});

export type AgentOrchestrationCreate = z.infer<
  typeof AgentOrchestrationCreateSchema
>;

/**
 * Agent capability declaration
 */
export const AgentCapabilitySchema = z.object({
  type: AgentTypeSchema,
  modes: z.array(AgentModeSchema),
  description: z.string(),
  inputRequirements: z.array(z.string()),
  outputFormat: z.string(),
  averageProcessingTimeMs: z.number().int().positive(),
  costPerToken: z.number().nonnegative(),
  maxInputTokens: z.number().int().positive(),
  maxOutputTokens: z.number().int().positive(),
});

export type AgentCapability = z.infer<typeof AgentCapabilitySchema>;

/**
 * Agent queue statistics
 */
export const AgentQueueStatsSchema = z.object({
  pending: z.number().int().nonnegative(),
  queued: z.number().int().nonnegative(),
  running: z.number().int().nonnegative(),
  completed: z.number().int().nonnegative(),
  failed: z.number().int().nonnegative(),
  averageWaitTimeMs: z.number().nonnegative(),
  averageProcessingTimeMs: z.number().nonnegative(),
  activeWorkers: z.number().int().nonnegative(),
  timestamp: z.coerce.date(),
});

export type AgentQueueStats = z.infer<typeof AgentQueueStatsSchema>;
