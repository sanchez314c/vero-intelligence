/**
 * @fileoverview Evidence search index using MiniSearch
 * @module @vero/db/search/indexes/evidence
 */
import MiniSearch from "minisearch";
import { z } from "zod";
import { EVIDENCE_INDEX_CONFIG, STOPWORDS, tokenize, } from "../config/search-settings.js";
// ============================================================================
// Evidence Document Schema
// ============================================================================
export const EvidenceDocumentSchema = z.object({
    id: z.string().uuid(),
    caseId: z.string().uuid(),
    title: z.string().min(1),
    description: z.string().optional().default(""),
    extractedText: z.string().optional().default(""),
    type: z.enum([
        "document",
        "image",
        "video",
        "audio",
        "communication",
        "financial",
        "other",
    ]),
});
// ============================================================================
// Evidence Index Instance
// ============================================================================
let evidenceIndex = null;
/**
 * Creates a new evidence search index
 * @returns MiniSearch instance configured for evidence documents
 */
export function createEvidenceIndex() {
    evidenceIndex = new MiniSearch({
        fields: EVIDENCE_INDEX_CONFIG.fields,
        storeFields: EVIDENCE_INDEX_CONFIG.storeFields,
        idField: EVIDENCE_INDEX_CONFIG.idField,
        tokenize: (text) => tokenize(text),
        processTerm: (term) => {
            const normalized = term.toLowerCase();
            if (STOPWORDS.has(normalized)) {
                return null;
            }
            return normalized;
        },
        searchOptions: {
            boost: EVIDENCE_INDEX_CONFIG.searchOptions.boost,
            fuzzy: EVIDENCE_INDEX_CONFIG.searchOptions.fuzzy,
            prefix: EVIDENCE_INDEX_CONFIG.searchOptions.prefix,
        },
    });
    return evidenceIndex;
}
/**
 * Gets the current evidence index, creating one if it doesn't exist
 */
export function getEvidenceIndex() {
    if (!evidenceIndex) {
        return createEvidenceIndex();
    }
    return evidenceIndex;
}
/**
 * Sets the evidence index (used when loading from persistence)
 */
export function setEvidenceIndex(index) {
    evidenceIndex = index;
}
/**
 * Adds a single evidence document to the index
 * @param document - Evidence document to add
 * @throws {z.ZodError} If document validation fails
 */
export function addEvidence(document) {
    const validated = EvidenceDocumentSchema.parse(document);
    const index = getEvidenceIndex();
    // Check if document already exists
    if (index.has(validated.id)) {
        index.discard(validated.id);
    }
    index.add(validated);
}
/**
 * Adds multiple evidence documents to the index
 * @param documents - Array of evidence documents to add
 * @throws {z.ZodError} If any document validation fails
 */
export function addEvidenceBatch(documents) {
    const validated = documents.map((doc) => EvidenceDocumentSchema.parse(doc));
    const index = getEvidenceIndex();
    for (const doc of validated) {
        if (index.has(doc.id)) {
            index.discard(doc.id);
        }
    }
    index.addAll(validated);
}
/**
 * Removes an evidence document from the index
 * @param documentId - ID of the document to remove
 * @returns true if document was removed, false if not found
 */
export function removeEvidence(documentId) {
    const index = getEvidenceIndex();
    if (!index.has(documentId)) {
        return false;
    }
    index.discard(documentId);
    return true;
}
/**
 * Updates an evidence document in the index
 * @param document - Updated evidence document
 */
export function updateEvidence(document) {
    removeEvidence(document.id);
    addEvidence(document);
}
/**
 * Searches the evidence index
 * @param query - Search query string
 * @param options - Search options including filters
 * @returns Array of search results
 */
export function searchEvidence(query, options = {}) {
    const index = getEvidenceIndex();
    if (!query || query.trim().length === 0) {
        return [];
    }
    const searchOptions = {
        boost: EVIDENCE_INDEX_CONFIG.searchOptions.boost,
        fuzzy: options.fuzzy ?? EVIDENCE_INDEX_CONFIG.searchOptions.fuzzy,
        prefix: options.prefix ?? EVIDENCE_INDEX_CONFIG.searchOptions.prefix,
        combineWith: "OR",
    };
    // Apply filters
    if (options.caseId || options.type) {
        searchOptions.filter = (result) => {
            const doc = result;
            if (options.caseId && doc.caseId !== options.caseId) {
                return false;
            }
            if (options.type && doc.type !== options.type) {
                return false;
            }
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
 * Gets auto-suggestions for evidence search
 * @param query - Partial query string
 * @param limit - Maximum number of suggestions
 * @returns Array of suggested search terms
 */
export function suggestEvidence(query, limit = 5) {
    const index = getEvidenceIndex();
    if (!query || query.trim().length < 2) {
        return [];
    }
    const results = index.autoSuggest(query, {
        boost: EVIDENCE_INDEX_CONFIG.searchOptions.boost,
        fuzzy: 0.1,
        prefix: true,
    });
    return results.slice(0, limit).map((r) => r.suggestion);
}
/**
 * Gets the total count of documents in the evidence index
 */
export function getEvidenceCount() {
    return getEvidenceIndex().documentCount;
}
/**
 * Clears all documents from the evidence index
 */
export function clearEvidenceIndex() {
    evidenceIndex = createEvidenceIndex();
}
/**
 * Exports the evidence index for serialization
 */
export function exportEvidenceIndex() {
    return JSON.stringify(getEvidenceIndex());
}
/**
 * Imports the evidence index from serialized data
 * @param data - JSON string of serialized index
 */
export function importEvidenceIndex(data) {
    const index = MiniSearch.loadJSON(data, {
        fields: EVIDENCE_INDEX_CONFIG.fields,
        storeFields: EVIDENCE_INDEX_CONFIG.storeFields,
        idField: EVIDENCE_INDEX_CONFIG.idField,
        tokenize: (text) => tokenize(text),
        processTerm: (term) => {
            const normalized = term.toLowerCase();
            if (STOPWORDS.has(normalized)) {
                return null;
            }
            return normalized;
        },
    });
    setEvidenceIndex(index);
}
//# sourceMappingURL=evidence.index.js.map