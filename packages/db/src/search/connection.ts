/**
 * @fileoverview MiniSearch Search Manager - manages multiple search indexes
 * @module @vero/db/search/connection
 */

import {
  // Evidence index
  createEvidenceIndex,
  getEvidenceIndex,
  addEvidence,
  addEvidenceBatch,
  removeEvidence,
  searchEvidence,
  suggestEvidence,
  getEvidenceCount,
  clearEvidenceIndex,
  type EvidenceDocument,
  type EvidenceSearchResult,
  type EvidenceSearchOptions,

  // Entity index
  createEntityIndex,
  getEntityIndex,
  addEntity,
  addEntityBatch,
  removeEntity,
  searchEntities,
  suggestEntities,
  getEntityCount,
  clearEntityIndex,
  type EntityDocumentInput,
  type EntitySearchResult,
  type EntitySearchOptions,

  // Case index
  createCaseIndex,
  getCaseIndex,
  addCase,
  addCaseBatch,
  removeCase,
  searchCases,
  suggestCases,
  getCaseCount,
  clearCaseIndex,
  type CaseDocumentInput,
  type CaseSearchResult,
  type CaseSearchOptions,
} from "./indexes/index.js";

import { saveIndexes, backupIndexes } from "./persistence/save.js";
import {
  loadIndexes,
  initializeIndexes,
  checkIndexesExist,
} from "./persistence/load.js";
import {
  parseQuery,
  buildQuery,
  highlightMatches,
  extractFacets,
  paginateResults,
  type ParsedQuery,
  type PaginatedResults,
  type FacetResult,
  type HighlightOptions,
} from "./utils/search-helpers.js";

// ============================================================================
// Search Manager Types
// ============================================================================

export type IndexName = "evidence" | "entities" | "cases";

export interface SearchManagerConfig {
  /** Base path for persisted indexes (default: SEARCH_INDEX_PATH env or ./data/search-indexes) */
  indexPath?: string;
  /** Whether to auto-load indexes on initialization */
  autoLoad?: boolean;
  /** Whether to auto-save indexes on changes */
  autoSave?: boolean;
  /** Debounce time in ms for auto-save (default: 5000) */
  autoSaveDebounce?: number;
}

export interface UnifiedSearchOptions {
  /** Indexes to search (default: all) */
  indexes?: IndexName[];
  /** Maximum results per index */
  limit?: number;
  /** Pagination offset */
  offset?: number;
  /** Fuzzy matching threshold */
  fuzzy?: boolean | number;
  /** Enable prefix search */
  prefix?: boolean;
}

export interface UnifiedSearchResult {
  evidence: EvidenceSearchResult[];
  entities: EntitySearchResult[];
  cases: CaseSearchResult[];
  total: number;
  query: ParsedQuery;
}

export interface SearchManagerStats {
  evidence: { documentCount: number; indexSize: number };
  entities: { documentCount: number; indexSize: number };
  cases: { documentCount: number; indexSize: number };
  totalDocuments: number;
  lastSaved?: string;
  lastLoaded?: string;
}

// ============================================================================
// Search Manager Class
// ============================================================================

/**
 * SearchManager - Central manager for all MiniSearch indexes
 *
 * Provides a unified interface for:
 * - Managing evidence, entity, and case indexes
 * - Unified search across all indexes
 * - Persistence (save/load) operations
 * - Auto-save functionality
 */
export class SearchManager {
  private config: Required<SearchManagerConfig>;
  private initialized = false;
  private autoSaveTimer: ReturnType<typeof setTimeout> | null = null;
  private lastSaved?: string;
  private lastLoaded?: string;
  private pendingChanges = false;

  constructor(config: SearchManagerConfig = {}) {
    this.config = {
      indexPath:
        config.indexPath ||
        process.env.SEARCH_INDEX_PATH ||
        "./data/search-indexes",
      autoLoad: config.autoLoad ?? true,
      autoSave: config.autoSave ?? false,
      autoSaveDebounce: config.autoSaveDebounce ?? 5000,
    };
  }

  // ==========================================================================
  // Lifecycle Methods
  // ==========================================================================

  /**
   * Initializes the search manager, optionally loading persisted indexes
   */
  async initialize(): Promise<void> {
    if (this.initialized) {
      return;
    }

    // Create fresh indexes
    createEvidenceIndex();
    createEntityIndex();
    createCaseIndex();

    // Load from disk if auto-load is enabled
    if (this.config.autoLoad) {
      const existStatus = await checkIndexesExist(this.config.indexPath);
      const hasAnyIndexes = Object.values(existStatus).some(Boolean);

      if (hasAnyIndexes) {
        const loadResult = await loadIndexes(this.config.indexPath);
        this.lastLoaded = loadResult.timestamp;
      }
    }

    this.initialized = true;
  }

  /**
   * Shuts down the search manager, saving indexes if needed
   */
  async shutdown(): Promise<void> {
    if (this.autoSaveTimer) {
      clearTimeout(this.autoSaveTimer);
      this.autoSaveTimer = null;
    }

    if (this.pendingChanges && this.config.autoSave) {
      await this.save();
    }

    this.initialized = false;
  }

  /**
   * Checks if the manager is initialized
   */
  isInitialized(): boolean {
    return this.initialized;
  }

  // ==========================================================================
  // Evidence Operations
  // ==========================================================================

  /**
   * Adds evidence to the index
   */
  addEvidence(document: EvidenceDocument): void {
    this.ensureInitialized();
    addEvidence(document);
    this.markChanged();
  }

  /**
   * Adds multiple evidence documents
   */
  addEvidenceBatch(documents: EvidenceDocument[]): void {
    this.ensureInitialized();
    addEvidenceBatch(documents);
    this.markChanged();
  }

  /**
   * Removes evidence from the index
   */
  removeEvidence(documentId: string): boolean {
    this.ensureInitialized();
    const result = removeEvidence(documentId);
    if (result) {
      this.markChanged();
    }
    return result;
  }

  /**
   * Searches the evidence index
   */
  searchEvidence(
    query: string,
    options?: EvidenceSearchOptions,
  ): EvidenceSearchResult[] {
    this.ensureInitialized();
    return searchEvidence(query, options);
  }

  /**
   * Gets evidence search suggestions
   */
  suggestEvidence(query: string, limit?: number): string[] {
    this.ensureInitialized();
    return suggestEvidence(query, limit);
  }

  // ==========================================================================
  // Entity Operations
  // ==========================================================================

  /**
   * Adds an entity to the index
   */
  addEntity(document: EntityDocumentInput): void {
    this.ensureInitialized();
    addEntity(document);
    this.markChanged();
  }

  /**
   * Adds multiple entities
   */
  addEntityBatch(documents: EntityDocumentInput[]): void {
    this.ensureInitialized();
    addEntityBatch(documents);
    this.markChanged();
  }

  /**
   * Removes an entity from the index
   */
  removeEntity(documentId: string): boolean {
    this.ensureInitialized();
    const result = removeEntity(documentId);
    if (result) {
      this.markChanged();
    }
    return result;
  }

  /**
   * Searches the entity index
   */
  searchEntities(
    query: string,
    options?: EntitySearchOptions,
  ): EntitySearchResult[] {
    this.ensureInitialized();
    return searchEntities(query, options);
  }

  /**
   * Gets entity search suggestions
   */
  suggestEntities(query: string, limit?: number): string[] {
    this.ensureInitialized();
    return suggestEntities(query, limit);
  }

  // ==========================================================================
  // Case Operations
  // ==========================================================================

  /**
   * Adds a case to the index
   */
  addCase(document: CaseDocumentInput): void {
    this.ensureInitialized();
    addCase(document);
    this.markChanged();
  }

  /**
   * Adds multiple cases
   */
  addCaseBatch(documents: CaseDocumentInput[]): void {
    this.ensureInitialized();
    addCaseBatch(documents);
    this.markChanged();
  }

  /**
   * Removes a case from the index
   */
  removeCase(documentId: string): boolean {
    this.ensureInitialized();
    const result = removeCase(documentId);
    if (result) {
      this.markChanged();
    }
    return result;
  }

  /**
   * Searches the case index
   */
  searchCases(query: string, options?: CaseSearchOptions): CaseSearchResult[] {
    this.ensureInitialized();
    return searchCases(query, options);
  }

  /**
   * Gets case search suggestions
   */
  suggestCases(query: string, limit?: number): string[] {
    this.ensureInitialized();
    return suggestCases(query, limit);
  }

  // ==========================================================================
  // Unified Search Operations
  // ==========================================================================

  /**
   * Searches across all indexes simultaneously
   */
  search(
    query: string,
    options: UnifiedSearchOptions = {},
  ): UnifiedSearchResult {
    this.ensureInitialized();

    const parsed = parseQuery(query);
    const processedQuery = buildQuery(parsed.text);
    const indexes = options.indexes || ["evidence", "entities", "cases"];

    const result: UnifiedSearchResult = {
      evidence: [],
      entities: [],
      cases: [],
      total: 0,
      query: parsed,
    };

    if (indexes.includes("evidence")) {
      result.evidence = this.searchEvidence(processedQuery, {
        fuzzy: options.fuzzy,
        prefix: options.prefix,
        limit: options.limit,
        offset: options.offset,
      });
    }

    if (indexes.includes("entities")) {
      result.entities = this.searchEntities(processedQuery, {
        fuzzy: options.fuzzy,
        prefix: options.prefix,
        limit: options.limit,
        offset: options.offset,
      });
    }

    if (indexes.includes("cases")) {
      result.cases = this.searchCases(processedQuery, {
        fuzzy: options.fuzzy,
        prefix: options.prefix,
        limit: options.limit,
        offset: options.offset,
      });
    }

    result.total =
      result.evidence.length + result.entities.length + result.cases.length;

    return result;
  }

  /**
   * Gets unified search suggestions from all indexes
   */
  suggest(query: string, limit = 5): Map<IndexName, string[]> {
    this.ensureInitialized();

    const suggestions = new Map<IndexName, string[]>();
    suggestions.set("evidence", this.suggestEvidence(query, limit));
    suggestions.set("entities", this.suggestEntities(query, limit));
    suggestions.set("cases", this.suggestCases(query, limit));

    return suggestions;
  }

  // ==========================================================================
  // Utility Methods
  // ==========================================================================

  /**
   * Highlights matching terms in text
   */
  highlightMatches(
    text: string,
    matches: string[],
    options?: HighlightOptions,
  ): string {
    return highlightMatches(text, matches, options);
  }

  /**
   * Extracts facets from search results
   */
  extractFacets<T extends Record<string, unknown>>(
    results: T[],
    field: keyof T,
  ): FacetResult[] {
    return extractFacets(results, field);
  }

  /**
   * Paginates search results
   */
  paginateResults<T>(
    results: T[],
    page?: number,
    limit?: number,
  ): PaginatedResults<T> {
    return paginateResults(results, page, limit);
  }

  // ==========================================================================
  // Index Management
  // ==========================================================================

  /**
   * Clears all indexes
   */
  clearAll(): void {
    this.ensureInitialized();
    clearEvidenceIndex();
    clearEntityIndex();
    clearCaseIndex();
    this.markChanged();
  }

  /**
   * Clears a specific index
   */
  clearIndex(indexName: IndexName): void {
    this.ensureInitialized();
    switch (indexName) {
      case "evidence":
        clearEvidenceIndex();
        break;
      case "entities":
        clearEntityIndex();
        break;
      case "cases":
        clearCaseIndex();
        break;
    }
    this.markChanged();
  }

  /**
   * Gets statistics for all indexes
   */
  getStats(): SearchManagerStats {
    this.ensureInitialized();

    const evidenceCount = getEvidenceCount();
    const entityCount = getEntityCount();
    const caseCount = getCaseCount();

    // Estimate index sizes (rough approximation)
    const evidenceSize = JSON.stringify(getEvidenceIndex()).length;
    const entitySize = JSON.stringify(getEntityIndex()).length;
    const caseSize = JSON.stringify(getCaseIndex()).length;

    return {
      evidence: { documentCount: evidenceCount, indexSize: evidenceSize },
      entities: { documentCount: entityCount, indexSize: entitySize },
      cases: { documentCount: caseCount, indexSize: caseSize },
      totalDocuments: evidenceCount + entityCount + caseCount,
      lastSaved: this.lastSaved,
      lastLoaded: this.lastLoaded,
    };
  }

  // ==========================================================================
  // Persistence Operations
  // ==========================================================================

  /**
   * Saves all indexes to disk
   */
  async save(): Promise<boolean> {
    this.ensureInitialized();

    const result = await saveIndexes(this.config.indexPath);
    if (result.success) {
      this.lastSaved = result.timestamp;
      this.pendingChanges = false;
    }

    return result.success;
  }

  /**
   * Loads all indexes from disk
   */
  async load(): Promise<boolean> {
    const result = await loadIndexes(this.config.indexPath);
    if (result.success) {
      this.lastLoaded = result.timestamp;
      this.pendingChanges = false;
    }

    return result.success;
  }

  /**
   * Creates a backup of all indexes
   */
  async backup(): Promise<string | null> {
    return backupIndexes(this.config.indexPath);
  }

  /**
   * Re-initializes indexes from disk
   */
  async reload(): Promise<boolean> {
    this.initialized = false;
    clearEvidenceIndex();
    clearEntityIndex();
    clearCaseIndex();

    const result = await initializeIndexes(this.config.indexPath);
    this.initialized = true;
    this.lastLoaded = result.timestamp;
    this.pendingChanges = false;

    return result.success;
  }

  // ==========================================================================
  // Private Methods
  // ==========================================================================

  private ensureInitialized(): void {
    if (!this.initialized) {
      throw new Error(
        "SearchManager not initialized. Call initialize() first.",
      );
    }
  }

  private markChanged(): void {
    this.pendingChanges = true;

    if (this.config.autoSave) {
      this.scheduleAutoSave();
    }
  }

  private scheduleAutoSave(): void {
    if (this.autoSaveTimer) {
      clearTimeout(this.autoSaveTimer);
    }

    this.autoSaveTimer = setTimeout(() => {
      this.save().catch(() => {
        // Log error in production
      });
    }, this.config.autoSaveDebounce);
  }
}

// ============================================================================
// Singleton Instance
// ============================================================================

let defaultManager: SearchManager | null = null;

/**
 * Gets the default search manager instance
 */
export function getSearchManager(): SearchManager {
  if (!defaultManager) {
    defaultManager = new SearchManager();
  }
  return defaultManager;
}

/**
 * Creates a new search manager with custom configuration
 */
export function createSearchManager(
  config?: SearchManagerConfig,
): SearchManager {
  return new SearchManager(config);
}

/**
 * Initializes the default search manager
 */
export async function initializeSearchManager(
  config?: SearchManagerConfig,
): Promise<SearchManager> {
  if (config) {
    defaultManager = new SearchManager(config);
  }
  const manager = getSearchManager();
  await manager.initialize();
  return manager;
}

// ============================================================================
// Exports
// ============================================================================

export {
  // Re-export types from indexes
  type EvidenceDocument,
  type EvidenceSearchResult,
  type EvidenceSearchOptions,
  type EntityDocumentInput,
  type EntitySearchResult,
  type EntitySearchOptions,
  type CaseDocumentInput,
  type CaseSearchResult,
  type CaseSearchOptions,
  // Re-export utility types
  type ParsedQuery,
  type PaginatedResults,
  type FacetResult,
  type HighlightOptions,
};
