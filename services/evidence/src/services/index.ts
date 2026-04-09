/**
 * Evidence Services - Barrel Export
 *
 * Exports all evidence-related services including hashing, upload,
 * entity linking, and credibility scoring.
 */

// Evidence Hash Service
export {
  EvidenceHashService,
  evidenceHashService,
  HASH_ALGORITHM,
  SECONDARY_HASH_ALGORITHM,
  type HashResult,
  type FileIntegrityResult,
} from "./evidence-hash.service";

// Evidence Upload Service
export {
  EvidenceUploadService,
  evidenceUploadService,
  type UploadResult,
  type ValidationResult,
} from "./evidence-upload.service";

// Entity Linking Service
export {
  EntityLinkingService,
  entityLinkingService,
  EntityLinkingError,
  MatchType,
  LinkedEntitySchema,
  EntityLinkingResultSchema,
  EntityLinkingConfigSchema,
  type LinkedEntity,
  type EntityLinkingResult,
  type EntityLinkingConfig,
  type GraphNode,
  type GraphNodeRepository,
} from "./entity-linking.service";

// Credibility Service
export {
  CredibilityService,
  credibilityService,
  CredibilityServiceError,
  CredibilityFactorSchema,
  BiasIndicatorSchema,
  CorroborationSchema,
  CredibilityAssessmentSchema,
  SourceReputationSchema,
  CredibilityHistoryEntrySchema,
  CredibilityConfigSchema,
  type CredibilityFactor,
  type BiasIndicator,
  type Corroboration,
  type CredibilityAssessment,
  type SourceReputation,
  type CredibilityHistoryEntry,
  type CredibilityConfig,
  type SourceReputationRepository,
  type CredibilityHistoryRepository,
} from "./credibility.service";
