/**
 * @fileoverview Barrel export for all Search Service DTOs
 * @module @vero/search-service/dto
 */

// Search Query DTOs
export {
  // Enums
  SearchTypeEnum,
  type SearchType,
  SortOrderEnum,
  type SortOrder,
  SortFieldEnum,
  type SortField,

  // Schemas
  DateRangeSchema,
  type DateRange,
  SortOptionSchema,
  type SortOption,
  BaseSearchQuerySchema,
  type BaseSearchQuery,
  UnifiedSearchQuerySchema,
  type UnifiedSearchQuery,
  CaseSearchQuerySchema,
  type CaseSearchQuery,
  EvidenceSearchQuerySchema,
  type EvidenceSearchQuery,
  EntitySearchQuerySchema,
  type EntitySearchQuery,
  SuggestionQuerySchema,
  type SuggestionQuery,

  // Validation functions
  validateUnifiedSearchQuery,
  validateCaseSearchQuery,
  validateEvidenceSearchQuery,
  validateEntitySearchQuery,
  validateSuggestionQuery,

  // Query parsing
  type ParsedSearchQuery,
  type QueryFilterCondition,
  parseAdvancedQuery,
} from "./search-query.dto";

// Search Result DTOs
export {
  // Enums
  SearchResultTypeEnum,
  type SearchResultType,

  // Schemas
  HighlightSchema,
  type Highlight,
  BaseSearchResultSchema,
  type BaseSearchResult,
  CaseSearchResultSchema,
  type CaseSearchResult,
  EvidenceSearchResultSchema,
  type EvidenceSearchResult,
  EntitySearchResultSchema,
  type EntitySearchResult,
  UnifiedSearchResultItemSchema,
  type UnifiedSearchResultItem,
  FacetValueSchema,
  type FacetValue,
  FacetSchema,
  type Facet,
  PaginationSchema,
  type Pagination,
  SearchResponseSchema,
  type SearchResponse,
  CaseSearchResponseSchema,
  type CaseSearchResponse,
  EvidenceSearchResponseSchema,
  type EvidenceSearchResponse,
  EntitySearchResponseSchema,
  type EntitySearchResponse,
  SuggestionItemSchema,
  type SuggestionItem,
  SuggestionResponseSchema,
  type SuggestionResponse,

  // Utility functions
  createPagination,
  createHighlight,
} from "./search-result.dto";

// Index Document DTOs
export {
  // Enums
  IndexOperationEnum,
  type IndexOperation,
  EntityTypeEnum,
  type EntityType,

  // Schemas
  CaseIndexDocumentSchema,
  type CaseIndexDocument,
  EvidenceIndexDocumentSchema,
  type EvidenceIndexDocument,
  EntityIndexDocumentSchema,
  type EntityIndexDocument,
  BatchIndexRequestSchema,
  type BatchIndexRequest,
  ReindexRequestSchema,
  type ReindexRequest,
  IndexStatsSchema,
  type IndexStats,
  AllIndexStatsSchema,
  type AllIndexStats,
  IndexResponseSchema,
  type IndexResponse,
  ReindexResponseSchema,
  type ReindexResponse,

  // Validation functions
  validateCaseIndexDocument,
  validateEvidenceIndexDocument,
  validateEntityIndexDocument,
  validateBatchIndexRequest,
  validateReindexRequest,
} from "./index-document.dto";
