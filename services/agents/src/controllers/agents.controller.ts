import {
  Controller,
  Post,
  Get,
  Delete,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
  BadRequestException,
  NotFoundException,
  Sse,
  MessageEvent,
  OnModuleInit,
  Inject,
  forwardRef,
} from "@nestjs/common";
import { Observable, Subject, filter, map } from "rxjs";
import { ZodError } from "zod";
import { OrchestratorService } from "../services/orchestrator.service";
import { AgentStateService } from "../services/agent-state.service";
import {
  validateCreateAgentTaskDto,
  validateBatchCreateTasksDto,
  validateTaskQueryParams,
  validateCancelTaskDto,
  type CreateAgentTaskDto,
  type BatchCreateTasksDto,
  type TaskQueryParams,
} from "../dto/agent-task.dto";
import type {
  AgentTaskResult,
  ProgressUpdate,
  TaskListResponse,
  AggregatedResults,
  BatchResultsResponse,
} from "../dto/agent-result.dto";

/**
 * Agents Controller
 * REST API endpoints for agent task management
 *
 * Endpoints:
 * - POST /agents/tasks - Submit a new task
 * - POST /agents/tasks/batch - Submit a batch of tasks
 * - GET /agents/tasks - List tasks
 * - GET /agents/tasks/:taskId - Get task status
 * - GET /agents/tasks/:taskId/result - Get task result
 * - DELETE /agents/tasks/:taskId - Cancel a task
 * - POST /agents/tasks/aggregate - Aggregate results from multiple tasks
 * - GET /agents/stats - Get queue statistics
 * - GET /agents/events - SSE endpoint for real-time updates
 */
@Controller("agents")
export class AgentsController implements OnModuleInit {
  private readonly eventSubject = new Subject<{
    taskId: string;
    event: ProgressUpdate | AgentTaskResult;
  }>();

  constructor(
    @Inject(forwardRef(() => OrchestratorService))
    private readonly orchestratorService: OrchestratorService,
    @Inject(forwardRef(() => AgentStateService))
    private readonly stateService: AgentStateService,
  ) {}

  /**
   * Initialize event listeners after module dependencies are resolved
   */
  onModuleInit(): void {
    this.setupEventListeners();
  }

  /**
   * Set up event listeners for real-time updates
   */
  private setupEventListeners(): void {
    // Defensive check - orchestratorService may not be available in all contexts
    if (
      !this.orchestratorService ||
      typeof this.orchestratorService.on !== "function"
    ) {
      console.warn(
        "[AgentsController] OrchestratorService not available, event listeners disabled",
      );
      return;
    }

    this.orchestratorService.on("taskProgress", (update: ProgressUpdate) => {
      this.eventSubject.next({ taskId: update.taskId, event: update });
    });

    this.orchestratorService.on("taskCompleted", (result: AgentTaskResult) => {
      this.eventSubject.next({ taskId: result.taskId, event: result });
    });

    this.orchestratorService.on(
      "taskFailed",
      (taskId: string, error: string) => {
        this.eventSubject.next({
          taskId,
          event: {
            taskId,
            state: "failed",
            progressPercent: 0,
            message: error,
            timestamp: new Date().toISOString(),
          },
        });
      },
    );
  }

  /**
   * Submit a new agent task
   *
   * @param body - Task creation parameters
   * @returns Created task with ID and initial state
   */
  @Post("tasks")
  @HttpCode(HttpStatus.CREATED)
  async submitTask(@Body() body: unknown): Promise<{
    taskId: string;
    state: string;
    message: string;
  }> {
    try {
      const taskDto = validateCreateAgentTaskDto(body);
      const task = await this.orchestratorService.submitTask(taskDto);

      return {
        taskId: task.taskId,
        state: task.state,
        message: "Task submitted successfully",
      };
    } catch (error) {
      if (error instanceof ZodError) {
        throw new BadRequestException(this.formatZodError(error));
      }
      throw error;
    }
  }

  /**
   * Submit a batch of tasks
   *
   * @param body - Batch task parameters
   * @returns Batch ID and created tasks
   */
  @Post("tasks/batch")
  @HttpCode(HttpStatus.CREATED)
  async submitBatch(@Body() body: unknown): Promise<{
    batchId: string;
    taskCount: number;
    tasks: Array<{ taskId: string; agentType: string; state: string }>;
    message: string;
  }> {
    try {
      const batchDto = validateBatchCreateTasksDto(body);
      const { batchId, tasks } =
        await this.orchestratorService.submitBatch(batchDto);

      return {
        batchId,
        taskCount: tasks.length,
        tasks: tasks.map((t) => ({
          taskId: t.taskId,
          agentType: t.agentType,
          state: t.state,
        })),
        message: "Batch submitted successfully",
      };
    } catch (error) {
      if (error instanceof ZodError) {
        throw new BadRequestException(this.formatZodError(error));
      }
      throw error;
    }
  }

  /**
   * List tasks with optional filters
   *
   * @param query - Filter parameters
   * @returns Paginated list of tasks
   */
  @Get("tasks")
  async listTasks(@Query() query: unknown): Promise<TaskListResponse> {
    try {
      const params = validateTaskQueryParams(query);
      return this.orchestratorService.listTasks(params) as unknown as TaskListResponse;
    } catch (error) {
      if (error instanceof ZodError) {
        throw new BadRequestException(this.formatZodError(error));
      }
      throw error;
    }
  }

  /**
   * Get task status by ID
   *
   * @param taskId - Task identifier
   * @returns Current task status
   */
  @Get("tasks/:taskId")
  async getTaskStatus(@Param("taskId") taskId: string): Promise<{
    taskId: string;
    state: string;
    progress: number;
    message?: string;
    stateHistory: Array<{ state: string; timestamp: string; reason?: string }>;
  }> {
    const status = this.orchestratorService.getTaskStatus(taskId);
    if (!status) {
      throw new NotFoundException(`Task ${taskId} not found`);
    }

    const history = this.stateService.getStateHistory(taskId);

    return {
      taskId,
      state: status.state,
      progress: status.progress,
      message: status.message,
      stateHistory: history.map((h) => ({
        state: h.state,
        timestamp: h.timestamp.toISOString(),
        reason: h.reason,
      })),
    };
  }

  /**
   * Get task result by ID
   *
   * @param taskId - Task identifier
   * @returns Task result if completed
   */
  @Get("tasks/:taskId/result")
  async getTaskResult(
    @Param("taskId") taskId: string,
  ): Promise<AgentTaskResult> {
    const result = this.orchestratorService.getTaskResult(taskId);
    if (!result) {
      const status = this.orchestratorService.getTaskStatus(taskId);
      if (!status) {
        throw new NotFoundException(`Task ${taskId} not found`);
      }
      throw new BadRequestException(
        `Task ${taskId} is not yet complete. Current state: ${status.state}`,
      );
    }

    return result;
  }

  /**
   * Cancel a task
   *
   * @param taskId - Task identifier
   * @param body - Optional cancellation reason
   * @returns Cancellation confirmation
   */
  @Delete("tasks/:taskId")
  @HttpCode(HttpStatus.OK)
  async cancelTask(
    @Param("taskId") taskId: string,
    @Body() body?: { reason?: string },
  ): Promise<{ taskId: string; cancelled: boolean; message: string }> {
    const cancelled = this.orchestratorService.cancelTask(taskId, body?.reason);

    if (!cancelled) {
      const status = this.orchestratorService.getTaskStatus(taskId);
      if (!status) {
        throw new NotFoundException(`Task ${taskId} not found`);
      }
      throw new BadRequestException(
        `Cannot cancel task ${taskId} in state: ${status.state}`,
      );
    }

    return {
      taskId,
      cancelled: true,
      message: "Task cancelled successfully",
    };
  }

  /**
   * Aggregate results from multiple tasks
   *
   * @param body - Task IDs and aggregation options
   * @returns Aggregated results
   */
  @Post("tasks/aggregate")
  @HttpCode(HttpStatus.OK)
  async aggregateResults(
    @Body()
    body: {
      taskIds: string[];
      strategy?: "merge" | "compare" | "synthesize";
    },
  ): Promise<AggregatedResults> {
    if (!body.taskIds || body.taskIds.length === 0) {
      throw new BadRequestException("At least one task ID is required");
    }

    const result = this.orchestratorService.aggregateResults(body.taskIds, {
      strategy: body.strategy,
    });

    if (!result) {
      throw new BadRequestException(
        "No completed results found for the specified task IDs",
      );
    }

    return result;
  }

  /**
   * Get queue statistics
   *
   * @returns Current queue and execution statistics
   */
  @Get("stats")
  async getStats(): Promise<{
    queueSize: number;
    runningCount: number;
    stateCounts: Record<string, number>;
    queueStats: {
      totalQueued: number;
      totalProcessed: number;
      totalFailed: number;
      averageWaitTimeMs: number;
      averageProcessingTimeMs: number;
    };
  }> {
    return this.orchestratorService.getQueueStats();
  }

  /**
   * Server-Sent Events endpoint for real-time task updates
   *
   * @param taskId - Optional task ID to filter events
   * @returns Observable stream of events
   */
  @Sse("events")
  streamEvents(@Query("taskId") taskId?: string): Observable<MessageEvent> {
    return this.eventSubject.asObservable().pipe(
      filter((event) => !taskId || event.taskId === taskId),
      map((event) => ({
        data: JSON.stringify(event.event),
        type: "message",
        id: event.taskId,
      })),
    );
  }

  /**
   * Server-Sent Events for specific task
   *
   * @param taskId - Task ID to monitor
   * @returns Observable stream of task events
   */
  @Sse("tasks/:taskId/events")
  streamTaskEvents(@Param("taskId") taskId: string): Observable<MessageEvent> {
    return this.eventSubject.asObservable().pipe(
      filter((event) => event.taskId === taskId),
      map((event) => ({
        data: JSON.stringify(event.event),
        type: "message",
        id: event.taskId,
      })),
    );
  }

  /**
   * Health check endpoint
   *
   * @returns Service health status
   */
  @Get("health")
  async healthCheck(): Promise<{
    status: string;
    timestamp: string;
    stats: { queueSize: number; runningCount: number };
  }> {
    const stats = this.orchestratorService.getQueueStats();

    return {
      status: "healthy",
      timestamp: new Date().toISOString(),
      stats: {
        queueSize: stats.queueSize,
        runningCount: stats.runningCount,
      },
    };
  }

  /**
   * Formats Zod validation errors into user-friendly message
   * @param error - ZodError instance
   * @returns Formatted error message
   */
  private formatZodError(error: ZodError): string {
    const messages = error.errors.map((e) => {
      const path = e.path.join(".");
      return path ? `${path}: ${e.message}` : e.message;
    });
    return messages.join("; ");
  }
}
