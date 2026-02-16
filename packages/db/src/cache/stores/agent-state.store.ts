/**
 * Agent State Store
 * Tracks running agent tasks and orchestration state
 */

import { z } from "zod";
import { CacheManager, CacheConfig } from "../connection.js";
import { agentKey } from "../utils/cache-keys.js";
import {
  DEFAULT_TTL,
  calculateExpiry,
  isExpired,
} from "../utils/cache-helpers.js";

/**
 * Agent task status types
 */
export const AgentTaskStatus = {
  PENDING: "pending",
  RUNNING: "running",
  COMPLETED: "completed",
  FAILED: "failed",
  CANCELLED: "cancelled",
  PAUSED: "paused",
} as const;

export type AgentTaskStatusType =
  (typeof AgentTaskStatus)[keyof typeof AgentTaskStatus];

/**
 * Agent types in the system
 */
export const AgentType = {
  PROSECUTOR: "prosecutor",
  DEFENDER: "defender",
  JUDGE: "judge",
  INVESTIGATOR: "investigator",
  ANALYST: "analyst",
  SYNTHESIZER: "synthesizer",
  ORCHESTRATOR: "orchestrator",
} as const;

export type AgentTypeValue = (typeof AgentType)[keyof typeof AgentType];

/**
 * Agent progress information
 */
export const AgentProgressSchema = z.object({
  currentStep: z.number().int().min(0),
  totalSteps: z.number().int().min(0),
  percentage: z.number().min(0).max(100),
  currentAction: z.string().optional(),
  stepsCompleted: z.array(z.string()).optional(),
  estimatedRemainingMs: z.number().optional(),
});

export type AgentProgress = z.infer<typeof AgentProgressSchema>;

/**
 * Agent result data
 */
export const AgentResultSchema = z.object({
  success: z.boolean(),
  output: z.unknown().optional(),
  artifacts: z
    .array(
      z.object({
        type: z.string(),
        id: z.string(),
        name: z.string().optional(),
      }),
    )
    .optional(),
  metrics: z
    .object({
      tokensUsed: z.number().optional(),
      processingTimeMs: z.number().optional(),
      apiCalls: z.number().optional(),
    })
    .optional(),
});

export type AgentResult = z.infer<typeof AgentResultSchema>;

/**
 * Agent error information
 */
export const AgentErrorSchema = z.object({
  code: z.string(),
  message: z.string(),
  stack: z.string().optional(),
  recoverable: z.boolean().default(false),
  retryCount: z.number().int().min(0).default(0),
  lastRetryAt: z.number().optional(),
});

export type AgentError = z.infer<typeof AgentErrorSchema>;

/**
 * Agent state schema for runtime validation
 */
export const AgentStateSchema = z.object({
  taskId: z.string().min(1),
  agentType: z.enum([
    AgentType.PROSECUTOR,
    AgentType.DEFENDER,
    AgentType.JUDGE,
    AgentType.INVESTIGATOR,
    AgentType.ANALYST,
    AgentType.SYNTHESIZER,
    AgentType.ORCHESTRATOR,
  ]),
  status: z.enum([
    AgentTaskStatus.PENDING,
    AgentTaskStatus.RUNNING,
    AgentTaskStatus.COMPLETED,
    AgentTaskStatus.FAILED,
    AgentTaskStatus.CANCELLED,
    AgentTaskStatus.PAUSED,
  ]),
  progress: AgentProgressSchema.optional(),
  result: AgentResultSchema.optional(),
  error: AgentErrorSchema.optional(),
  caseId: z.string().optional(),
  parentTaskId: z.string().optional(),
  childTaskIds: z.array(z.string()).optional(),
  input: z.unknown().optional(),
  metadata: z.record(z.unknown()).optional(),
  startedAt: z.number(),
  updatedAt: z.number(),
  completedAt: z.number().optional(),
  timeout: z.number().optional(),
});

export type AgentState = z.infer<typeof AgentStateSchema>;

/**
 * Agent state creation input
 */
export interface AgentStateInput {
  agentType: AgentTypeValue;
  caseId?: string;
  parentTaskId?: string;
  input?: unknown;
  metadata?: Record<string, unknown>;
  timeout?: number;
}

/**
 * Agent state store configuration
 */
export interface AgentStateStoreConfig extends Partial<CacheConfig> {
  stateTtl?: number;
  defaultTimeout?: number;
  maxRetries?: number;
}

/**
 * Default agent state configuration
 */
const DEFAULT_AGENT_CONFIG: Required<
  Pick<AgentStateStoreConfig, "stateTtl" | "defaultTimeout" | "maxRetries">
> = {
  stateTtl: DEFAULT_TTL.AGENT_STATE,
  defaultTimeout: 300000, // 5 minutes
  maxRetries: 3,
};

/**
 * AgentStateStore class
 * Manages agent task state and orchestration
 */
export class AgentStateStore extends CacheManager<string, AgentState> {
  private stateTtl: number;
  private defaultTimeout: number;
  private maxRetries: number;
  private agentTypeIndex: Map<AgentTypeValue, Set<string>> = new Map();
  private caseIndex: Map<string, Set<string>> = new Map();
  private statusIndex: Map<AgentTaskStatusType, Set<string>> = new Map();

  constructor(config?: AgentStateStoreConfig) {
    const { stateTtl, defaultTimeout, maxRetries, ...cacheConfig } =
      config || {};

    super({
      ...cacheConfig,
      defaultTtl: stateTtl ?? DEFAULT_AGENT_CONFIG.stateTtl,
    });

    this.stateTtl = stateTtl ?? DEFAULT_AGENT_CONFIG.stateTtl;
    this.defaultTimeout = defaultTimeout ?? DEFAULT_AGENT_CONFIG.defaultTimeout;
    this.maxRetries = maxRetries ?? DEFAULT_AGENT_CONFIG.maxRetries;

    // Initialize status index
    for (const status of Object.values(AgentTaskStatus)) {
      this.statusIndex.set(status, new Set());
    }
  }

  /**
   * Create a new agent task state
   * @param taskId - Unique task identifier
   * @param input - Task input configuration
   * @returns Created agent state
   */
  setAgentState(taskId: string, input: AgentStateInput): AgentState {
    if (!taskId || typeof taskId !== "string") {
      throw new Error("Invalid taskId: must be a non-empty string");
    }

    const now = Date.now();
    const agentState: AgentState = {
      taskId,
      agentType: input.agentType,
      status: AgentTaskStatus.PENDING,
      caseId: input.caseId,
      parentTaskId: input.parentTaskId,
      childTaskIds: [],
      input: input.input,
      metadata: input.metadata,
      startedAt: now,
      updatedAt: now,
      timeout: input.timeout ?? this.defaultTimeout,
    };

    // Validate state
    const validated = AgentStateSchema.parse(agentState);

    const key = agentKey(taskId);
    this.set(key, validated, this.stateTtl);

    // Update indexes
    this.updateIndexes(validated);

    // If there's a parent task, update its child list
    if (input.parentTaskId) {
      this.addChildTask(input.parentTaskId, taskId);
    }

    return validated;
  }

  /**
   * Get agent state by task ID
   * @param taskId - Task identifier
   * @returns Agent state if found
   */
  getAgentState(taskId: string): AgentState | undefined {
    if (!taskId || typeof taskId !== "string") {
      return undefined;
    }
    const key = agentKey(taskId);
    return this.get(key);
  }

  /**
   * Update agent state
   * @param taskId - Task identifier
   * @param updates - Partial state updates
   * @returns Updated state or undefined
   */
  updateAgentState(
    taskId: string,
    updates: Partial<
      Pick<AgentState, "status" | "progress" | "result" | "error" | "metadata">
    >,
  ): AgentState | undefined {
    const key = agentKey(taskId);
    const state = this.peek(key);

    if (!state) {
      return undefined;
    }

    const oldStatus = state.status;
    const now = Date.now();

    const updatedState: AgentState = {
      ...state,
      ...updates,
      updatedAt: now,
    };

    // Set completedAt if status changed to terminal
    if (
      updates.status &&
      (
        [
          AgentTaskStatus.COMPLETED,
          AgentTaskStatus.FAILED,
          AgentTaskStatus.CANCELLED,
        ] as string[]
      ).includes(updates.status as string)
    ) {
      updatedState.completedAt = now;
    }

    // Validate updated state
    const validated = AgentStateSchema.parse(updatedState);

    const remainingTtl = this.getRemainingTtl(key);
    this.set(key, validated, remainingTtl > 0 ? remainingTtl : this.stateTtl);

    // Update status index if status changed
    if (updates.status && updates.status !== oldStatus) {
      this.statusIndex.get(oldStatus)?.delete(taskId);
      this.statusIndex.get(updates.status)?.add(taskId);
    }

    return validated;
  }

  /**
   * Start an agent task
   * @param taskId - Task identifier
   * @returns Updated state or undefined
   */
  startTask(taskId: string): AgentState | undefined {
    return this.updateAgentState(taskId, {
      status: AgentTaskStatus.RUNNING,
      progress: {
        currentStep: 0,
        totalSteps: 0,
        percentage: 0,
      },
    });
  }

  /**
   * Complete an agent task
   * @param taskId - Task identifier
   * @param result - Task result
   * @returns Updated state or undefined
   */
  completeTask(taskId: string, result: AgentResult): AgentState | undefined {
    return this.updateAgentState(taskId, {
      status: AgentTaskStatus.COMPLETED,
      result,
      progress: {
        currentStep: 1,
        totalSteps: 1,
        percentage: 100,
        currentAction: "Completed",
      },
    });
  }

  /**
   * Fail an agent task
   * @param taskId - Task identifier
   * @param error - Error information
   * @returns Updated state or undefined
   */
  failTask(taskId: string, error: AgentError): AgentState | undefined {
    return this.updateAgentState(taskId, {
      status: AgentTaskStatus.FAILED,
      error,
    });
  }

  /**
   * Cancel an agent task
   * @param taskId - Task identifier
   * @returns Updated state or undefined
   */
  cancelTask(taskId: string): AgentState | undefined {
    return this.updateAgentState(taskId, {
      status: AgentTaskStatus.CANCELLED,
    });
  }

  /**
   * Pause an agent task
   * @param taskId - Task identifier
   * @returns Updated state or undefined
   */
  pauseTask(taskId: string): AgentState | undefined {
    return this.updateAgentState(taskId, {
      status: AgentTaskStatus.PAUSED,
    });
  }

  /**
   * Resume a paused task
   * @param taskId - Task identifier
   * @returns Updated state or undefined
   */
  resumeTask(taskId: string): AgentState | undefined {
    const state = this.getAgentState(taskId);
    if (state?.status !== AgentTaskStatus.PAUSED) {
      return undefined;
    }
    return this.updateAgentState(taskId, {
      status: AgentTaskStatus.RUNNING,
    });
  }

  /**
   * Update task progress
   * @param taskId - Task identifier
   * @param progress - Progress update
   * @returns Updated state or undefined
   */
  updateProgress(
    taskId: string,
    progress: Partial<AgentProgress>,
  ): AgentState | undefined {
    const state = this.getAgentState(taskId);
    if (!state) {
      return undefined;
    }

    const currentProgress = state.progress ?? {
      currentStep: 0,
      totalSteps: 0,
      percentage: 0,
    };

    return this.updateAgentState(taskId, {
      progress: {
        ...currentProgress,
        ...progress,
      },
    });
  }

  /**
   * Add a child task to a parent task
   * @param parentTaskId - Parent task identifier
   * @param childTaskId - Child task identifier
   */
  private addChildTask(parentTaskId: string, childTaskId: string): void {
    const key = agentKey(parentTaskId);
    const state = this.peek(key);

    if (state) {
      const updatedState: AgentState = {
        ...state,
        childTaskIds: [...(state.childTaskIds || []), childTaskId],
        updatedAt: Date.now(),
      };
      this.set(key, updatedState, this.getRemainingTtl(key));
    }
  }

  /**
   * Update all indexes for a state
   * @param state - Agent state to index
   */
  private updateIndexes(state: AgentState): void {
    // Agent type index
    if (!this.agentTypeIndex.has(state.agentType)) {
      this.agentTypeIndex.set(state.agentType, new Set());
    }
    this.agentTypeIndex.get(state.agentType)!.add(state.taskId);

    // Case index
    if (state.caseId) {
      if (!this.caseIndex.has(state.caseId)) {
        this.caseIndex.set(state.caseId, new Set());
      }
      this.caseIndex.get(state.caseId)!.add(state.taskId);
    }

    // Status index
    this.statusIndex.get(state.status)?.add(state.taskId);
  }

  /**
   * Remove state from all indexes
   * @param state - Agent state to remove from indexes
   */
  private removeFromIndexes(state: AgentState): void {
    this.agentTypeIndex.get(state.agentType)?.delete(state.taskId);
    if (state.caseId) {
      this.caseIndex.get(state.caseId)?.delete(state.taskId);
    }
    this.statusIndex.get(state.status)?.delete(state.taskId);
  }

  /**
   * List all active tasks
   * @returns Array of active agent states
   */
  listActiveTasks(): AgentState[] {
    const activeTasks: AgentState[] = [];
    const activeStatuses = [
      AgentTaskStatus.PENDING,
      AgentTaskStatus.RUNNING,
      AgentTaskStatus.PAUSED,
    ];

    for (const status of activeStatuses) {
      const taskIds = this.statusIndex.get(status);
      if (taskIds) {
        for (const taskId of taskIds) {
          const state = this.getAgentState(taskId);
          if (state) {
            activeTasks.push(state);
          }
        }
      }
    }

    return activeTasks;
  }

  /**
   * List tasks by status
   * @param status - Status to filter by
   * @returns Array of matching agent states
   */
  listTasksByStatus(status: AgentTaskStatusType): AgentState[] {
    const tasks: AgentState[] = [];
    const taskIds = this.statusIndex.get(status);

    if (taskIds) {
      for (const taskId of taskIds) {
        const state = this.getAgentState(taskId);
        if (state) {
          tasks.push(state);
        }
      }
    }

    return tasks;
  }

  /**
   * List tasks by agent type
   * @param agentType - Agent type to filter by
   * @returns Array of matching agent states
   */
  listTasksByAgentType(agentType: AgentTypeValue): AgentState[] {
    const tasks: AgentState[] = [];
    const taskIds = this.agentTypeIndex.get(agentType);

    if (taskIds) {
      for (const taskId of taskIds) {
        const state = this.getAgentState(taskId);
        if (state) {
          tasks.push(state);
        }
      }
    }

    return tasks;
  }

  /**
   * List tasks by case ID
   * @param caseId - Case identifier
   * @returns Array of matching agent states
   */
  listTasksByCase(caseId: string): AgentState[] {
    const tasks: AgentState[] = [];
    const taskIds = this.caseIndex.get(caseId);

    if (taskIds) {
      for (const taskId of taskIds) {
        const state = this.getAgentState(taskId);
        if (state) {
          tasks.push(state);
        }
      }
    }

    return tasks;
  }

  /**
   * Delete agent state
   * @param taskId - Task identifier
   * @returns True if deleted
   */
  deleteAgentState(taskId: string): boolean {
    const key = agentKey(taskId);
    const state = this.peek(key);

    if (state) {
      this.removeFromIndexes(state);
    }

    return this.delete(key);
  }

  /**
   * Check for timed out tasks and mark them as failed
   * @returns Number of tasks marked as timed out
   */
  checkTimeouts(): number {
    let count = 0;
    const now = Date.now();
    const runningTasks = this.listTasksByStatus(AgentTaskStatus.RUNNING);

    for (const state of runningTasks) {
      if (state.timeout && now - state.startedAt > state.timeout) {
        this.failTask(state.taskId, {
          code: "TIMEOUT",
          message: `Task exceeded timeout of ${state.timeout}ms`,
          recoverable: true,
          retryCount: 0,
        });
        count++;
      }
    }

    return count;
  }

  /**
   * Get agent state statistics
   * @returns Agent state statistics
   */
  getAgentStats(): {
    totalTasks: number;
    statusBreakdown: Record<AgentTaskStatusType, number>;
    agentTypeBreakdown: Record<string, number>;
    avgProcessingTime: number;
  } {
    const statusBreakdown: Record<AgentTaskStatusType, number> = {
      [AgentTaskStatus.PENDING]: 0,
      [AgentTaskStatus.RUNNING]: 0,
      [AgentTaskStatus.COMPLETED]: 0,
      [AgentTaskStatus.FAILED]: 0,
      [AgentTaskStatus.CANCELLED]: 0,
      [AgentTaskStatus.PAUSED]: 0,
    };
    const agentTypeBreakdown: Record<string, number> = {};
    let totalProcessingTime = 0;
    let completedCount = 0;

    for (const state of this.values()) {
      statusBreakdown[state.status]++;
      agentTypeBreakdown[state.agentType] =
        (agentTypeBreakdown[state.agentType] ?? 0) + 1;

      if (state.completedAt) {
        totalProcessingTime += state.completedAt - state.startedAt;
        completedCount++;
      }
    }

    return {
      totalTasks: this.size,
      statusBreakdown,
      agentTypeBreakdown,
      avgProcessingTime:
        completedCount > 0 ? totalProcessingTime / completedCount : 0,
    };
  }

  /**
   * Clear all indexes and cache
   */
  override clear(): void {
    super.clear();
    this.agentTypeIndex.clear();
    this.caseIndex.clear();
    for (const set of this.statusIndex.values()) {
      set.clear();
    }
  }
}

/**
 * Singleton agent state store instance
 */
let agentStateStoreInstance: AgentStateStore | null = null;

/**
 * Get the global agent state store instance
 * @param config - Optional configuration for first initialization
 * @returns AgentStateStore instance
 */
export function getAgentStateStore(
  config?: AgentStateStoreConfig,
): AgentStateStore {
  if (!agentStateStoreInstance) {
    agentStateStoreInstance = new AgentStateStore(config);
  }
  return agentStateStoreInstance;
}

/**
 * Reset the global agent state store (useful for testing)
 */
export function resetAgentStateStore(): void {
  if (agentStateStoreInstance) {
    agentStateStoreInstance.clear();
    agentStateStoreInstance = null;
  }
}

export default getAgentStateStore;
