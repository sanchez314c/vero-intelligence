/**
 * @fileoverview Load search indexes from JSON files
 * @module @vero/db/search/persistence/load
 */
import { readFile, access } from "node:fs/promises";
import { join } from "node:path";
import { constants } from "node:fs";
import { importEvidenceIndex, importEntityIndex, importCaseIndex, createEvidenceIndex, createEntityIndex, createCaseIndex, } from "../indexes/index.js";
// ============================================================================
// Configuration
// ============================================================================
const INDEX_FILE_NAMES = {
    evidence: "evidence.index.json",
    entities: "entities.index.json",
    cases: "cases.index.json",
    metadata: "indexes.meta.json",
};
// ============================================================================
// Utility Functions
// ============================================================================
/**
 * Gets the search index path from environment or default
 */
function getIndexPath() {
    return process.env.SEARCH_INDEX_PATH || "./data/search-indexes";
}
/**
 * Checks if a file exists and is readable
 */
async function fileExists(filePath) {
    try {
        await access(filePath, constants.R_OK);
        return true;
    }
    catch {
        return false;
    }
}
/**
 * Reads JSON file content
 */
async function readJsonFile(filePath) {
    try {
        return await readFile(filePath, "utf-8");
    }
    catch {
        return null;
    }
}
// ============================================================================
// Load Functions
// ============================================================================
/**
 * Loads the evidence index from a JSON file
 *
 * @param basePath - Base directory for index files (default: SEARCH_INDEX_PATH)
 * @returns Load result with success status
 */
export async function loadEvidenceIndex(basePath) {
    const indexPath = basePath || getIndexPath();
    const filePath = join(indexPath, INDEX_FILE_NAMES.evidence);
    try {
        const exists = await fileExists(filePath);
        if (!exists) {
            // Create empty index if file doesn't exist
            createEvidenceIndex();
            return {
                success: true,
                path: filePath,
                documentCount: 0,
                createdEmpty: true,
            };
        }
        const data = await readJsonFile(filePath);
        if (!data) {
            createEvidenceIndex();
            return {
                success: true,
                path: filePath,
                documentCount: 0,
                createdEmpty: true,
                error: "File was empty, created new index",
            };
        }
        importEvidenceIndex(data);
        // Get document count after import
        const { getEvidenceCount } = await import("../indexes/index.js");
        const documentCount = getEvidenceCount();
        return {
            success: true,
            path: filePath,
            documentCount,
        };
    }
    catch (error) {
        // On error, create a fresh empty index
        createEvidenceIndex();
        return {
            success: false,
            path: filePath,
            documentCount: 0,
            createdEmpty: true,
            error: error instanceof Error ? error.message : String(error),
        };
    }
}
/**
 * Loads the entity index from a JSON file
 *
 * @param basePath - Base directory for index files (default: SEARCH_INDEX_PATH)
 * @returns Load result with success status
 */
export async function loadEntityIndex(basePath) {
    const indexPath = basePath || getIndexPath();
    const filePath = join(indexPath, INDEX_FILE_NAMES.entities);
    try {
        const exists = await fileExists(filePath);
        if (!exists) {
            createEntityIndex();
            return {
                success: true,
                path: filePath,
                documentCount: 0,
                createdEmpty: true,
            };
        }
        const data = await readJsonFile(filePath);
        if (!data) {
            createEntityIndex();
            return {
                success: true,
                path: filePath,
                documentCount: 0,
                createdEmpty: true,
                error: "File was empty, created new index",
            };
        }
        importEntityIndex(data);
        const { getEntityCount } = await import("../indexes/index.js");
        const documentCount = getEntityCount();
        return {
            success: true,
            path: filePath,
            documentCount,
        };
    }
    catch (error) {
        createEntityIndex();
        return {
            success: false,
            path: filePath,
            documentCount: 0,
            createdEmpty: true,
            error: error instanceof Error ? error.message : String(error),
        };
    }
}
/**
 * Loads the case index from a JSON file
 *
 * @param basePath - Base directory for index files (default: SEARCH_INDEX_PATH)
 * @returns Load result with success status
 */
export async function loadCaseIndex(basePath) {
    const indexPath = basePath || getIndexPath();
    const filePath = join(indexPath, INDEX_FILE_NAMES.cases);
    try {
        const exists = await fileExists(filePath);
        if (!exists) {
            createCaseIndex();
            return {
                success: true,
                path: filePath,
                documentCount: 0,
                createdEmpty: true,
            };
        }
        const data = await readJsonFile(filePath);
        if (!data) {
            createCaseIndex();
            return {
                success: true,
                path: filePath,
                documentCount: 0,
                createdEmpty: true,
                error: "File was empty, created new index",
            };
        }
        importCaseIndex(data);
        const { getCaseCount } = await import("../indexes/index.js");
        const documentCount = getCaseCount();
        return {
            success: true,
            path: filePath,
            documentCount,
        };
    }
    catch (error) {
        createCaseIndex();
        return {
            success: false,
            path: filePath,
            documentCount: 0,
            createdEmpty: true,
            error: error instanceof Error ? error.message : String(error),
        };
    }
}
/**
 * Loads index metadata if available
 */
async function loadIndexMetadata(basePath) {
    const filePath = join(basePath, INDEX_FILE_NAMES.metadata);
    try {
        const exists = await fileExists(filePath);
        if (!exists) {
            return null;
        }
        const data = await readJsonFile(filePath);
        if (!data) {
            return null;
        }
        return JSON.parse(data);
    }
    catch {
        return null;
    }
}
/**
 * Loads all indexes from JSON files
 *
 * @param basePath - Base directory for index files (default: SEARCH_INDEX_PATH)
 * @returns Combined load results for all indexes
 */
export async function loadIndexes(basePath) {
    const indexPath = basePath || getIndexPath();
    const timestamp = new Date().toISOString();
    // Load all indexes in parallel
    const [evidenceResult, entityResult, caseResult, metadata] = await Promise.all([
        loadEvidenceIndex(indexPath),
        loadEntityIndex(indexPath),
        loadCaseIndex(indexPath),
        loadIndexMetadata(indexPath),
    ]);
    const allSuccess = evidenceResult.success && entityResult.success && caseResult.success;
    return {
        success: allSuccess,
        results: {
            evidence: evidenceResult,
            entities: entityResult,
            cases: caseResult,
        },
        timestamp,
        metadata: metadata || undefined,
    };
}
/**
 * Loads a single index by name
 *
 * @param indexName - Name of the index to load
 * @param basePath - Base directory for index files
 * @returns Load result
 */
export async function loadIndex(indexName, basePath) {
    switch (indexName) {
        case "evidence":
            return loadEvidenceIndex(basePath);
        case "entities":
            return loadEntityIndex(basePath);
        case "cases":
            return loadCaseIndex(basePath);
        default:
            return {
                success: false,
                path: "",
                error: `Unknown index name: ${indexName}`,
            };
    }
}
/**
 * Initializes all indexes, loading from disk if available or creating empty ones
 *
 * @param basePath - Base directory for index files
 * @returns Load results
 */
export async function initializeIndexes(basePath) {
    return loadIndexes(basePath);
}
/**
 * Checks if persisted indexes exist
 *
 * @param basePath - Base directory for index files
 * @returns Object indicating which indexes exist
 */
export async function checkIndexesExist(basePath) {
    const indexPath = basePath || getIndexPath();
    const [evidenceExists, entitiesExists, casesExists] = await Promise.all([
        fileExists(join(indexPath, INDEX_FILE_NAMES.evidence)),
        fileExists(join(indexPath, INDEX_FILE_NAMES.entities)),
        fileExists(join(indexPath, INDEX_FILE_NAMES.cases)),
    ]);
    return {
        evidence: evidenceExists,
        entities: entitiesExists,
        cases: casesExists,
    };
}
/**
 * Verifies index integrity by loading and checking document counts
 *
 * @param basePath - Base directory for index files
 * @returns Verification results
 */
export async function verifyIndexes(basePath) {
    const indexPath = basePath || getIndexPath();
    const issues = [];
    const metadata = await loadIndexMetadata(indexPath);
    if (!metadata) {
        issues.push("No metadata file found");
        return { valid: issues.length === 0, issues };
    }
    const results = await loadIndexes(indexPath);
    for (const indexInfo of metadata.indexes) {
        const result = results.results[indexInfo.name];
        if (!result) {
            issues.push(`Index ${indexInfo.name} not found in load results`);
            continue;
        }
        if (!result.success && !result.createdEmpty) {
            issues.push(`Failed to load ${indexInfo.name}: ${result.error}`);
        }
        if (result.documentCount !== undefined &&
            result.documentCount !== indexInfo.documentCount &&
            !result.createdEmpty) {
            issues.push(`Document count mismatch for ${indexInfo.name}: expected ${indexInfo.documentCount}, got ${result.documentCount}`);
        }
    }
    return {
        valid: issues.length === 0,
        issues,
    };
}
//# sourceMappingURL=load.js.map