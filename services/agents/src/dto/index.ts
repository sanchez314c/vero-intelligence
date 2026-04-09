/**
 * Agent DTOs - Data Transfer Objects with Zod Validation
 * @module @vero/agents/dto
 */

export {
  // Agent enums and types
  AgentTypeSchema,
  AgentPrioritySchema,
  AgentStateSchema,
  PRIORITY_VALUES,
  type AgentType,
  type AgentPriority,
  type AgentState,

  // Task configuration schemas
  SearchTaskConfigSchema,
  AnalyzeTaskConfigSchema,
  SynthesizeTaskConfigSchema,
  TaskConfigSchema,
  type SearchTaskConfig,
  type AnalyzeTaskConfig,
  type SynthesizeTaskConfig,
  type TaskConfig,

  // Task DTOs
  CreateAgentTaskDtoSchema,
  AgentTaskSchema,
  BatchCreateTasksDtoSchema,
  TaskQueryParamsSchema,
  CancelTaskDtoSchema,
  type CreateAgentTaskDto,
  type AgentTask,
  type BatchCreateTasksDto,
  type TaskQueryParams,
  type CancelTaskDto,

  // Validation functions
  validateCreateAgentTaskDto,
  safeValidateCreateAgentTaskDto,
  validateBatchCreateTasksDto,
  validateTaskQueryParams,
  validateCancelTaskDto,
} from "./agent-task.dto";

export {
  // Result item schemas
  SearchResultItemSchema,
  ExtractedEntitySchema,
  ExtractedRelationshipSchema,
  type SearchResultItem,
  type ExtractedEntity,
  type ExtractedRelationship,

  // Agent result schemas
  SearchAgentResultSchema,
  AnalyzeAgentResultSchema,
  SynthesizeAgentResultSchema,
  AgentResultDataSchema,
  type SearchAgentResult,
  type AnalyzeAgentResult,
  type SynthesizeAgentResult,
  type AgentResultData,

  // Response schemas
  AgentTaskResultSchema,
  BatchResultsResponseSchema,
  AggregatedResultsSchema,
  ProgressUpdateSchema,
  TaskListResponseSchema,
  type AgentTaskResult,
  type BatchResultsResponse,
  type AggregatedResults,
  type ProgressUpdate,
  type TaskListResponse,

  // Validation functions
  validateAgentTaskResult,
  safeValidateAgentTaskResult,
  validateProgressUpdate,
  validateAggregatedResults,
} from "./agent-result.dto";
