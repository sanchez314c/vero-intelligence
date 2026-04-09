import { Module } from "@nestjs/common";
import { AgentsController } from "./controllers/agents.controller";
import { OrchestratorService } from "./services/orchestrator.service";
import { AgentStateService } from "./services/agent-state.service";

/**
 * AgentsModule
 *
 * NestJS module providing complete agent orchestration functionality:
 * - Task queue management with priority support
 * - Agent worker execution (search, analyze, synthesize)
 * - State machine for task lifecycle management
 * - Result aggregation and synthesis
 * - Real-time progress updates via SSE
 *
 * Usage:
 * ```typescript
 * import { AgentsModule } from '@vero/agents';
 *
 * @Module({
 *   imports: [AgentsModule],
 * })
 * export class AppModule {}
 * ```
 *
 * Configuration via environment variables:
 * - ZAI_API_KEY: Z.AI API key for agent inference (required)
 * - ZAI_API_URL: Z.AI API base URL (default: https://api.z.ai/v1)
 * - ZAI_MODEL: Model to use (default: glm-4.7)
 * - ZAI_MAX_TOKENS: Maximum tokens for responses (default: 4096)
 * - ZAI_TEMPERATURE: Temperature for generation (default: 0.7)
 * - ZAI_AGENT_TIMEOUT: Task timeout in ms (default: 120000)
 *
 * API Endpoints:
 * - POST /agents/tasks - Submit a new task
 * - POST /agents/tasks/batch - Submit multiple tasks
 * - GET /agents/tasks - List tasks with filters
 * - GET /agents/tasks/:taskId - Get task status
 * - GET /agents/tasks/:taskId/result - Get task result
 * - DELETE /agents/tasks/:taskId - Cancel a task
 * - POST /agents/tasks/aggregate - Aggregate results
 * - GET /agents/stats - Get queue statistics
 * - GET /agents/events - SSE for real-time updates
 * - GET /agents/health - Health check
 */
@Module({
  imports: [],

  controllers: [AgentsController],

  providers: [
    // State management service - must be first for dependency resolution
    AgentStateService,

    // Master orchestrator service - standard class provider
    OrchestratorService,
  ],

  exports: [
    // Export services for use in other modules
    OrchestratorService,
    AgentStateService,
  ],
})
export class AgentsModule {}

/**
 * Module metadata for documentation
 */
export const AGENTS_MODULE_METADATA = {
  name: "AgentsModule",
  version: "1.0.0",
  description: "Agent Orchestration Service for Vero",
  features: [
    "Priority-based task queue",
    "Parallel agent execution",
    "State machine lifecycle management",
    "Result aggregation",
    "Real-time SSE updates",
    "Retry with exponential backoff",
    "Task dependencies",
    "Batch task submission",
  ],
  agentTypes: ["search", "analyze", "synthesize"],
  apiModel: "Z.AI GLM 4.7",
} as const;
