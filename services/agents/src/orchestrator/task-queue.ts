import { EventEmitter } from "events";
import type {
  AgentTask,
  AgentPriority,
  AgentState,
  CreateAgentTaskDto,
} from "../dto/agent-task.dto";
import { PRIORITY_VALUES } from "../dto/agent-task.dto";
import { randomUUID } from "crypto";

/**
 * Queue Events
 */
export interface TaskQueueEvents {
  taskQueued: (task: AgentTask) => void;
  taskDequeued: (task: AgentTask) => void;
  taskCancelled: (taskId: string, reason?: string) => void;
  queueEmpty: () => void;
  queueSizeChanged: (size: number) => void;
}

/**
 * Task Queue Configuration
 */
export interface TaskQueueConfig {
  maxSize: number;
  maxConcurrent: number;
  defaultTimeout: number;
  staleTaskThresholdMs: number;
  cleanupIntervalMs: number;
}

/**
 * Default queue configuration
 */
const DEFAULT_QUEUE_CONFIG: TaskQueueConfig = {
  maxSize: 1000,
  maxConcurrent: 10,
  defaultTimeout: 120000,
  staleTaskThresholdMs: 600000, // 10 minutes
  cleanupIntervalMs: 60000, // 1 minute
};

/**
 * Task Queue Statistics
 */
export interface TaskQueueStats {
  totalQueued: number;
  totalProcessed: number;
  totalFailed: number;
  totalCancelled: number;
  currentSize: number;
  currentRunning: number;
  averageWaitTimeMs: number;
  averageProcessingTimeMs: number;
  queuedByPriority: Record<AgentPriority, number>;
}

/**
 * Priority-based Task Queue with dependency resolution
 * Implements a priority queue with support for task dependencies
 */
export class TaskQueue extends EventEmitter {
  private readonly queue: Map<string, AgentTask> = new Map();
  private readonly runningTasks: Map<string, AgentTask> = new Map();
  private readonly completedTasks: Map<string, AgentTask> = new Map();
  private readonly dependencyGraph: Map<string, Set<string>> = new Map();
  private readonly config: TaskQueueConfig;
  private cleanupInterval: NodeJS.Timeout | null = null;
  private stats: TaskQueueStats;

  constructor(config: Partial<TaskQueueConfig> = {}) {
    super();
    this.config = { ...DEFAULT_QUEUE_CONFIG, ...config };
    this.stats = this.initializeStats();
    this.startCleanupInterval();
  }

  /**
   * Initialize queue statistics
   */
  private initializeStats(): TaskQueueStats {
    return {
      totalQueued: 0,
      totalProcessed: 0,
      totalFailed: 0,
      totalCancelled: 0,
      currentSize: 0,
      currentRunning: 0,
      averageWaitTimeMs: 0,
      averageProcessingTimeMs: 0,
      queuedByPriority: {
        low: 0,
        normal: 0,
        high: 0,
        critical: 0,
      },
    };
  }

  /**
   * Start periodic cleanup of stale tasks
   */
  private startCleanupInterval(): void {
    this.cleanupInterval = setInterval(() => {
      this.cleanupStaleTasks();
    }, this.config.cleanupIntervalMs);
  }

  /**
   * Clean up stale tasks that have been queued too long
   */
  private cleanupStaleTasks(): void {
    const now = Date.now();
    const staleThreshold = this.config.staleTaskThresholdMs;

    for (const [taskId, task] of this.queue) {
      const taskAge = now - new Date(task.createdAt).getTime();
      if (taskAge > staleThreshold) {
        this.cancelTask(taskId, "Task exceeded maximum queue time");
      }
    }
  }

  /**
   * Enqueue a new task
   */
  public enqueue(taskDto: CreateAgentTaskDto): AgentTask {
    if (this.queue.size >= this.config.maxSize) {
      throw new Error(`Queue is full (max ${this.config.maxSize} tasks)`);
    }

    const taskId = taskDto.taskId || randomUUID();
    const now = new Date().toISOString();

    const task: AgentTask = {
      ...taskDto,
      taskId,
      state: "queued",
      createdAt: now,
      attempt: 1,
      progressPercent: 0,
    };

    // Register dependencies
    if (task.dependencies && task.dependencies.length > 0) {
      this.dependencyGraph.set(taskId, new Set(task.dependencies));
    }

    this.queue.set(taskId, task);
    this.stats.totalQueued++;
    this.stats.currentSize = this.queue.size;
    this.stats.queuedByPriority[task.priority]++;

    this.emit("taskQueued", task);
    this.emit("queueSizeChanged", this.queue.size);

    return task;
  }

  /**
   * Enqueue multiple tasks as a batch
   */
  public enqueueBatch(tasks: CreateAgentTaskDto[]): AgentTask[] {
    return tasks.map((task) => this.enqueue(task));
  }

  /**
   * Dequeue the highest priority ready task
   */
  public dequeue(): AgentTask | null {
    if (this.runningTasks.size >= this.config.maxConcurrent) {
      return null;
    }

    const readyTask = this.getNextReadyTask();
    if (!readyTask) {
      if (this.queue.size === 0) {
        this.emit("queueEmpty");
      }
      return null;
    }

    const taskId = readyTask.taskId;
    this.queue.delete(taskId);

    readyTask.state = "running";
    readyTask.startedAt = new Date().toISOString();

    this.runningTasks.set(taskId, readyTask);

    this.stats.currentSize = this.queue.size;
    this.stats.currentRunning = this.runningTasks.size;
    this.stats.queuedByPriority[readyTask.priority]--;

    this.emit("taskDequeued", readyTask);
    this.emit("queueSizeChanged", this.queue.size);

    return readyTask;
  }

  /**
   * Get the next ready task (respecting dependencies and priority)
   */
  private getNextReadyTask(): AgentTask | null {
    let bestTask: AgentTask | null = null;
    let bestPriority = -1;
    let bestCreatedAt = "";

    for (const task of this.queue.values()) {
      if (!this.areDependenciesSatisfied(task.taskId)) {
        continue;
      }

      const priorityValue = PRIORITY_VALUES[task.priority];

      if (
        priorityValue > bestPriority ||
        (priorityValue === bestPriority && task.createdAt < bestCreatedAt)
      ) {
        bestTask = task;
        bestPriority = priorityValue;
        bestCreatedAt = task.createdAt;
      }
    }

    return bestTask;
  }

  /**
   * Check if all dependencies for a task are satisfied
   */
  private areDependenciesSatisfied(taskId: string): boolean {
    const dependencies = this.dependencyGraph.get(taskId);
    if (!dependencies || dependencies.size === 0) {
      return true;
    }

    for (const depId of dependencies) {
      const depTask = this.completedTasks.get(depId);
      if (!depTask || depTask.state !== "completed") {
        return false;
      }
    }

    return true;
  }

  /**
   * Mark a task as completed
   */
  public completeTask(taskId: string, success: boolean, error?: string): void {
    const task = this.runningTasks.get(taskId);
    if (!task) {
      return;
    }

    this.runningTasks.delete(taskId);

    task.completedAt = new Date().toISOString();
    task.state = success ? "completed" : "failed";

    if (error) {
      task.error = error;
    }

    task.progressPercent = success ? 100 : task.progressPercent;

    this.completedTasks.set(taskId, task);

    // Update stats
    this.stats.currentRunning = this.runningTasks.size;
    if (success) {
      this.stats.totalProcessed++;
    } else {
      this.stats.totalFailed++;
    }

    // Update average processing time
    if (task.startedAt && task.completedAt) {
      const processingTime =
        new Date(task.completedAt).getTime() -
        new Date(task.startedAt).getTime();
      this.updateAverageProcessingTime(processingTime);
    }

    // Clean up dependency graph
    this.dependencyGraph.delete(taskId);
  }

  /**
   * Update average processing time with exponential moving average
   */
  private updateAverageProcessingTime(newTime: number): void {
    const alpha = 0.1; // Smoothing factor
    this.stats.averageProcessingTimeMs =
      alpha * newTime + (1 - alpha) * this.stats.averageProcessingTimeMs;
  }

  /**
   * Cancel a task
   */
  public cancelTask(taskId: string, reason?: string): boolean {
    let task = this.queue.get(taskId);

    if (task) {
      this.queue.delete(taskId);
      task.state = "cancelled";
      task.completedAt = new Date().toISOString();
      task.error = reason;
      this.completedTasks.set(taskId, task);

      this.stats.currentSize = this.queue.size;
      this.stats.queuedByPriority[task.priority]--;
      this.stats.totalCancelled++;

      this.emit("taskCancelled", taskId, reason);
      this.emit("queueSizeChanged", this.queue.size);

      return true;
    }

    task = this.runningTasks.get(taskId);
    if (task) {
      this.runningTasks.delete(taskId);
      task.state = "cancelled";
      task.completedAt = new Date().toISOString();
      task.error = reason;
      this.completedTasks.set(taskId, task);

      this.stats.currentRunning = this.runningTasks.size;
      this.stats.totalCancelled++;

      this.emit("taskCancelled", taskId, reason);

      return true;
    }

    return false;
  }

  /**
   * Get task by ID
   */
  public getTask(taskId: string): AgentTask | null {
    return (
      this.queue.get(taskId) ||
      this.runningTasks.get(taskId) ||
      this.completedTasks.get(taskId) ||
      null
    );
  }

  /**
   * Get task state
   */
  public getTaskState(taskId: string): AgentState | null {
    const task = this.getTask(taskId);
    return task ? task.state : null;
  }

  /**
   * Update task progress
   */
  public updateProgress(
    taskId: string,
    percent: number,
    message?: string,
  ): void {
    const task = this.runningTasks.get(taskId);
    if (task) {
      task.progressPercent = Math.min(100, Math.max(0, percent));
      if (message) {
        task.progressMessage = message;
      }
    }
  }

  /**
   * Requeue a failed task for retry
   */
  public requeueForRetry(taskId: string): boolean {
    const task = this.completedTasks.get(taskId);
    if (!task || task.state !== "failed") {
      return false;
    }

    if (task.attempt >= (task.maxRetries || 3)) {
      return false;
    }

    this.completedTasks.delete(taskId);

    task.state = "queued";
    task.attempt++;
    task.startedAt = undefined;
    task.completedAt = undefined;
    task.error = undefined;
    task.progressPercent = 0;
    task.progressMessage = undefined;

    this.queue.set(taskId, task);
    this.stats.currentSize = this.queue.size;
    this.stats.queuedByPriority[task.priority]++;

    this.emit("taskQueued", task);
    this.emit("queueSizeChanged", this.queue.size);

    return true;
  }

  /**
   * Get all tasks matching a filter
   */
  public getTasks(filter?: {
    state?: AgentState;
    priority?: AgentPriority;
    caseId?: string;
    userId?: string;
    organizationId?: string;
  }): AgentTask[] {
    const allTasks = [
      ...this.queue.values(),
      ...this.runningTasks.values(),
      ...this.completedTasks.values(),
    ];

    if (!filter) {
      return allTasks;
    }

    return allTasks.filter((task) => {
      if (filter.state && task.state !== filter.state) return false;
      if (filter.priority && task.priority !== filter.priority) return false;
      if (filter.caseId && task.caseId !== filter.caseId) return false;
      if (filter.userId && task.userId !== filter.userId) return false;
      if (
        filter.organizationId &&
        task.organizationId !== filter.organizationId
      )
        return false;
      return true;
    });
  }

  /**
   * Get queue statistics
   */
  public getStats(): TaskQueueStats {
    return { ...this.stats };
  }

  /**
   * Get current queue size
   */
  public get size(): number {
    return this.queue.size;
  }

  /**
   * Get number of running tasks
   */
  public get runningCount(): number {
    return this.runningTasks.size;
  }

  /**
   * Check if queue is empty
   */
  public get isEmpty(): boolean {
    return this.queue.size === 0;
  }

  /**
   * Check if queue is at capacity
   */
  public get isFull(): boolean {
    return this.queue.size >= this.config.maxSize;
  }

  /**
   * Clear all queued (not running) tasks
   */
  public clear(): number {
    const count = this.queue.size;

    for (const task of this.queue.values()) {
      this.stats.queuedByPriority[task.priority]--;
    }

    this.queue.clear();
    this.stats.currentSize = 0;
    this.emit("queueSizeChanged", 0);

    return count;
  }

  /**
   * Dispose of the queue and clean up resources
   */
  public dispose(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
    this.queue.clear();
    this.runningTasks.clear();
    this.completedTasks.clear();
    this.dependencyGraph.clear();
    this.removeAllListeners();
  }
}

/**
 * Create a new task queue instance
 */
export function createTaskQueue(config?: Partial<TaskQueueConfig>): TaskQueue {
  return new TaskQueue(config);
}
