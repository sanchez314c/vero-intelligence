/**
 * @fileoverview Save search indexes to JSON files
 * @module @vero/db/search/persistence/save
 */
export interface SaveResult {
    success: boolean;
    path: string;
    error?: string;
}
export interface SaveAllResult {
    success: boolean;
    results: Record<string, SaveResult>;
    timestamp: string;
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
 * Saves the evidence index to a JSON file
 *
 * @param basePath - Base directory for index files (default: SEARCH_INDEX_PATH)
 * @returns Save result with success status
 */
export declare function saveEvidenceIndex(basePath?: string): Promise<SaveResult>;
/**
 * Saves the entity index to a JSON file
 *
 * @param basePath - Base directory for index files (default: SEARCH_INDEX_PATH)
 * @returns Save result with success status
 */
export declare function saveEntityIndex(basePath?: string): Promise<SaveResult>;
/**
 * Saves the case index to a JSON file
 *
 * @param basePath - Base directory for index files (default: SEARCH_INDEX_PATH)
 * @returns Save result with success status
 */
export declare function saveCaseIndex(basePath?: string): Promise<SaveResult>;
/**
 * Saves all indexes to JSON files
 *
 * @param basePath - Base directory for index files (default: SEARCH_INDEX_PATH)
 * @returns Combined save results for all indexes
 */
export declare function saveIndexes(basePath?: string): Promise<SaveAllResult>;
/**
 * Saves a single index by name
 *
 * @param indexName - Name of the index to save
 * @param basePath - Base directory for index files
 * @returns Save result
 */
export declare function saveIndex(indexName: "evidence" | "entities" | "cases", basePath?: string): Promise<SaveResult>;
/**
 * Creates a backup of all indexes before saving new ones
 *
 * @param basePath - Base directory for index files
 * @returns Backup path if successful
 */
export declare function backupIndexes(basePath?: string): Promise<string | null>;
//# sourceMappingURL=save.d.ts.map