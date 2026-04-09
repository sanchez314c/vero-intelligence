import { Injectable } from "@nestjs/common";
import { EventEmitter } from "events";
import type { AgentState, AgentTask } from "../dto/agent-task.dto";
import type { ProgressUpdate } from "../dto/agent-result.dto";

/**
 * Valid state transitions in the agent state machine
 */
const STATE_TRANSITIONS: Record<AgentState, AgentState[]> = {
  idle: ["queued"],
  queued: ["running", "cancelled"],
  running: ["completed", "failed", "cancelled"],
  completed: ["idle"],
  failed: ["queued", "idle"], // Can retry (back to queued) or reset
  cancelled: ["idle"],
};

/**
 * State Machine Events
 */
export interface AgentStateEvents {
  stateChanged: (taskId: string, from: AgentState, to: AgentState) => void;
  progressUpdated: (update: ProgressUpdate) => void;
  taskCreated: (task: AgentTask) => void;
  taskCompleted: (taskId: string) => void;
  taskFailed: (taskId: string, error: string) => void;
  taskCancelled: (taskId: string) => void;
}

/**
 * Task State Record
 */
interface TaskStateRecord {
  taskId: string;
  state: AgentState;
  progress: number;
  message?: string;
  lastUpdated: Date;
  history: Array<{
    state: AgentState;
    timestamp: Date;
    reason?: string;
  }>;
}

/**
 * Agent State Service
 * Manages the state machine for agent tasks
 */
@Injectable()
export class AgentStateService extends EventEmitter {
  private readonly taskStates: Map<string, TaskStateRecord> = new Map();

  constructor() {
    super();
  }

  /**
   * Initialize state for a new task
   */
  public initializeTask(taskId: string): void {
    const now = new Date();
    const record: TaskStateRecord = {
      taskId,
      state: "idle",
      progress: 0,
      lastUpdated: now,
      history: [
        {
          state: "idle",
          timestamp: now,
        },
      ],
    };

    this.taskStates.set(taskId, record);
    this.emit("taskCreated", { taskId, state: "idle" });
  }

  /**
   * Get current state of a task
   */
  public getState(taskId: string): AgentState | null {
    const record = this.taskStates.get(taskId);
    return record ? record.state : null;
  }

  /**
   * Get full state record for a task
   */
  public getStateRecord(taskId: string): TaskStateRecord | null {
    return this.taskStates.get(taskId) || null;
  }

  /**
   * Get state history for a task
   */
  public getStateHistory(
    taskId: string,
  ): Array<{ state: AgentState; timestamp: Date; reason?: string }> {
    const record = this.taskStates.get(taskId);
    return record ? [...record.history] : [];
  }

  /**
   * Transition task to a new state
   */
  public transition(
    taskId: string,
    newState: AgentState,
    reason?: string,
  ): boolean {
    const record = this.taskStates.get(taskId);
    if (!record) {
      // Auto-initialize if task doesn't exist
      this.initializeTask(taskId);
      return this.transition(taskId, newState, reason);
    }

    const currentState = record.state;

    // Validate transition
    if (!this.isValidTransition(currentState, newState)) {
      console.error(
        `Invalid state transition for task ${taskId}: ${currentState} -> ${newState}`,
      );
      return false;
    }

    // Update state
    const now = new Date();
    const oldState = record.state;
    record.state = newState;
    record.lastUpdated = now;
    record.history.push({
      state: newState,
      timestamp: now,
      reason,
    });

    // Reset progress on certain transitions
    if (newState === "queued" || newState === "idle") {
      record.progress = 0;
      record.message = undefined;
    }

    // Emit events
    this.emit("stateChanged", taskId, oldState, newState);

    if (newState === "completed") {
      this.emit("taskCompleted", taskId);
    } else if (newState === "failed") {
      this.emit("taskFailed", taskId, reason || "Unknown error");
    } else if (newState === "cancelled") {
      this.emit("taskCancelled", taskId);
    }

    return true;
  }

  /**
   * Check if a state transition is valid
   */
  public isValidTransition(from: AgentState, to: AgentState): boolean {
    const validTargets = STATE_TRANSITIONS[from];
    return validTargets.includes(to);
  }

  /**
   * Update progress for a running task
   */
  public updateProgress(
    taskId: string,
    progress: number,
    message?: string,
  ): boolean {
    const record = this.taskStates.get(taskId);
    if (!record) {
      return false;
    }

    if (record.state !== "running") {
      return false;
    }

    record.progress = Math.min(100, Math.max(0, progress));
    record.lastUpdated = new Date();
    if (message) {
      record.message = message;
    }

    const update: ProgressUpdate = {
      taskId,
      state: record.state,
      progressPercent: record.progress,
      message: record.message,
      timestamp: record.lastUpdated.toISOString(),
    };

    this.emit("progressUpdated", update);

    return true;
  }

  /**
   * Get progress for a task
   */
  public getProgress(
    taskId: string,
  ): { progress: number; message?: string } | null {
    const record = this.taskStates.get(taskId);
    if (!record) {
      return null;
    }
    return {
      progress: record.progress,
      message: record.message,
    };
  }

  /**
   * Check if a task is in a terminal state
   */
  public isTerminalState(taskId: string): boolean {
    const state = this.getState(taskId);
    return state === "completed" || state === "failed" || state === "cancelled";
  }

  /**
   * Check if a task can be retried
   */
  public canRetry(taskId: string): boolean {
    const state = this.getState(taskId);
    return state === "failed";
  }

  /**
   * Check if a task can be cancelled
   */
  public canCancel(taskId: string): boolean {
    const state = this.getState(taskId);
    return state === "queued" || state === "running";
  }

  /**
   * Queue a task (transition from idle to queued)
   */
  public queueTask(taskId: string): boolean {
    return this.transition(taskId, "queued", "Task queued");
  }

  /**
   * Start a task (transition from queued to running)
   */
  public startTask(taskId: string): boolean {
    return this.transition(taskId, "running", "Task started");
  }

  /**
   * Complete a task (transition from running to completed)
   */
  public completeTask(taskId: string): boolean {
    return this.transition(taskId, "completed", "Task completed successfully");
  }

  /**
   * Fail a task (transition from running to failed)
   */
  public failTask(taskId: string, error: string): boolean {
    return this.transition(taskId, "failed", error);
  }

  /**
   * Cancel a task (transition from queued/running to cancelled)
   */
  public cancelTask(taskId: string, reason?: string): boolean {
    return this.transition(
      taskId,
      "cancelled",
      reason || "Task cancelled by user",
    );
  }

  /**
   * Retry a failed task (transition from failed to queued)
   */
  public retryTask(taskId: string): boolean {
    return this.transition(taskId, "queued", "Task queued for retry");
  }

  /**
   * Reset a task to idle state
   */
  public resetTask(taskId: string): boolean {
    const state = this.getState(taskId);
    if (state === "completed" || state === "failed" || state === "cancelled") {
      return this.transition(taskId, "idle", "Task reset");
    }
    return false;
  }

  /**
   * Get all tasks in a specific state
   */
  public getTasksInState(state: AgentState): string[] {
    const taskIds: string[] = [];
    for (const [taskId, record] of this.taskStates) {
      if (record.state === state) {
        taskIds.push(taskId);
      }
    }
    return taskIds;
  }

  /**
   * Get task counts by state
   */
  public getStateCounts(): Record<AgentState, number> {
    const counts: Record<AgentState, number> = {
      idle: 0,
      queued: 0,
      running: 0,
      completed: 0,
      failed: 0,
      cancelled: 0,
    };

    for (const record of this.taskStates.values()) {
      counts[record.state]++;
    }

    return counts;
  }

  /**
   * Remove state record for a task (cleanup)
   */
  public removeTask(taskId: string): boolean {
    return this.taskStates.delete(taskId);
  }

  /**
   * Clear all task states
   */
  public clear(): void {
    this.taskStates.clear();
  }

  /**
   * Get time spent in current state
   */
  public getTimeInCurrentState(taskId: string): number | null {
    const record = this.taskStates.get(taskId);
    if (!record) {
      return null;
    }
    return Date.now() - record.lastUpdated.getTime();
  }

  /**
   * Get total time from task creation to completion/failure
   */
  public getTotalExecutionTime(taskId: string): number | null {
    const record = this.taskStates.get(taskId);
    if (!record || record.history.length < 2) {
      return null;
    }

    if (!this.isTerminalState(taskId)) {
      return null;
    }

    const firstTimestamp = record.history[0].timestamp.getTime();
    const lastTimestamp =
      record.history[record.history.length - 1].timestamp.getTime();

    return lastTimestamp - firstTimestamp;
  }

  /**
   * Get state diagram for visualization
   */
  public getStateDiagram(): {
    states: AgentState[];
    transitions: Record<AgentState, AgentState[]>;
  } {
    return {
      states: ["idle", "queued", "running", "completed", "failed", "cancelled"],
      transitions: STATE_TRANSITIONS,
    };
  }
}

/**
 * Create a new agent state service instance
 */
export function createAgentStateService(): AgentStateService {
  return new AgentStateService();
}
