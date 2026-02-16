/**
 * @fileoverview Case search index using MiniSearch
 * @module @vero/db/search/indexes/cases
 */

import MiniSearch, { type SearchResult } from "minisearch";
import { z } from "zod";
import {
  CASE_INDEX_CONFIG,
  STOPWORDS,
  tokenize,
} from "../config/search-settings.js";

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

export type CaseStatus = z.infer<typeof CaseStatusEnum>;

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

export type CaseDocumentInput = z.input<typeof CaseDocumentSchema>;
export type CaseDocument = z.output<typeof CaseDocumentSchema>;

export interface CaseSearchResult extends SearchResult {
  id: string;
  title: string;
  status: CaseStatus;
}

export interface CaseSearchOptions {
  status?: CaseStatus;
  tags?: string[];
  fuzzy?: boolean | number;
  prefix?: boolean;
  limit?: number;
  offset?: number;
}

// ============================================================================
// Case Index Instance
// ============================================================================

let caseIndex: MiniSearch<CaseDocument> | null = null;

/**
 * Creates a new case search index
 * @returns MiniSearch instance configured for case documents
 */
export function createCaseIndex(): MiniSearch<CaseDocument> {
  caseIndex = new MiniSearch<CaseDocument>({
    fields: CASE_INDEX_CONFIG.fields,
    storeFields: CASE_INDEX_CONFIG.storeFields,
    idField: CASE_INDEX_CONFIG.idField,
    tokenize: (text: string) => tokenize(text),
    processTerm: (term: string) => {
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
export function getCaseIndex(): MiniSearch<CaseDocument> {
  if (!caseIndex) {
    return createCaseIndex();
  }
  return caseIndex;
}

/**
 * Sets the case index (used when loading from persistence)
 */
export function setCaseIndex(index: MiniSearch<CaseDocument>): void {
  caseIndex = index;
}

/**
 * Adds a single case document to the index
 * @param document - Case document to add
 * @throws {z.ZodError} If document validation fails
 */
export function addCase(document: CaseDocumentInput): void {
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
export function addCaseBatch(documents: CaseDocumentInput[]): void {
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
export function removeCase(documentId: string): boolean {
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
export function updateCase(document: CaseDocumentInput): void {
  removeCase(CaseDocumentSchema.parse(document).id);
  addCase(document);
}

/**
 * Searches the case index
 * @param query - Search query string
 * @param options - Search options including filters
 * @returns Array of search results
 */
export function searchCases(
  query: string,
  options: CaseSearchOptions = {},
): CaseSearchResult[] {
  const index = getCaseIndex();

  if (!query || query.trim().length === 0) {
    return [];
  }

  const searchOptions: Parameters<typeof index.search>[1] = {
    boost: CASE_INDEX_CONFIG.searchOptions.boost,
    fuzzy: options.fuzzy ?? CASE_INDEX_CONFIG.searchOptions.fuzzy,
    prefix: options.prefix ?? CASE_INDEX_CONFIG.searchOptions.prefix,
    combineWith: "OR",
  };

  // Apply filters
  if (options.status || options.tags) {
    searchOptions.filter = (result: SearchResult) => {
      const doc = result as unknown as CaseSearchResult;

      if (options.status && doc.status !== options.status) {
        return false;
      }

      // Tag filtering would require access to full document
      // For now, we rely on the search query itself to match tags
      return true;
    };
  }

  let results = index.search(query, searchOptions) as CaseSearchResult[];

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
export function getCasesByStatus(
  status: CaseStatus,
  limit = 100,
): CaseSearchResult[] {
  const index = getCaseIndex();

  // Search using the status term directly
  const results = index.search(status, {
    fields: ["status"],
    fuzzy: false,
    prefix: false,
    filter: (result: SearchResult) => {
      const doc = result as unknown as CaseSearchResult;
      return doc.status === status;
    },
  }) as CaseSearchResult[];

  return results.slice(0, limit);
}

/**
 * Gets auto-suggestions for case search
 * @param query - Partial query string
 * @param limit - Maximum number of suggestions
 * @returns Array of suggested search terms
 */
export function suggestCases(query: string, limit = 5): string[] {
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
export function getCaseCount(): number {
  return getCaseIndex().documentCount;
}

/**
 * Clears all documents from the case index
 */
export function clearCaseIndex(): void {
  caseIndex = createCaseIndex();
}

/**
 * Exports the case index for serialization
 */
export function exportCaseIndex(): string {
  return JSON.stringify(getCaseIndex());
}

/**
 * Imports the case index from serialized data
 * @param data - JSON string of serialized index
 */
export function importCaseIndex(data: string): void {
  const index = MiniSearch.loadJSON<CaseDocument>(data, {
    fields: CASE_INDEX_CONFIG.fields,
    storeFields: CASE_INDEX_CONFIG.storeFields,
    idField: CASE_INDEX_CONFIG.idField,
    tokenize: (text: string) => tokenize(text),
    processTerm: (term: string) => {
      const normalized = term.toLowerCase();
      if (STOPWORDS.has(normalized)) {
        return null;
      }
      return normalized;
    },
  });

  setCaseIndex(index);
}
