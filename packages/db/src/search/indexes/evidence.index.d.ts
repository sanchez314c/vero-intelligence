/**
 * @fileoverview Evidence search index using MiniSearch
 * @module @vero/db/search/indexes/evidence
 */
import MiniSearch, { type SearchResult } from "minisearch";
import { z } from "zod";
export declare const EvidenceDocumentSchema: z.ZodObject<{
    id: z.ZodString;
    caseId: z.ZodString;
    title: z.ZodString;
    description: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    extractedText: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    type: z.ZodEnum<["document", "image", "video", "audio", "communication", "financial", "other"]>;
}, "strip", z.ZodTypeAny, {
    id: string;
    type: "document" | "image" | "video" | "audio" | "communication" | "financial" | "other";
    title: string;
    description: string;
    caseId: string;
    extractedText: string;
}, {
    id: string;
    type: "document" | "image" | "video" | "audio" | "communication" | "financial" | "other";
    title: string;
    caseId: string;
    description?: string | undefined;
    extractedText?: string | undefined;
}>;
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
/**
 * Creates a new evidence search index
 * @returns MiniSearch instance configured for evidence documents
 */
export declare function createEvidenceIndex(): MiniSearch<EvidenceDocument>;
/**
 * Gets the current evidence index, creating one if it doesn't exist
 */
export declare function getEvidenceIndex(): MiniSearch<EvidenceDocument>;
/**
 * Sets the evidence index (used when loading from persistence)
 */
export declare function setEvidenceIndex(index: MiniSearch<EvidenceDocument>): void;
/**
 * Adds a single evidence document to the index
 * @param document - Evidence document to add
 * @throws {z.ZodError} If document validation fails
 */
export declare function addEvidence(document: EvidenceDocument): void;
/**
 * Adds multiple evidence documents to the index
 * @param documents - Array of evidence documents to add
 * @throws {z.ZodError} If any document validation fails
 */
export declare function addEvidenceBatch(documents: EvidenceDocument[]): void;
/**
 * Removes an evidence document from the index
 * @param documentId - ID of the document to remove
 * @returns true if document was removed, false if not found
 */
export declare function removeEvidence(documentId: string): boolean;
/**
 * Updates an evidence document in the index
 * @param document - Updated evidence document
 */
export declare function updateEvidence(document: EvidenceDocument): void;
/**
 * Searches the evidence index
 * @param query - Search query string
 * @param options - Search options including filters
 * @returns Array of search results
 */
export declare function searchEvidence(query: string, options?: EvidenceSearchOptions): EvidenceSearchResult[];
/**
 * Gets auto-suggestions for evidence search
 * @param query - Partial query string
 * @param limit - Maximum number of suggestions
 * @returns Array of suggested search terms
 */
export declare function suggestEvidence(query: string, limit?: number): string[];
/**
 * Gets the total count of documents in the evidence index
 */
export declare function getEvidenceCount(): number;
/**
 * Clears all documents from the evidence index
 */
export declare function clearEvidenceIndex(): void;
/**
 * Exports the evidence index for serialization
 */
export declare function exportEvidenceIndex(): string;
/**
 * Imports the evidence index from serialized data
 * @param data - JSON string of serialized index
 */
export declare function importEvidenceIndex(data: string): void;
//# sourceMappingURL=evidence.index.d.ts.map