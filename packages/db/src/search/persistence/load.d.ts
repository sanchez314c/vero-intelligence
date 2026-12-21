/**
 * @fileoverview Load search indexes from JSON files
 * @module @vero/db/search/persistence/load
 */
export interface LoadResult {
    success: boolean;
    path: string;
    documentCount?: number;
    error?: string;
    createdEmpty?: boolean;
}
export interface LoadAllResult {
    success: boolean;
    results: Record<string, LoadResult>;
    timestamp: string;
    metadata?: IndexMetadata;
}
export interface IndexMetadata {
    version: string;
    savedAt: string;
    indexes: {
        name: string;
        documentCount: number;
        lastModified: string;
    }[];
}
/**
 * Loads the evidence index from a JSON file
 *
 * @param basePath - Base directory for index files (default: SEARCH_INDEX_PATH)
 * @returns Load result with success status
 */
export declare function loadEvidenceIndex(basePath?: string): Promise<LoadResult>;
/**
 * Loads the entity index from a JSON file
 *
 * @param basePath - Base directory for index files (default: SEARCH_INDEX_PATH)
 * @returns Load result with success status
 */
export declare function loadEntityIndex(basePath?: string): Promise<LoadResult>;
/**
 * Loads the case index from a JSON file
 *
 * @param basePath - Base directory for index files (default: SEARCH_INDEX_PATH)
 * @returns Load result with success status
 */
export declare function loadCaseIndex(basePath?: string): Promise<LoadResult>;
/**
 * Loads all indexes from JSON files
 *
 * @param basePath - Base directory for index files (default: SEARCH_INDEX_PATH)
 * @returns Combined load results for all indexes
 */
export declare function loadIndexes(basePath?: string): Promise<LoadAllResult>;
/**
 * Loads a single index by name
 *
 * @param indexName - Name of the index to load
 * @param basePath - Base directory for index files
 * @returns Load result
 */
export declare function loadIndex(indexName: "evidence" | "entities" | "cases", basePath?: string): Promise<LoadResult>;
/**
 * Initializes all indexes, loading from disk if available or creating empty ones
 *
 * @param basePath - Base directory for index files
 * @returns Load results
 */
export declare function initializeIndexes(basePath?: string): Promise<LoadAllResult>;
/**
 * Checks if persisted indexes exist
 *
 * @param basePath - Base directory for index files
 * @returns Object indicating which indexes exist
 */
export declare function checkIndexesExist(basePath?: string): Promise<Record<string, boolean>>;
/**
 * Verifies index integrity by loading and checking document counts
 *
 * @param basePath - Base directory for index files
 * @returns Verification results
 */
export declare function verifyIndexes(basePath?: string): Promise<{
    valid: boolean;
    issues: string[];
}>;
//# sourceMappingURL=load.d.ts.map