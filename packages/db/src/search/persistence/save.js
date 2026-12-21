/**
 * @fileoverview Save search indexes to JSON files
 * @module @vero/db/search/persistence/save
 */
import { writeFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { existsSync } from "node:fs";
import { exportEvidenceIndex, exportEntityIndex, exportCaseIndex, } from "../indexes/index.js";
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
// Save Functions
// ============================================================================
/**
 * Gets the search index path from environment or default
 */
function getIndexPath() {
    return process.env.SEARCH_INDEX_PATH || "./data/search-indexes";
}
/**
 * Ensures the index directory exists
 */
async function ensureIndexDirectory(basePath) {
    if (!existsSync(basePath)) {
        await mkdir(basePath, { recursive: true });
    }
}
/**
 * Saves the evidence index to a JSON file
 *
 * @param basePath - Base directory for index files (default: SEARCH_INDEX_PATH)
 * @returns Save result with success status
 */
export async function saveEvidenceIndex(basePath) {
    const indexPath = basePath || getIndexPath();
    const filePath = join(indexPath, INDEX_FILE_NAMES.evidence);
    try {
        await ensureIndexDirectory(dirname(filePath));
        const data = exportEvidenceIndex();
        await writeFile(filePath, data, "utf-8");
        return {
            success: true,
            path: filePath,
        };
    }
    catch (error) {
        return {
            success: false,
            path: filePath,
            error: error instanceof Error ? error.message : String(error),
        };
    }
}
/**
 * Saves the entity index to a JSON file
 *
 * @param basePath - Base directory for index files (default: SEARCH_INDEX_PATH)
 * @returns Save result with success status
 */
export async function saveEntityIndex(basePath) {
    const indexPath = basePath || getIndexPath();
    const filePath = join(indexPath, INDEX_FILE_NAMES.entities);
    try {
        await ensureIndexDirectory(dirname(filePath));
        const data = exportEntityIndex();
        await writeFile(filePath, data, "utf-8");
        return {
            success: true,
            path: filePath,
        };
    }
    catch (error) {
        return {
            success: false,
            path: filePath,
            error: error instanceof Error ? error.message : String(error),
        };
    }
}
/**
 * Saves the case index to a JSON file
 *
 * @param basePath - Base directory for index files (default: SEARCH_INDEX_PATH)
 * @returns Save result with success status
 */
export async function saveCaseIndex(basePath) {
    const indexPath = basePath || getIndexPath();
    const filePath = join(indexPath, INDEX_FILE_NAMES.cases);
    try {
        await ensureIndexDirectory(dirname(filePath));
        const data = exportCaseIndex();
        await writeFile(filePath, data, "utf-8");
        return {
            success: true,
            path: filePath,
        };
    }
    catch (error) {
        return {
            success: false,
            path: filePath,
            error: error instanceof Error ? error.message : String(error),
        };
    }
}
/**
 * Saves index metadata including version and document counts
 */
async function saveIndexMetadata(basePath, counts) {
    const filePath = join(basePath, INDEX_FILE_NAMES.metadata);
    const now = new Date().toISOString();
    const metadata = {
        version: "1.0.0",
        savedAt: now,
        indexes: [
            {
                name: "evidence",
                documentCount: counts.evidence,
                lastModified: now,
            },
            {
                name: "entities",
                documentCount: counts.entities,
                lastModified: now,
            },
            {
                name: "cases",
                documentCount: counts.cases,
                lastModified: now,
            },
        ],
    };
    try {
        await writeFile(filePath, JSON.stringify(metadata, null, 2), "utf-8");
        return {
            success: true,
            path: filePath,
        };
    }
    catch (error) {
        return {
            success: false,
            path: filePath,
            error: error instanceof Error ? error.message : String(error),
        };
    }
}
/**
 * Saves all indexes to JSON files
 *
 * @param basePath - Base directory for index files (default: SEARCH_INDEX_PATH)
 * @returns Combined save results for all indexes
 */
export async function saveIndexes(basePath) {
    const indexPath = basePath || getIndexPath();
    const timestamp = new Date().toISOString();
    try {
        await ensureIndexDirectory(indexPath);
    }
    catch (error) {
        return {
            success: false,
            results: {
                evidence: {
                    success: false,
                    path: join(indexPath, INDEX_FILE_NAMES.evidence),
                    error: `Failed to create directory: ${error instanceof Error ? error.message : String(error)}`,
                },
                entities: {
                    success: false,
                    path: join(indexPath, INDEX_FILE_NAMES.entities),
                    error: "Skipped due to directory creation failure",
                },
                cases: {
                    success: false,
                    path: join(indexPath, INDEX_FILE_NAMES.cases),
                    error: "Skipped due to directory creation failure",
                },
                metadata: {
                    success: false,
                    path: join(indexPath, INDEX_FILE_NAMES.metadata),
                    error: "Skipped due to directory creation failure",
                },
            },
            timestamp,
        };
    }
    // Save all indexes in parallel
    const [evidenceResult, entityResult, caseResult] = await Promise.all([
        saveEvidenceIndex(indexPath),
        saveEntityIndex(indexPath),
        saveCaseIndex(indexPath),
    ]);
    // Import getters to get document counts
    const { getEvidenceCount, getEntityCount, getCaseCount } = await import("../indexes/index.js");
    // Save metadata
    const metadataResult = await saveIndexMetadata(indexPath, {
        evidence: getEvidenceCount(),
        entities: getEntityCount(),
        cases: getCaseCount(),
    });
    const allSuccess = evidenceResult.success &&
        entityResult.success &&
        caseResult.success &&
        metadataResult.success;
    return {
        success: allSuccess,
        results: {
            evidence: evidenceResult,
            entities: entityResult,
            cases: caseResult,
            metadata: metadataResult,
        },
        timestamp,
    };
}
/**
 * Saves a single index by name
 *
 * @param indexName - Name of the index to save
 * @param basePath - Base directory for index files
 * @returns Save result
 */
export async function saveIndex(indexName, basePath) {
    switch (indexName) {
        case "evidence":
            return saveEvidenceIndex(basePath);
        case "entities":
            return saveEntityIndex(basePath);
        case "cases":
            return saveCaseIndex(basePath);
        default:
            return {
                success: false,
                path: "",
                error: `Unknown index name: ${indexName}`,
            };
    }
}
/**
 * Creates a backup of all indexes before saving new ones
 *
 * @param basePath - Base directory for index files
 * @returns Backup path if successful
 */
export async function backupIndexes(basePath) {
    const indexPath = basePath || getIndexPath();
    const backupPath = `${indexPath}.backup.${Date.now()}`;
    try {
        const { cp } = await import("node:fs/promises");
        if (existsSync(indexPath)) {
            await cp(indexPath, backupPath, { recursive: true });
            return backupPath;
        }
        return null;
    }
    catch {
        return null;
    }
}
//# sourceMappingURL=save.js.map