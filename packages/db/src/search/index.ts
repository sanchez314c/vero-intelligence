/**
 * @fileoverview MiniSearch Search Layer - Main entry point
 * @module @vero/db/search
 *
 * Provides full-text search capabilities for the VERO platform using MiniSearch.
 *
 * Features:
 * - Three specialized indexes: evidence, entities, and cases
 * - Configurable fuzzy matching and prefix search
 * - Synonym expansion and stopword filtering
 * - JSON persistence for index serialization
 * - Unified search across all indexes
 * - Pagination, faceting, and highlighting utilities
 *
 * @example
 * ```typescript
 * import { initializeSearchManager, getSearchManager } from '@vero/db/search';
 *
 * // Initialize the search manager
 * await initializeSearchManager({ autoSave: true });
 *
 * const manager = getSearchManager();
 *
 * // Add documents
 * manager.addEvidence({
 *   id: '550e8400-e29b-41d4-a716-446655440000',
 *   caseId: '550e8400-e29b-41d4-a716-446655440001',
 *   title: 'Financial Report Q4 2024',
 *   description: 'Quarterly financial statement',
 *   extractedText: 'Revenue increased by 15%...',
 *   type: 'document',
 * });
 *
 * // Search
 * const results = manager.search('financial report');
 * ```
 */

// ============================================================================
// Connection / Manager
// ============================================================================

export {
  SearchManager,
  getSearchManager,
  createSearchManager,
  initializeSearchManager,
  type SearchManagerConfig,
  type IndexName,
  type UnifiedSearchOptions,
  type UnifiedSearchResult,
  type SearchManagerStats,
} from "./connection.js";

// ============================================================================
// Indexes
// ============================================================================

export {
  // Evidence
  type EvidenceDocument,
  EvidenceDocumentSchema,
  type EvidenceSearchResult,
  type EvidenceSearchOptions,
  createEvidenceIndex,
  getEvidenceIndex,
  addEvidence,
  addEvidenceBatch,
  removeEvidence,
  updateEvidence,
  searchEvidence,
  suggestEvidence,
  getEvidenceCount,
  clearEvidenceIndex,
  exportEvidenceIndex,
  importEvidenceIndex,

  // Entities
  type EntityType,
  EntityTypeEnum,
  type EntityDocument,
  type EntityDocumentInput,
  EntityDocumentSchema,
  type EntitySearchResult,
  type EntitySearchOptions,
  createEntityIndex,
  getEntityIndex,
  addEntity,
  addEntityBatch,
  removeEntity,
  updateEntity,
  searchEntities,
  searchEntityByName,
  suggestEntities,
  getEntitiesByType,
  getEntityCount,
  clearEntityIndex,
  exportEntityIndex,
  importEntityIndex,

  // Cases
  type CaseStatus,
  CaseStatusEnum,
  type CaseDocument,
  type CaseDocumentInput,
  CaseDocumentSchema,
  type CaseSearchResult,
  type CaseSearchOptions,
  createCaseIndex,
  getCaseIndex,
  addCase,
  addCaseBatch,
  removeCase,
  updateCase,
  searchCases,
  getCasesByStatus,
  suggestCases,
  getCaseCount,
  clearCaseIndex,
  exportCaseIndex,
  importCaseIndex,
} from "./indexes/index.js";

// ============================================================================
// Configuration
// ============================================================================

export {
  // Boost settings
  EVIDENCE_BOOSTS,
  ENTITY_BOOSTS,
  CASE_BOOSTS,

  // Search settings
  FUZZY_SETTINGS,
  PREFIX_SETTINGS,
  STOPWORDS,
  SYNONYMS,
  SYNONYM_REVERSE_MAP,
  PAGINATION_DEFAULTS,

  // Index configurations
  type IndexConfig,
  EVIDENCE_INDEX_CONFIG,
  ENTITY_INDEX_CONFIG,
  CASE_INDEX_CONFIG,

  // Text processing
  TEXT_PROCESSING,
  tokenize,
  expandWithSynonyms,

  // Schema
  SearchOptionsSchema,
  type SearchOptions,
} from "./config/search-settings.js";

// ============================================================================
// Utilities
// ============================================================================

export {
  // Query parsing
  parseQuery,
  buildQuery,
  createFilterFunction,
  type ParsedQuery,
  type QueryFilter,
  type BuildQueryOptions,

  // Highlighting
  highlightMatches,
  type HighlightOptions,

  // Faceting
  extractFacets,
  extractMultipleFacets,
  type FacetResult,

  // Pagination
  paginateResults,
  type PaginatedResults,

  // Sorting
  sortResults,
  type SortDirection,
  type SortOption,

  // Validation
  SearchRequestSchema,
  validateSearchRequest,
  type SearchRequest,

  // Utilities
  combineResults,
  adjustScore,
} from "./utils/search-helpers.js";

// ============================================================================
// Persistence
// ============================================================================

export {
  // Save operations
  saveIndexes,
  saveEvidenceIndex,
  saveEntityIndex,
  saveCaseIndex,
  saveIndex,
  backupIndexes,
  type SaveResult,
  type SaveAllResult,
} from "./persistence/save.js";

export {
  // Load operations
  loadIndexes,
  loadEvidenceIndex,
  loadEntityIndex,
  loadCaseIndex,
  loadIndex,
  initializeIndexes,
  checkIndexesExist,
  verifyIndexes,
  type LoadResult,
  type LoadAllResult,
  type IndexMetadata,
} from "./persistence/load.js";
