/**
 * @fileoverview Entity search index for graph entities (persons, organizations, locations)
 * @module @vero/db/search/indexes/entities
 */

import MiniSearch, { type SearchResult } from "minisearch";
import { z } from "zod";
import {
  ENTITY_INDEX_CONFIG,
  STOPWORDS,
  tokenize,
} from "../config/search-settings.js";

// ============================================================================
// Entity Document Schema
// ============================================================================

export const EntityTypeEnum = z.enum([
  "person",
  "organization",
  "location",
  "event",
  "object",
  "concept",
  "document",
  "claim",
]);

export type EntityType = z.infer<typeof EntityTypeEnum>;

export const EntityDocumentSchema = z.object({
  id: z.string().uuid(),
  type: EntityTypeEnum,
  name: z.string().min(1),
  description: z.string().optional().default(""),
  aliases: z
    .union([z.string(), z.array(z.string())])
    .transform((val) => {
      if (Array.isArray(val)) {
        return val.join(" ");
      }
      return val;
    })
    .optional()
    .default(""),
});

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

// ============================================================================
// Entity Index Instance
// ============================================================================

let entityIndex: MiniSearch<EntityDocument> | null = null;

/**
 * Creates a new entity search index
 * @returns MiniSearch instance configured for entity documents
 */
export function createEntityIndex(): MiniSearch<EntityDocument> {
  entityIndex = new MiniSearch<EntityDocument>({
    fields: ENTITY_INDEX_CONFIG.fields,
    storeFields: ENTITY_INDEX_CONFIG.storeFields,
    idField: ENTITY_INDEX_CONFIG.idField,
    tokenize: (text: string) => tokenize(text),
    processTerm: (term: string) => {
      const normalized = term.toLowerCase();
      if (STOPWORDS.has(normalized)) {
        return null;
      }
      return normalized;
    },
    searchOptions: {
      boost: ENTITY_INDEX_CONFIG.searchOptions.boost,
      fuzzy: ENTITY_INDEX_CONFIG.searchOptions.fuzzy,
      prefix: ENTITY_INDEX_CONFIG.searchOptions.prefix,
    },
  });

  return entityIndex;
}

/**
 * Gets the current entity index, creating one if it doesn't exist
 */
export function getEntityIndex(): MiniSearch<EntityDocument> {
  if (!entityIndex) {
    return createEntityIndex();
  }
  return entityIndex;
}

/**
 * Sets the entity index (used when loading from persistence)
 */
export function setEntityIndex(index: MiniSearch<EntityDocument>): void {
  entityIndex = index;
}

/**
 * Adds a single entity document to the index
 * @param document - Entity document to add
 * @throws {z.ZodError} If document validation fails
 */
export function addEntity(document: EntityDocumentInput): void {
  const validated = EntityDocumentSchema.parse(document);
  const index = getEntityIndex();

  // Check if document already exists
  if (index.has(validated.id)) {
    index.discard(validated.id);
  }

  index.add(validated);
}

/**
 * Adds multiple entity documents to the index
 * @param documents - Array of entity documents to add
 * @throws {z.ZodError} If any document validation fails
 */
export function addEntityBatch(documents: EntityDocumentInput[]): void {
  const validated = documents.map((doc) => EntityDocumentSchema.parse(doc));
  const index = getEntityIndex();

  for (const doc of validated) {
    if (index.has(doc.id)) {
      index.discard(doc.id);
    }
  }

  index.addAll(validated);
}

/**
 * Removes an entity document from the index
 * @param documentId - ID of the document to remove
 * @returns true if document was removed, false if not found
 */
export function removeEntity(documentId: string): boolean {
  const index = getEntityIndex();

  if (!index.has(documentId)) {
    return false;
  }

  index.discard(documentId);
  return true;
}

/**
 * Updates an entity document in the index
 * @param document - Updated entity document
 */
export function updateEntity(document: EntityDocumentInput): void {
  removeEntity(EntityDocumentSchema.parse(document).id);
  addEntity(document);
}

/**
 * Searches the entity index
 * @param query - Search query string
 * @param options - Search options including filters
 * @returns Array of search results
 */
export function searchEntities(
  query: string,
  options: EntitySearchOptions = {},
): EntitySearchResult[] {
  const index = getEntityIndex();

  if (!query || query.trim().length === 0) {
    return [];
  }

  const searchOptions: Parameters<typeof index.search>[1] = {
    boost: ENTITY_INDEX_CONFIG.searchOptions.boost,
    fuzzy: options.fuzzy ?? ENTITY_INDEX_CONFIG.searchOptions.fuzzy,
    prefix: options.prefix ?? ENTITY_INDEX_CONFIG.searchOptions.prefix,
    combineWith: "OR",
  };

  // Apply type filter
  if (options.type) {
    searchOptions.filter = (result: SearchResult) => {
      const doc = result as unknown as EntitySearchResult;
      return doc.type === options.type;
    };
  }

  let results = index.search(query, searchOptions) as EntitySearchResult[];

  // Apply pagination
  if (options.offset !== undefined || options.limit !== undefined) {
    const offset = options.offset ?? 0;
    const limit = options.limit ?? 20;
    results = results.slice(offset, offset + limit);
  }

  return results;
}

/**
 * Searches entities by name with exact or fuzzy matching
 * @param name - Name to search for
 * @param exact - Whether to require exact match
 */
export function searchEntityByName(
  name: string,
  exact = false,
): EntitySearchResult[] {
  const index = getEntityIndex();

  return index.search(name, {
    fields: ["name", "aliases"],
    boost: { name: 3, aliases: 2 },
    fuzzy: exact ? false : 0.1,
    prefix: !exact,
  }) as EntitySearchResult[];
}

/**
 * Gets auto-suggestions for entity search
 * @param query - Partial query string
 * @param limit - Maximum number of suggestions
 * @returns Array of suggested search terms
 */
export function suggestEntities(query: string, limit = 5): string[] {
  const index = getEntityIndex();

  if (!query || query.trim().length < 2) {
    return [];
  }

  const results = index.autoSuggest(query, {
    boost: ENTITY_INDEX_CONFIG.searchOptions.boost,
    fuzzy: 0.1,
    prefix: true,
  });

  return results.slice(0, limit).map((r) => r.suggestion);
}

/**
 * Gets entities by type
 * @param type - Entity type to filter by
 * @param limit - Maximum number of results
 */
export function getEntitiesByType(
  type: EntityType,
  limit = 100,
): EntitySearchResult[] {
  const index = getEntityIndex();

  // Use a wildcard-like search to get all documents, then filter
  const allTerms = index.autoSuggest("", { prefix: true });

  if (allTerms.length === 0) {
    return [];
  }

  // Search with the first available term to get results
  const results = index.search(allTerms[0]?.suggestion || "*", {
    fuzzy: 1,
    prefix: true,
    filter: (result: SearchResult) => {
      const doc = result as unknown as EntitySearchResult;
      return doc.type === type;
    },
  }) as EntitySearchResult[];

  return results.slice(0, limit);
}

/**
 * Gets the total count of documents in the entity index
 */
export function getEntityCount(): number {
  return getEntityIndex().documentCount;
}

/**
 * Clears all documents from the entity index
 */
export function clearEntityIndex(): void {
  entityIndex = createEntityIndex();
}

/**
 * Exports the entity index for serialization
 */
export function exportEntityIndex(): string {
  return JSON.stringify(getEntityIndex());
}

/**
 * Imports the entity index from serialized data
 * @param data - JSON string of serialized index
 */
export function importEntityIndex(data: string): void {
  const index = MiniSearch.loadJSON<EntityDocument>(data, {
    fields: ENTITY_INDEX_CONFIG.fields,
    storeFields: ENTITY_INDEX_CONFIG.storeFields,
    idField: ENTITY_INDEX_CONFIG.idField,
    tokenize: (text: string) => tokenize(text),
    processTerm: (term: string) => {
      const normalized = term.toLowerCase();
      if (STOPWORDS.has(normalized)) {
        return null;
      }
      return normalized;
    },
  });

  setEntityIndex(index);
}
