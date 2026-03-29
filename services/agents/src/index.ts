/**
 * Vero Agent Orchestration Service
 * @module @vero/agents
 *
 * This module provides a complete agent orchestration system for the Vero
 * investigative intelligence platform. It includes:
 *
 * - Task queue with priority support and dependency resolution
 * - Agent workers for search, analysis, and synthesis operations
 * - State machine for task lifecycle management
 * - Result aggregation for combining outputs from multiple agents
 * - Real-time progress updates via WebSocket/SSE
 *
 * @example
 * ```typescript
 * import { AgentsModule } from '@vero/agents';
 *
 * @Module({
 *   imports: [AgentsModule],
 * })
 * export class AppModule {}
 * ```
 */

// Module
export { AgentsModule, AGENTS_MODULE_METADATA } from "./agents.module";

// Controllers
export { AgentsController } from "./controllers/agents.controller";

// Services
export {
  OrchestratorService,
  type OrchestratorConfig,
} from "./services/orchestrator.service";
export {
  AgentStateService,
  createAgentStateService,
} from "./services/agent-state.service";

// Workers
export {
  SearchWorker,
  createSearchWorker,
  getDefaultSearchWorkerConfig,
  type ZaiApiConfig as SearchWorkerConfig,
} from "./workers/search.worker";
export {
  AnalyzeWorker,
  createAnalyzeWorker,
  getDefaultAnalyzeWorkerConfig,
  type ZaiApiConfig as AnalyzeWorkerConfig,
} from "./workers/analyze.worker";
export {
  SynthesizeWorker,
  createSynthesizeWorker,
  getDefaultSynthesizeWorkerConfig,
  type ZaiApiConfig as SynthesizeWorkerConfig,
} from "./workers/synthesize.worker";

// Orchestrator utilities
export {
  TaskQueue,
  createTaskQueue,
  type TaskQueueConfig,
  type TaskQueueStats,
} from "./orchestrator/task-queue";
export {
  ResultAggregator,
  createResultAggregator,
  type AggregationStrategy,
  type AggregationOptions,
} from "./orchestrator/result-aggregator";

// Prompts
export {
  SEARCH_AGENT_SYSTEM_PROMPT,
  buildSearchUserPrompt,
  buildSearchContext,
  SEARCH_AGENT_FUNCTIONS,
} from "./prompts/search.prompt";
export {
  ANALYZE_AGENT_SYSTEM_PROMPT,
  buildAnalyzeUserPrompt,
  buildAnalyzeContext,
  ANALYZE_AGENT_FUNCTIONS,
  ANALYSIS_DEPTH_CONFIG,
} from "./prompts/analyze.prompt";
export {
  SYNTHESIZE_AGENT_SYSTEM_PROMPT,
  buildSynthesizeUserPrompt,
  buildSynthesizeContext,
  SYNTHESIZE_AGENT_FUNCTIONS,
  SYNTHESIS_TONE_CONFIG,
} from "./prompts/synthesize.prompt";

// DTOs - Re-export all from dto index
export * from "./dto/index";
