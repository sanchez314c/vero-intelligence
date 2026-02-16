/**
 * @fileoverview Evidence search index using MiniSearch
 * @module @vero/db/search/indexes/evidence
 */

import MiniSearch, { type SearchResult } from "minisearch";
import { z } from "zod";
import {
  EVIDENCE_INDEX_CONFIG,
  STOPWORDS,
  tokenize,
} from "../config/search-settings.js";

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

export type EvidenceDocument = z.infer<typeof EvidenceDocumentSchema>;

export interface EvidenceSearchResult extends SearchResult {
  id: string;
  caseId: string;
  title: string;
  type: string;
}

export interface EvidenceSearchOptions {
  caseId?: string;
  type?: string;
  fuzzy?: boolean | number;
  prefix?: boolean;
  limit?: number;
  offset?: number;
}

// ============================================================================
// Evidence Index Instance
// ============================================================================

let evidenceIndex: MiniSearch<EvidenceDocument> | null = null;

/**
 * Creates a new evidence search index
 * @returns MiniSearch instance configured for evidence documents
 */
export function createEvidenceIndex(): MiniSearch<EvidenceDocument> {
  evidenceIndex = new MiniSearch<EvidenceDocument>({
    fields: EVIDENCE_INDEX_CONFIG.fields,
    storeFields: EVIDENCE_INDEX_CONFIG.storeFields,
    idField: EVIDENCE_INDEX_CONFIG.idField,
    tokenize: (text: string) => tokenize(text),
    processTerm: (term: string) => {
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
export function getEvidenceIndex(): MiniSearch<EvidenceDocument> {
  if (!evidenceIndex) {
    return createEvidenceIndex();
  }
  return evidenceIndex;
}

/**
 * Sets the evidence index (used when loading from persistence)
 */
export function setEvidenceIndex(index: MiniSearch<EvidenceDocument>): void {
  evidenceIndex = index;
}

/**
 * Adds a single evidence document to the index
 * @param document - Evidence document to add
 * @throws {z.ZodError} If document validation fails
 */
export function addEvidence(document: EvidenceDocument): void {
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
export function addEvidenceBatch(documents: EvidenceDocument[]): void {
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
export function removeEvidence(documentId: string): boolean {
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
export function updateEvidence(document: EvidenceDocument): void {
  removeEvidence(document.id);
  addEvidence(document);
}

/**
 * Searches the evidence index
 * @param query - Search query string
 * @param options - Search options including filters
 * @returns Array of search results
 */
export function searchEvidence(
  query: string,
  options: EvidenceSearchOptions = {},
): EvidenceSearchResult[] {
  const index = getEvidenceIndex();

  if (!query || query.trim().length === 0) {
    return [];
  }

  const searchOptions: Parameters<typeof index.search>[1] = {
    boost: EVIDENCE_INDEX_CONFIG.searchOptions.boost,
    fuzzy: options.fuzzy ?? EVIDENCE_INDEX_CONFIG.searchOptions.fuzzy,
    prefix: options.prefix ?? EVIDENCE_INDEX_CONFIG.searchOptions.prefix,
    combineWith: "OR",
  };

  // Apply filters
  if (options.caseId || options.type) {
    searchOptions.filter = (result: SearchResult) => {
      const doc = result as unknown as EvidenceSearchResult;
      if (options.caseId && doc.caseId !== options.caseId) {
        return false;
      }
      if (options.type && doc.type !== options.type) {
        return false;
      }
      return true;
    };
  }

  let results = index.search(query, searchOptions) as EvidenceSearchResult[];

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
export function suggestEvidence(query: string, limit = 5): string[] {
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
export function getEvidenceCount(): number {
  return getEvidenceIndex().documentCount;
}

/**
 * Clears all documents from the evidence index
 */
export function clearEvidenceIndex(): void {
  evidenceIndex = createEvidenceIndex();
}

/**
 * Exports the evidence index for serialization
 */
export function exportEvidenceIndex(): string {
  return JSON.stringify(getEvidenceIndex());
}

/**
 * Imports the evidence index from serialized data
 * @param data - JSON string of serialized index
 */
export function importEvidenceIndex(data: string): void {
  const index = MiniSearch.loadJSON<EvidenceDocument>(data, {
    fields: EVIDENCE_INDEX_CONFIG.fields,
    storeFields: EVIDENCE_INDEX_CONFIG.storeFields,
    idField: EVIDENCE_INDEX_CONFIG.idField,
    tokenize: (text: string) => tokenize(text),
    processTerm: (term: string) => {
      const normalized = term.toLowerCase();
      if (STOPWORDS.has(normalized)) {
        return null;
      }
      return normalized;
    },
  });

  setEvidenceIndex(index);
}
