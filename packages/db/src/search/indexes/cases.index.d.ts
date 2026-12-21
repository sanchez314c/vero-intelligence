/**
 * @fileoverview Case search index using MiniSearch
 * @module @vero/db/search/indexes/cases
 */
import MiniSearch, { type SearchResult } from "minisearch";
import { z } from "zod";
export declare const CaseStatusEnum: z.ZodEnum<["active", "pending", "closed", "archived", "review"]>;
export type CaseStatus = z.infer<typeof CaseStatusEnum>;
export declare const CaseDocumentSchema: z.ZodObject<{
    id: z.ZodString;
    title: z.ZodString;
    description: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    tags: z.ZodDefault<z.ZodOptional<z.ZodEffects<z.ZodUnion<[z.ZodString, z.ZodArray<z.ZodString, "many">]>, string, string | string[]>>>;
    status: z.ZodEnum<["active", "pending", "closed", "archived", "review"]>;
}, "strip", z.ZodTypeAny, {
    id: string;
    status: "active" | "pending" | "closed" | "archived" | "review";
    title: string;
    description: string;
    tags: string;
}, {
    id: string;
    status: "active" | "pending" | "closed" | "archived" | "review";
    title: string;
    description?: string | undefined;
    tags?: string | string[] | undefined;
}>;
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
/**
 * Creates a new case search index
 * @returns MiniSearch instance configured for case documents
 */
export declare function createCaseIndex(): MiniSearch<CaseDocument>;
/**
 * Gets the current case index, creating one if it doesn't exist
 */
export declare function getCaseIndex(): MiniSearch<CaseDocument>;
/**
 * Sets the case index (used when loading from persistence)
 */
export declare function setCaseIndex(index: MiniSearch<CaseDocument>): void;
/**
 * Adds a single case document to the index
 * @param document - Case document to add
 * @throws {z.ZodError} If document validation fails
 */
export declare function addCase(document: CaseDocumentInput): void;
/**
 * Adds multiple case documents to the index
 * @param documents - Array of case documents to add
 * @throws {z.ZodError} If any document validation fails
 */
export declare function addCaseBatch(documents: CaseDocumentInput[]): void;
/**
 * Removes a case document from the index
 * @param documentId - ID of the document to remove
 * @returns true if document was removed, false if not found
 */
export declare function removeCase(documentId: string): boolean;
/**
 * Updates a case document in the index
 * @param document - Updated case document
 */
export declare function updateCase(document: CaseDocumentInput): void;
/**
 * Searches the case index
 * @param query - Search query string
 * @param options - Search options including filters
 * @returns Array of search results
 */
export declare function searchCases(query: string, options?: CaseSearchOptions): CaseSearchResult[];
/**
 * Gets cases by status
 * @param status - Case status to filter by
 * @param limit - Maximum number of results
 */
export declare function getCasesByStatus(status: CaseStatus, limit?: number): CaseSearchResult[];
/**
 * Gets auto-suggestions for case search
 * @param query - Partial query string
 * @param limit - Maximum number of suggestions
 * @returns Array of suggested search terms
 */
export declare function suggestCases(query: string, limit?: number): string[];
/**
 * Gets the total count of documents in the case index
 */
export declare function getCaseCount(): number;
/**
 * Clears all documents from the case index
 */
export declare function clearCaseIndex(): void;
/**
 * Exports the case index for serialization
 */
export declare function exportCaseIndex(): string;
/**
 * Imports the case index from serialized data
 * @param data - JSON string of serialized index
 */
export declare function importCaseIndex(data: string): void;
//# sourceMappingURL=cases.index.d.ts.map