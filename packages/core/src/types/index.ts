/**
 * @vero/core - Type Definitions
 *
 * Central export point for all Vero type definitions and Zod schemas.
 * Import types and schemas from here for consistent usage across the platform.
 */

// Case types and schemas
export {
  CaseStatus,
  CaseStatusSchema,
  CasePriority,
  CasePrioritySchema,
  CaseSchema,
  CaseCreateSchema,
  CaseUpdateSchema,
  CaseWithRelationsSchema,
  CaseSummarySchema,
} from "./case.types.js";

export type {
  Case,
  CaseCreate,
  CaseUpdate,
  CaseWithRelations,
  CaseSummary,
} from "./case.types.js";

// Evidence types and schemas
export {
  EvidenceType,
  EvidenceTypeSchema,
  EvidenceReliability,
  EvidenceReliabilitySchema,
  CustodyAction,
  CustodyActionSchema,
  ChainOfCustodySchema,
  ExtractedEntitySchema,
  EvidenceMetadataSchema,
  EvidenceSourceSchema,
  EvidenceSchema,
  EvidenceCreateSchema,
  EvidenceUpdateSchema,
  EvidenceWithCustodySchema,
} from "./evidence.types.js";

export type {
  ChainOfCustody,
  ExtractedEntity,
  EvidenceMetadata,
  EvidenceSource,
  Evidence,
  EvidenceCreate,
  EvidenceUpdate,
  EvidenceWithCustody,
} from "./evidence.types.js";

// Hypothesis types and schemas
export {
  HypothesisStatus,
  HypothesisStatusSchema,
  EvidenceRelationType,
  EvidenceRelationTypeSchema,
  HypothesisEvidenceLinkSchema,
  ConfidenceScoreSchema,
  HypothesisVersionSchema,
  CompetingHypothesisSchema,
  HypothesisSchema,
  HypothesisCreateSchema,
  HypothesisUpdateSchema,
  LinkEvidenceSchema,
  HypothesisWithEvidenceSchema,
  ACHMatrixCellSchema,
  ACHMatrixSchema,
} from "./hypothesis.types.js";

export type {
  HypothesisEvidenceLink,
  ConfidenceScore,
  HypothesisVersion,
  CompetingHypothesis,
  Hypothesis,
  HypothesisCreate,
  HypothesisUpdate,
  LinkEvidence,
  HypothesisWithEvidence,
  ACHMatrixCell,
  ACHMatrix,
} from "./hypothesis.types.js";

// Graph types and schemas
export {
  NodeType,
  NodeTypeSchema,
  EdgeType,
  EdgeTypeSchema,
  BaseNodeSchema,
  PersonNodeSchema,
  OrganizationNodeSchema,
  LocationNodeSchema,
  EventNodeSchema,
  DocumentNodeSchema,
  ClaimNodeSchema,
  GraphNodeSchema,
  EdgeAttributesSchema,
  EdgeSchema,
  EdgeCreateSchema,
  EdgeUpdateSchema,
  GraphQueryOptionsSchema,
  GraphSchema,
} from "./graph.types.js";

export type {
  BaseNode,
  PersonNode,
  OrganizationNode,
  LocationNode,
  EventNode,
  DocumentNode,
  ClaimNode,
  GraphNode,
  EdgeAttributes,
  Edge,
  EdgeCreate,
  EdgeUpdate,
  GraphQueryOptions,
  Graph,
} from "./graph.types.js";

// User types and schemas
export {
  UserRole,
  UserRoleSchema,
  UserStatus,
  UserStatusSchema,
  OrganizationType,
  OrganizationTypeSchema,
  SubscriptionTier,
  SubscriptionTierSchema,
  OrganizationSchema,
  OrganizationCreateSchema,
  OrganizationUpdateSchema,
  UserPreferencesSchema,
  UserSchema,
  UserPublicSchema,
  UserCreateSchema,
  UserUpdateSchema,
  PasswordChangeSchema,
  SessionSchema,
  AuthRequestSchema,
  AuthResponseSchema,
  TokenRefreshSchema,
  UserInvitationSchema,
  AuditLogSchema,
} from "./user.types.js";

export type {
  Organization,
  OrganizationCreate,
  OrganizationUpdate,
  UserPreferences,
  User,
  UserPublic,
  UserCreate,
  UserUpdate,
  PasswordChange,
  Session,
  AuthRequest,
  AuthResponse,
  TokenRefresh,
  UserInvitation,
  AuditLog,
} from "./user.types.js";

// Agent types and schemas
export {
  AgentType,
  AgentTypeSchema,
  AgentMode,
  AgentModeSchema,
  AgentStatus,
  AgentStatusSchema,
  AgentPriority,
  AgentPrioritySchema,
  CitationSchema,
  ReasoningStepSchema,
  AgentInputSchema,
  AgentProgressSchema,
  AgentResultSchema,
  AgentTaskSchema,
  AgentTaskCreateSchema,
  AgentTaskUpdateSchema,
  AgentOrchestrationSchema,
  AgentOrchestrationCreateSchema,
  AgentCapabilitySchema,
  AgentQueueStatsSchema,
} from "./agent.types.js";

export type {
  Citation,
  ReasoningStep,
  AgentInput,
  AgentProgress,
  AgentResult,
  AgentTask,
  AgentTaskCreate,
  AgentTaskUpdate,
  AgentOrchestration,
  AgentOrchestrationCreate,
  AgentCapability,
  AgentQueueStats,
} from "./agent.types.js";

// API types and schemas
export {
  PaginationParamsSchema,
  PaginationMetaSchema,
  SortDirection,
  SortDirectionSchema,
  SortParamsSchema,
  FilterOperator,
  FilterOperatorSchema,
  FilterParamsSchema,
  QueryParamsSchema,
  ApiErrorCode,
  ApiErrorCodeSchema,
  ValidationErrorDetailSchema,
  ApiErrorSchema,
  ApiResponseSchema,
  ApiErrorResponseSchema,
  BatchOperationSchema,
  BatchResultSchema,
  WebhookEventSchema,
  HealthCheckSchema,
  RateLimitInfoSchema,
  RequestContextSchema,
  FileUploadRequestSchema,
  FileUploadResponseSchema,
  SearchRequestSchema,
  SearchResultItemSchema,
  SearchResponseSchema,
} from "./api.types.js";

export type {
  PaginationParams,
  PaginationMeta,
  SortParams,
  FilterParams,
  QueryParams,
  ValidationErrorDetail,
  ApiError,
  ApiErrorResponse,
  ApiResponse,
  BatchOperation,
  BatchResult,
  WebhookEvent,
  HealthCheck,
  RateLimitInfo,
  RequestContext,
  FileUploadRequest,
  FileUploadResponse,
  SearchRequest,
  SearchResultItem,
  SearchResponse,
} from "./api.types.js";
