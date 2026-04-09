import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
  Inject,
  forwardRef,
} from "@nestjs/common";
import { EventEmitter } from "events";
import type {
  AgentTask,
  CreateAgentTaskDto,
  AgentType,
  BatchCreateTasksDto,
} from "../dto/agent-task.dto";
import type {
  AgentTaskResult,
  AgentResultData,
  ProgressUpdate,
  BatchResultsResponse,
  AggregatedResults,
} from "../dto/agent-result.dto";
import { TaskQueue, createTaskQueue } from "../orchestrator/task-queue";
import {
  ResultAggregator,
  createResultAggregator,
} from "../orchestrator/result-aggregator";
import { AgentStateService } from "./agent-state.service";
import {
  SearchWorker,
  createSearchWorker,
  getDefaultSearchWorkerConfig,
} from "../workers/search.worker";
import {
  AnalyzeWorker,
  createAnalyzeWorker,
  getDefaultAnalyzeWorkerConfig,
} from "../workers/analyze.worker";
import {
  SynthesizeWorker,
  createSynthesizeWorker,
  getDefaultSynthesizeWorkerConfig,
} from "../workers/synthesize.worker";

/**
 * Orchestrator Configuration
 */
export interface OrchestratorConfig {
  maxConcurrentTasks: number;
  maxQueueSize: number;
  taskTimeout: number;
  retryDelay: number;
  processingIntervalMs: number;
  cleanupIntervalMs: number;
}

/**
 * Default orchestrator configuration
 */
const DEFAULT_CONFIG: OrchestratorConfig = {
  maxConcurrentTasks: 10,
  maxQueueSize: 1000,
  taskTimeout: 120000,
  retryDelay: 1000,
  processingIntervalMs: 100,
  cleanupIntervalMs: 60000,
};

/**
 * Orchestrator Events
 */
export interface OrchestratorEvents {
  taskQueued: (task: AgentTask) => void;
  taskStarted: (taskId: string) => void;
  taskCompleted: (result: AgentTaskResult) => void;
  taskFailed: (taskId: string, error: string) => void;
  taskProgress: (update: ProgressUpdate) => void;
  batchCompleted: (batchId: string, results: BatchResultsResponse) => void;
}

/**
 * Task execution context
 */
interface ExecutionContext {
  taskId: string;
  worker: SearchWorker | AnalyzeWorker | SynthesizeWorker;
  timeoutHandle: NodeJS.Timeout;
  startTime: number;
}

/**
 * Orchestrator Service
 * Master controller for managing agent workers and task execution
 */
@Injectable()
export class OrchestratorService
  extends EventEmitter
  implements OnModuleInit, OnModuleDestroy
{
  private readonly config: OrchestratorConfig;
  private readonly taskQueue: TaskQueue;
  private readonly resultAggregator: ResultAggregator;
  private readonly activeExecutions: Map<string, ExecutionContext> = new Map();
  private readonly taskResults: Map<string, AgentTaskResult> = new Map();
  private readonly batchTasks: Map<
    string,
    { taskIds: string[]; config: BatchCreateTasksDto }
  > = new Map();
  private processingInterval: NodeJS.Timeout | null = null;
  private isProcessing = false;

  constructor(
    @Inject(forwardRef(() => AgentStateService))
    private readonly stateService: AgentStateService,
  ) {
    super();
    // Read config from environment variables
    const envConfig: Partial<OrchestratorConfig> = {
      maxConcurrentTasks: parseInt(
        process.env["AGENTS_MAX_CONCURRENT"] || "10",
        10,
      ),
      maxQueueSize: parseInt(
        process.env["AGENTS_MAX_QUEUE_SIZE"] || "1000",
        10,
      ),
      taskTimeout: parseInt(process.env["ZAI_AGENT_TIMEOUT"] || "120000", 10),
      retryDelay: parseInt(process.env["AGENTS_RETRY_DELAY"] || "1000", 10),
      processingIntervalMs: parseInt(
        process.env["AGENTS_PROCESSING_INTERVAL"] || "100",
        10,
      ),
      cleanupIntervalMs: parseInt(
        process.env["AGENTS_CLEANUP_INTERVAL"] || "60000",
        10,
      ),
    };
    this.config = { ...DEFAULT_CONFIG, ...envConfig };
    this.taskQueue = createTaskQueue({
      maxSize: this.config.maxQueueSize,
      maxConcurrent: this.config.maxConcurrentTasks,
      defaultTimeout: this.config.taskTimeout,
    });
    this.resultAggregator = createResultAggregator();
    // Listeners will be set up in onModuleInit to ensure DI is complete
  }

  /**
   * Initialize the orchestrator on module startup
   */
  onModuleInit(): void {
    // Set up event listeners after DI is complete
    this.setupQueueListeners();

    // Only set up state listeners if stateService is available
    if (this.stateService && typeof this.stateService.on === "function") {
      this.setupStateListeners();
    } else {
      console.warn(
        "[OrchestratorService] AgentStateService not available, state listeners disabled",
      );
    }

    this.startProcessing();
  }

  /**
   * Clean up resources on module shutdown
   */
  onModuleDestroy(): void {
    this.stopProcessing();
    this.cancelAllTasks();
    this.taskQueue.dispose();
  }

  /**
   * Set up queue event listeners
   */
  private setupQueueListeners(): void {
    this.taskQueue.on("taskQueued", (task: AgentTask) => {
      this.emit("taskQueued", task);
    });

    this.taskQueue.on("taskCancelled", (taskId: string, reason?: string) => {
      this.emit("taskFailed", taskId, reason || "Task cancelled");
    });
  }

  /**
   * Set up state service event listeners
   */
  private setupStateListeners(): void {
    this.stateService.on("progressUpdated", (update: ProgressUpdate) => {
      this.emit("taskProgress", update);
    });

    this.stateService.on("taskCompleted", (taskId: string) => {
      const result = this.taskResults.get(taskId);
      if (result) {
        this.emit("taskCompleted", result);
        this.checkBatchCompletion(taskId);
      }
    });

    this.stateService.on("taskFailed", (taskId: string, error: string) => {
      this.emit("taskFailed", taskId, error);
      this.checkBatchCompletion(taskId);
    });
  }

  /**
   * Start the task processing loop
   */
  private startProcessing(): void {
    if (this.processingInterval) {
      return;
    }

    this.processingInterval = setInterval(() => {
      this.processNextTask();
    }, this.config.processingIntervalMs);
  }

  /**
   * Stop the task processing loop
   */
  private stopProcessing(): void {
    if (this.processingInterval) {
      clearInterval(this.processingInterval);
      this.processingInterval = null;
    }
  }

  /**
   * Process the next task from the queue
   */
  private async processNextTask(): Promise<void> {
    if (this.isProcessing) {
      return;
    }

    if (this.activeExecutions.size >= this.config.maxConcurrentTasks) {
      return;
    }

    const task = this.taskQueue.dequeue();
    if (!task) {
      return;
    }

    this.isProcessing = true;

    try {
      await this.executeTask(task);
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      this.handleTaskError(task.taskId, err);
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Submit a new task for execution
   */
  public async submitTask(taskDto: CreateAgentTaskDto): Promise<AgentTask> {
    // Initialize state
    const taskId = taskDto.taskId || crypto.randomUUID();
    this.stateService.initializeTask(taskId);
    this.stateService.queueTask(taskId);

    // Enqueue task
    const task = this.taskQueue.enqueue({
      ...taskDto,
      taskId,
    });

    return task;
  }

  /**
   * Submit a batch of tasks
   */
  public async submitBatch(batchDto: BatchCreateTasksDto): Promise<{
    batchId: string;
    tasks: AgentTask[];
  }> {
    const batchId = crypto.randomUUID();
    const tasks: AgentTask[] = [];

    // Set up dependencies if sequential
    let previousTaskId: string | undefined;

    for (const taskDto of batchDto.tasks) {
      const dependencies =
        batchDto.sequential && previousTaskId
          ? [...(taskDto.dependencies || []), previousTaskId]
          : taskDto.dependencies;

      const task = await this.submitTask({
        ...taskDto,
        dependencies,
      });

      tasks.push(task);
      previousTaskId = task.taskId;
    }

    // Track batch
    this.batchTasks.set(batchId, {
      taskIds: tasks.map((t) => t.taskId),
      config: batchDto,
    });

    return { batchId, tasks };
  }

  /**
   * Execute a task
   */
  private async executeTask(task: AgentTask): Promise<void> {
    const taskId = task.taskId;

    // Update state
    this.stateService.startTask(taskId);
    this.emit("taskStarted", taskId);

    // Create worker based on agent type
    const worker = this.createWorker(task.agentType);

    // Set up timeout
    const timeoutHandle = setTimeout(() => {
      this.handleTaskTimeout(taskId);
    }, task.timeout || this.config.taskTimeout);

    // Track execution
    const context: ExecutionContext = {
      taskId,
      worker,
      timeoutHandle,
      startTime: Date.now(),
    };
    this.activeExecutions.set(taskId, context);

    // Set up worker event handlers
    worker.on("progress", (update: ProgressUpdate) => {
      this.stateService.updateProgress(
        taskId,
        update.progressPercent,
        update.message,
      );
      this.taskQueue.updateProgress(
        taskId,
        update.progressPercent,
        update.message,
      );
    });

    worker.on("error", (error: Error) => {
      this.handleTaskError(taskId, error);
    });

    try {
      // Execute
      const result = await worker.execute(task);

      // Store result
      const taskResult = this.createTaskResult(task, result, context.startTime);
      this.taskResults.set(taskId, taskResult);

      // Update queue and state
      this.taskQueue.completeTask(taskId, true);
      this.stateService.completeTask(taskId);
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      this.handleTaskError(taskId, err);
    } finally {
      // Cleanup
      clearTimeout(timeoutHandle);
      this.activeExecutions.delete(taskId);
    }
  }

  /**
   * Create a worker based on agent type
   */
  private createWorker(
    agentType: AgentType,
  ): SearchWorker | AnalyzeWorker | SynthesizeWorker {
    switch (agentType) {
      case "search":
        return createSearchWorker(getDefaultSearchWorkerConfig());
      case "analyze":
        return createAnalyzeWorker(getDefaultAnalyzeWorkerConfig());
      case "synthesize":
        return createSynthesizeWorker(getDefaultSynthesizeWorkerConfig());
      default:
        throw new Error(`Unknown agent type: ${agentType}`);
    }
  }

  /**
   * Create a task result object
   */
  private createTaskResult(
    task: AgentTask,
    result: AgentResultData,
    startTime: number,
  ): AgentTaskResult {
    const now = new Date().toISOString();
    const executionDurationMs = Date.now() - startTime;
    const queueWaitMs = task.startedAt
      ? new Date(task.startedAt).getTime() - new Date(task.createdAt).getTime()
      : 0;

    return {
      taskId: task.taskId,
      agentType: task.agentType,
      state: "completed",
      result,
      metrics: {
        queuedAt: task.createdAt,
        startedAt: task.startedAt,
        completedAt: now,
        totalDurationMs: Date.now() - new Date(task.createdAt).getTime(),
        executionDurationMs,
        queueWaitMs,
        retryCount: task.attempt - 1,
      },
      caseId: task.caseId,
      userId: task.userId,
      organizationId: task.organizationId,
    };
  }

  /**
   * Handle task execution error
   */
  private handleTaskError(taskId: string, error: Error): void {
    const context = this.activeExecutions.get(taskId);
    if (context) {
      clearTimeout(context.timeoutHandle);
      context.worker.cancel();
      this.activeExecutions.delete(taskId);
    }

    const task = this.taskQueue.getTask(taskId);
    const maxRetries = task?.maxRetries || 3;
    const attempt = task?.attempt || 1;

    if (attempt < maxRetries) {
      // Schedule retry with exponential backoff
      const delay = this.config.retryDelay * Math.pow(2, attempt - 1);
      setTimeout(() => {
        this.taskQueue.requeueForRetry(taskId);
      }, delay);
    } else {
      // Mark as failed
      this.taskQueue.completeTask(taskId, false, error.message);
      this.stateService.failTask(taskId, error.message);

      // Create error result
      if (task) {
        const errorResult: AgentTaskResult = {
          taskId,
          agentType: task.agentType,
          state: "failed",
          error: {
            code: "EXECUTION_ERROR",
            message: error.message,
            stack: error.stack,
          },
          metrics: {
            queuedAt: task.createdAt,
            startedAt: task.startedAt,
            completedAt: new Date().toISOString(),
            retryCount: attempt - 1,
          },
          caseId: task.caseId,
          userId: task.userId,
          organizationId: task.organizationId,
        };
        this.taskResults.set(taskId, errorResult);
      }
    }
  }

  /**
   * Handle task timeout
   */
  private handleTaskTimeout(taskId: string): void {
    const error = new Error(`Task ${taskId} timed out`);
    this.handleTaskError(taskId, error);
  }

  /**
   * Check if a batch is complete
   */
  private checkBatchCompletion(taskId: string): void {
    for (const [batchId, batch] of this.batchTasks) {
      if (batch.taskIds.includes(taskId)) {
        const allComplete = batch.taskIds.every((id) => {
          const state = this.stateService.getState(id);
          return (
            state === "completed" || state === "failed" || state === "cancelled"
          );
        });

        if (allComplete) {
          const results = batch.taskIds
            .map((id) => this.taskResults.get(id))
            .filter((r): r is AgentTaskResult => r !== undefined);

          const batchResponse = this.createBatchResponse(results);
          this.emit("batchCompleted", batchId, batchResponse);

          // Check for stopOnFailure
          if (batch.config.stopOnFailure) {
            const hasFailed = results.some((r) => r.state === "failed");
            if (hasFailed) {
              // Cancel remaining queued tasks
              for (const id of batch.taskIds) {
                const state = this.stateService.getState(id);
                if (state === "queued") {
                  this.cancelTask(id, "Batch failed");
                }
              }
            }
          }
        }
      }
    }
  }

  /**
   * Create batch response
   */
  private createBatchResponse(
    results: AgentTaskResult[],
  ): BatchResultsResponse {
    const summary = this.resultAggregator.summarizeBatch(results);
    const completedAt = results.every(
      (r) =>
        r.state === "completed" ||
        r.state === "failed" ||
        r.state === "cancelled",
    )
      ? new Date().toISOString()
      : undefined;

    return {
      results,
      summary,
      completedAt,
    };
  }

  /**
   * Cancel a task
   */
  public cancelTask(taskId: string, reason?: string): boolean {
    const context = this.activeExecutions.get(taskId);
    if (context) {
      clearTimeout(context.timeoutHandle);
      context.worker.cancel();
      this.activeExecutions.delete(taskId);
    }

    const cancelled = this.taskQueue.cancelTask(taskId, reason);
    if (cancelled) {
      this.stateService.cancelTask(taskId, reason);
    }

    return cancelled;
  }

  /**
   * Cancel all active tasks
   */
  public cancelAllTasks(): void {
    for (const [taskId, context] of this.activeExecutions) {
      clearTimeout(context.timeoutHandle);
      context.worker.cancel();
      this.stateService.cancelTask(taskId, "Orchestrator shutdown");
    }
    this.activeExecutions.clear();
    this.taskQueue.clear();
  }

  /**
   * Get task result
   */
  public getTaskResult(taskId: string): AgentTaskResult | null {
    return this.taskResults.get(taskId) || null;
  }

  /**
   * Get task status
   */
  public getTaskStatus(taskId: string): {
    state: string;
    progress: number;
    message?: string;
  } | null {
    const state = this.stateService.getState(taskId);
    if (!state) {
      return null;
    }

    const progress = this.stateService.getProgress(taskId);

    return {
      state,
      progress: progress?.progress || 0,
      message: progress?.message,
    };
  }

  /**
   * Aggregate results from multiple tasks
   */
  public aggregateResults(
    taskIds: string[],
    options?: { strategy?: "merge" | "compare" | "synthesize" },
  ): AggregatedResults | null {
    const results = taskIds
      .map((id) => this.taskResults.get(id))
      .filter((r): r is AgentTaskResult => r !== undefined);

    if (results.length === 0) {
      return null;
    }

    return this.resultAggregator.aggregate(results, options);
  }

  /**
   * Get queue statistics
   */
  public getQueueStats(): {
    queueSize: number;
    runningCount: number;
    stateCounts: Record<string, number>;
    queueStats: ReturnType<TaskQueue["getStats"]>;
  } {
    return {
      queueSize: this.taskQueue.size,
      runningCount: this.activeExecutions.size,
      stateCounts: this.stateService.getStateCounts(),
      queueStats: this.taskQueue.getStats(),
    };
  }

  /**
   * List tasks with optional filters
   */
  public listTasks(filter?: {
    state?: string;
    priority?: string;
    caseId?: string;
    userId?: string;
    organizationId?: string;
    limit?: number;
    offset?: number;
  }): {
    tasks: Array<{
      taskId: string;
      agentType: string;
      state: string;
      priority: string;
      createdAt: string;
      startedAt?: string;
      completedAt?: string;
      progressPercent: number;
      caseId?: string;
    }>;
    pagination: {
      total: number;
      limit: number;
      offset: number;
      hasMore: boolean;
    };
  } {
    const allTasks = this.taskQueue.getTasks(
      filter as Parameters<TaskQueue["getTasks"]>[0],
    );
    const total = allTasks.length;
    const limit = filter?.limit || 20;
    const offset = filter?.offset || 0;

    const paginatedTasks = allTasks.slice(offset, offset + limit);

    return {
      tasks: paginatedTasks.map((task) => ({
        taskId: task.taskId,
        agentType: task.agentType,
        state: task.state,
        priority: task.priority,
        createdAt: task.createdAt,
        startedAt: task.startedAt,
        completedAt: task.completedAt,
        progressPercent: task.progressPercent || 0,
        caseId: task.caseId,
      })),
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total,
      },
    };
  }
}
