/**
 * @fileoverview MiniSearch Search Manager - manages multiple search indexes
 * @module @vero/db/search/connection
 */
import { type EvidenceDocument, type EvidenceSearchResult, type EvidenceSearchOptions, type EntityDocumentInput, type EntitySearchResult, type EntitySearchOptions, type CaseDocumentInput, type CaseSearchResult, type CaseSearchOptions } from "./indexes/index.js";
import { type ParsedQuery, type PaginatedResults, type FacetResult, type HighlightOptions } from "./utils/search-helpers.js";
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
    evidence: {
        documentCount: number;
        indexSize: number;
    };
    entities: {
        documentCount: number;
        indexSize: number;
    };
    cases: {
        documentCount: number;
        indexSize: number;
    };
    totalDocuments: number;
    lastSaved?: string;
    lastLoaded?: string;
}
/**
 * SearchManager - Central manager for all MiniSearch indexes
 *
 * Provides a unified interface for:
 * - Managing evidence, entity, and case indexes
 * - Unified search across all indexes
 * - Persistence (save/load) operations
 * - Auto-save functionality
 */
export declare class SearchManager {
    private config;
    private initialized;
    private autoSaveTimer;
    private lastSaved?;
    private lastLoaded?;
    private pendingChanges;
    constructor(config?: SearchManagerConfig);
    /**
     * Initializes the search manager, optionally loading persisted indexes
     */
    initialize(): Promise<void>;
    /**
     * Shuts down the search manager, saving indexes if needed
     */
    shutdown(): Promise<void>;
    /**
     * Checks if the manager is initialized
     */
    isInitialized(): boolean;
    /**
     * Adds evidence to the index
     */
    addEvidence(document: EvidenceDocument): void;
    /**
     * Adds multiple evidence documents
     */
    addEvidenceBatch(documents: EvidenceDocument[]): void;
    /**
     * Removes evidence from the index
     */
    removeEvidence(documentId: string): boolean;
    /**
     * Searches the evidence index
     */
    searchEvidence(query: string, options?: EvidenceSearchOptions): EvidenceSearchResult[];
    /**
     * Gets evidence search suggestions
     */
    suggestEvidence(query: string, limit?: number): string[];
    /**
     * Adds an entity to the index
     */
    addEntity(document: EntityDocumentInput): void;
    /**
     * Adds multiple entities
     */
    addEntityBatch(documents: EntityDocumentInput[]): void;
    /**
     * Removes an entity from the index
     */
    removeEntity(documentId: string): boolean;
    /**
     * Searches the entity index
     */
    searchEntities(query: string, options?: EntitySearchOptions): EntitySearchResult[];
    /**
     * Gets entity search suggestions
     */
    suggestEntities(query: string, limit?: number): string[];
    /**
     * Adds a case to the index
     */
    addCase(document: CaseDocumentInput): void;
    /**
     * Adds multiple cases
     */
    addCaseBatch(documents: CaseDocumentInput[]): void;
    /**
     * Removes a case from the index
     */
    removeCase(documentId: string): boolean;
    /**
     * Searches the case index
     */
    searchCases(query: string, options?: CaseSearchOptions): CaseSearchResult[];
    /**
     * Gets case search suggestions
     */
    suggestCases(query: string, limit?: number): string[];
    /**
     * Searches across all indexes simultaneously
     */
    search(query: string, options?: UnifiedSearchOptions): UnifiedSearchResult;
    /**
     * Gets unified search suggestions from all indexes
     */
    suggest(query: string, limit?: number): Map<IndexName, string[]>;
    /**
     * Highlights matching terms in text
     */
    highlightMatches(text: string, matches: string[], options?: HighlightOptions): string;
    /**
     * Extracts facets from search results
     */
    extractFacets<T extends Record<string, unknown>>(results: T[], field: keyof T): FacetResult[];
    /**
     * Paginates search results
     */
    paginateResults<T>(results: T[], page?: number, limit?: number): PaginatedResults<T>;
    /**
     * Clears all indexes
     */
    clearAll(): void;
    /**
     * Clears a specific index
     */
    clearIndex(indexName: IndexName): void;
    /**
     * Gets statistics for all indexes
     */
    getStats(): SearchManagerStats;
    /**
     * Saves all indexes to disk
     */
    save(): Promise<boolean>;
    /**
     * Loads all indexes from disk
     */
    load(): Promise<boolean>;
    /**
     * Creates a backup of all indexes
     */
    backup(): Promise<string | null>;
    /**
     * Re-initializes indexes from disk
     */
    reload(): Promise<boolean>;
    private ensureInitialized;
    private markChanged;
    private scheduleAutoSave;
}
/**
 * Gets the default search manager instance
 */
export declare function getSearchManager(): SearchManager;
/**
 * Creates a new search manager with custom configuration
 */
export declare function createSearchManager(config?: SearchManagerConfig): SearchManager;
/**
 * Initializes the default search manager
 */
export declare function initializeSearchManager(config?: SearchManagerConfig): Promise<SearchManager>;
export { type EvidenceDocument, type EvidenceSearchResult, type EvidenceSearchOptions, type EntityDocumentInput, type EntitySearchResult, type EntitySearchOptions, type CaseDocumentInput, type CaseSearchResult, type CaseSearchOptions, type ParsedQuery, type PaginatedResults, type FacetResult, type HighlightOptions, };
//# sourceMappingURL=connection.d.ts.map