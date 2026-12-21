/**
 * @fileoverview Entity search index for graph entities (persons, organizations, locations)
 * @module @vero/db/search/indexes/entities
 */
import MiniSearch, { type SearchResult } from "minisearch";
import { z } from "zod";
export declare const EntityTypeEnum: z.ZodEnum<["person", "organization", "location", "event", "object", "concept", "document", "claim"]>;
export type EntityType = z.infer<typeof EntityTypeEnum>;
export declare const EntityDocumentSchema: z.ZodObject<{
    id: z.ZodString;
    type: z.ZodEnum<["person", "organization", "location", "event", "object", "concept", "document", "claim"]>;
    name: z.ZodString;
    description: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    aliases: z.ZodDefault<z.ZodOptional<z.ZodEffects<z.ZodUnion<[z.ZodString, z.ZodArray<z.ZodString, "many">]>, string, string | string[]>>>;
}, "strip", z.ZodTypeAny, {
    id: string;
    type: "object" | "document" | "person" | "organization" | "location" | "event" | "claim" | "concept";
    description: string;
    name: string;
    aliases: string;
}, {
    id: string;
    type: "object" | "document" | "person" | "organization" | "location" | "event" | "claim" | "concept";
    name: string;
    description?: string | undefined;
    aliases?: string | string[] | undefined;
}>;
export type EntityDocumentInput = z.input<typeof EntityDocumentSchema>;
export type EntityDocument = z.output<typeof EntityDocumentSchema>;
export interface EntitySearchResult extends SearchResult {
    id: string;
    type: EntityType;
    name: string;
}
export interface EntitySearchOptions {
    type?: EntityType;
    fuzzy?: boolean | number;
    prefix?: boolean;
    limit?: number;
    offset?: number;
}
/**
 * Creates a new entity search index
 * @returns MiniSearch instance configured for entity documents
 */
export declare function createEntityIndex(): MiniSearch<EntityDocument>;
/**
 * Gets the current entity index, creating one if it doesn't exist
 */
export declare function getEntityIndex(): MiniSearch<EntityDocument>;
/**
 * Sets the entity index (used when loading from persistence)
 */
export declare function setEntityIndex(index: MiniSearch<EntityDocument>): void;
/**
 * Adds a single entity document to the index
 * @param document - Entity document to add
 * @throws {z.ZodError} If document validation fails
 */
export declare function addEntity(document: EntityDocumentInput): void;
/**
 * Adds multiple entity documents to the index
 * @param documents - Array of entity documents to add
 * @throws {z.ZodError} If any document validation fails
 */
export declare function addEntityBatch(documents: EntityDocumentInput[]): void;
/**
 * Removes an entity document from the index
 * @param documentId - ID of the document to remove
 * @returns true if document was removed, false if not found
 */
export declare function removeEntity(documentId: string): boolean;
/**
 * Updates an entity document in the index
 * @param document - Updated entity document
 */
export declare function updateEntity(document: EntityDocumentInput): void;
/**
 * Searches the entity index
 * @param query - Search query string
 * @param options - Search options including filters
 * @returns Array of search results
 */
export declare function searchEntities(query: string, options?: EntitySearchOptions): EntitySearchResult[];
/**
 * Searches entities by name with exact or fuzzy matching
 * @param name - Name to search for
 * @param exact - Whether to require exact match
 */
export declare function searchEntityByName(name: string, exact?: boolean): EntitySearchResult[];
/**
 * Gets auto-suggestions for entity search
 * @param query - Partial query string
 * @param limit - Maximum number of suggestions
 * @returns Array of suggested search terms
 */
export declare function suggestEntities(query: string, limit?: number): string[];
/**
 * Gets entities by type
 * @param type - Entity type to filter by
 * @param limit - Maximum number of results
 */
export declare function getEntitiesByType(type: EntityType, limit?: number): EntitySearchResult[];
/**
 * Gets the total count of documents in the entity index
 */
export declare function getEntityCount(): number;
/**
 * Clears all documents from the entity index
 */
export declare function clearEntityIndex(): void;
/**
 * Exports the entity index for serialization
 */
export declare function exportEntityIndex(): string;
/**
 * Imports the entity index from serialized data
 * @param data - JSON string of serialized index
 */
export declare function importEntityIndex(data: string): void;
//# sourceMappingURL=entities.index.d.ts.map