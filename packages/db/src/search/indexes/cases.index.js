/**
 * @fileoverview Case search index using MiniSearch
 * @module @vero/db/search/indexes/cases
 */
import MiniSearch from "minisearch";
import { z } from "zod";
import { CASE_INDEX_CONFIG, STOPWORDS, tokenize, } from "../config/search-settings.js";
// ============================================================================
// Case Document Schema
// ============================================================================
export const CaseStatusEnum = z.enum([
    "active",
    "pending",
    "closed",
    "archived",
    "review",
]);
export const CaseDocumentSchema = z.object({
    id: z.string().uuid(),
    title: z.string().min(1),
    description: z.string().optional().default(""),
    tags: z
        .union([z.string(), z.array(z.string())])
        .transform((val) => {
        if (Array.isArray(val)) {
            return val.join(" ");
        }
        return val;
    })
        .optional()
        .default(""),
    status: CaseStatusEnum,
});
// ============================================================================
// Case Index Instance
// ============================================================================
let caseIndex = null;
/**
 * Creates a new case search index
 * @returns MiniSearch instance configured for case documents
 */
export function createCaseIndex() {
    caseIndex = new MiniSearch({
        fields: CASE_INDEX_CONFIG.fields,
        storeFields: CASE_INDEX_CONFIG.storeFields,
        idField: CASE_INDEX_CONFIG.idField,
        tokenize: (text) => tokenize(text),
        processTerm: (term) => {
            const normalized = term.toLowerCase();
            if (STOPWORDS.has(normalized)) {
                return null;
            }
            return normalized;
        },
        searchOptions: {
            boost: CASE_INDEX_CONFIG.searchOptions.boost,
            fuzzy: CASE_INDEX_CONFIG.searchOptions.fuzzy,
            prefix: CASE_INDEX_CONFIG.searchOptions.prefix,
        },
    });
    return caseIndex;
}
/**
 * Gets the current case index, creating one if it doesn't exist
 */
export function getCaseIndex() {
    if (!caseIndex) {
        return createCaseIndex();
    }
    return caseIndex;
}
/**
 * Sets the case index (used when loading from persistence)
 */
export function setCaseIndex(index) {
    caseIndex = index;
}
/**
 * Adds a single case document to the index
 * @param document - Case document to add
 * @throws {z.ZodError} If document validation fails
 */
export function addCase(document) {
    const validated = CaseDocumentSchema.parse(document);
    const index = getCaseIndex();
    // Check if document already exists
    if (index.has(validated.id)) {
        index.discard(validated.id);
    }
    index.add(validated);
}
/**
 * Adds multiple case documents to the index
 * @param documents - Array of case documents to add
 * @throws {z.ZodError} If any document validation fails
 */
export function addCaseBatch(documents) {
    const validated = documents.map((doc) => CaseDocumentSchema.parse(doc));
    const index = getCaseIndex();
    for (const doc of validated) {
        if (index.has(doc.id)) {
            index.discard(doc.id);
        }
    }
    index.addAll(validated);
}
/**
 * Removes a case document from the index
 * @param documentId - ID of the document to remove
 * @returns true if document was removed, false if not found
 */
export function removeCase(documentId) {
    const index = getCaseIndex();
    if (!index.has(documentId)) {
        return false;
    }
    index.discard(documentId);
    return true;
}
/**
 * Updates a case document in the index
 * @param document - Updated case document
 */
export function updateCase(document) {
    removeCase(CaseDocumentSchema.parse(document).id);
    addCase(document);
}
/**
 * Searches the case index
 * @param query - Search query string
 * @param options - Search options including filters
 * @returns Array of search results
 */
export function searchCases(query, options = {}) {
    const index = getCaseIndex();
    if (!query || query.trim().length === 0) {
        return [];
    }
    const searchOptions = {
        boost: CASE_INDEX_CONFIG.searchOptions.boost,
        fuzzy: options.fuzzy ?? CASE_INDEX_CONFIG.searchOptions.fuzzy,
        prefix: options.prefix ?? CASE_INDEX_CONFIG.searchOptions.prefix,
        combineWith: "OR",
    };
    // Apply filters
    if (options.status || options.tags) {
        searchOptions.filter = (result) => {
            const doc = result;
            if (options.status && doc.status !== options.status) {
                return false;
            }
            // Tag filtering would require access to full document
            // For now, we rely on the search query itself to match tags
            return true;
        };
    }
    let results = index.search(query, searchOptions);
    // Apply pagination
    if (options.offset !== undefined || options.limit !== undefined) {
        const offset = options.offset ?? 0;
        const limit = options.limit ?? 20;
        results = results.slice(offset, offset + limit);
    }
    return results;
}
/**
 * Gets cases by status
 * @param status - Case status to filter by
 * @param limit - Maximum number of results
 */
export function getCasesByStatus(status, limit = 100) {
    const index = getCaseIndex();
    // Search using the status term directly
    const results = index.search(status, {
        fields: ["status"],
        fuzzy: false,
        prefix: false,
        filter: (result) => {
            const doc = result;
            return doc.status === status;
        },
    });
    return results.slice(0, limit);
}
/**
 * Gets auto-suggestions for case search
 * @param query - Partial query string
 * @param limit - Maximum number of suggestions
 * @returns Array of suggested search terms
 */
export function suggestCases(query, limit = 5) {
    const index = getCaseIndex();
    if (!query || query.trim().length < 2) {
        return [];
    }
    const results = index.autoSuggest(query, {
        boost: CASE_INDEX_CONFIG.searchOptions.boost,
        fuzzy: 0.1,
        prefix: true,
    });
    return results.slice(0, limit).map((r) => r.suggestion);
}
/**
 * Gets the total count of documents in the case index
 */
export function getCaseCount() {
    return getCaseIndex().documentCount;
}
/**
 * Clears all documents from the case index
 */
export function clearCaseIndex() {
    caseIndex = createCaseIndex();
}
/**
 * Exports the case index for serialization
 */
export function exportCaseIndex() {
    return JSON.stringify(getCaseIndex());
}
/**
 * Imports the case index from serialized data
 * @param data - JSON string of serialized index
 */
export function importCaseIndex(data) {
    const index = MiniSearch.loadJSON(data, {
        fields: CASE_INDEX_CONFIG.fields,
        storeFields: CASE_INDEX_CONFIG.storeFields,
        idField: CASE_INDEX_CONFIG.idField,
        tokenize: (text) => tokenize(text),
        processTerm: (term) => {
            const normalized = term.toLowerCase();
            if (STOPWORDS.has(normalized)) {
                return null;
            }
            return normalized;
        },
    });
    setCaseIndex(index);
}
//# sourceMappingURL=cases.index.js.map