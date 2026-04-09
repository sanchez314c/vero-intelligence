/**
 * @fileoverview Search Result DTOs for the Search Service
 * @module @vero/search-service/dto/search-result
 */

import { z } from "zod";

// ============================================================================
// Base Search Result Types
// ============================================================================

export const SearchResultTypeEnum = z.enum(["case", "evidence", "entity"]);
export type SearchResultType = z.infer<typeof SearchResultTypeEnum>;

// ============================================================================
// Highlight Schema
// ============================================================================

export const HighlightSchema = z.object({
  /** Field that was matched */
  field: z.string(),
  /** Highlighted snippet with match markers */
  snippet: z.string(),
  /** Match positions within the snippet */
  positions: z
    .array(
      z.object({
        start: z.number(),
        end: z.number(),
      }),
    )
    .optional(),
});

export type Highlight = z.infer<typeof HighlightSchema>;

// ============================================================================
// Base Search Result Schema
// ============================================================================

export const BaseSearchResultSchema = z.object({
  /** Document ID */
  id: z.string(),
  /** Search relevance score */
  score: z.number(),
  /** Result type for unified results */
  resultType: SearchResultTypeEnum,
  /** Highlighted matches */
  highlights: z.array(HighlightSchema).optional(),
  /** Terms that matched */
  matchedTerms: z.array(z.string()).optional(),
});

export type BaseSearchResult = z.infer<typeof BaseSearchResultSchema>;

// ============================================================================
// Case Search Result Schema
// ============================================================================

export const CaseSearchResultSchema = BaseSearchResultSchema.extend({
  resultType: z.literal("case"),
  /** Case title */
  title: z.string(),
  /** Case description snippet */
  description: z.string().optional(),
  /** Case status */
  status: z.enum(["active", "pending", "closed", "archived", "review"]),
  /** Associated tags */
  tags: z.array(z.string()).optional(),
  /** Creation date */
  createdAt: z.string().datetime().optional(),
  /** Last update date */
  updatedAt: z.string().datetime().optional(),
});

export type CaseSearchResult = z.infer<typeof CaseSearchResultSchema>;

// ============================================================================
// Evidence Search Result Schema
// ============================================================================

export const EvidenceSearchResultSchema = BaseSearchResultSchema.extend({
  resultType: z.literal("evidence"),
  /** Evidence title */
  title: z.string(),
  /** Evidence description or content snippet */
  description: z.string().optional(),
  /** Evidence type */
  type: z.enum([
    "document",
    "image",
    "video",
    "audio",
    "communication",
    "financial",
    "other",
  ]),
  /** Source of the evidence */
  source: z.string().optional(),
  /** Associated case ID */
  caseId: z.string().uuid(),
  /** Associated tags */
  tags: z.array(z.string()).optional(),
  /** Creation date */
  createdAt: z.string().datetime().optional(),
});

export type EvidenceSearchResult = z.infer<typeof EvidenceSearchResultSchema>;

// ============================================================================
// Entity Search Result Schema
// ============================================================================

export const EntitySearchResultSchema = BaseSearchResultSchema.extend({
  resultType: z.literal("entity"),
  /** Entity name */
  name: z.string(),
  /** Entity description */
  description: z.string().optional(),
  /** Entity type */
  entityType: z.enum([
    "person",
    "organization",
    "location",
    "event",
    "document",
    "claim",
  ]),
  /** Entity aliases */
  aliases: z.array(z.string()).optional(),
  /** Associated case IDs */
  caseIds: z.array(z.string().uuid()).optional(),
});

export type EntitySearchResult = z.infer<typeof EntitySearchResultSchema>;

// ============================================================================
// Unified Search Result (discriminated union)
// ============================================================================

export const UnifiedSearchResultItemSchema = z.discriminatedUnion(
  "resultType",
  [
    CaseSearchResultSchema,
    EvidenceSearchResultSchema,
    EntitySearchResultSchema,
  ],
);

export type UnifiedSearchResultItem = z.infer<
  typeof UnifiedSearchResultItemSchema
>;

// ============================================================================
// Facet Schema
// ============================================================================

export const FacetValueSchema = z.object({
  /** Facet value */
  value: z.string(),
  /** Count of results with this value */
  count: z.number().int().nonnegative(),
});

export type FacetValue = z.infer<typeof FacetValueSchema>;

export const FacetSchema = z.object({
  /** Facet field name */
  field: z.string(),
  /** Facet values with counts */
  values: z.array(FacetValueSchema),
});

export type Facet = z.infer<typeof FacetSchema>;

// ============================================================================
// Pagination Schema
// ============================================================================

export const PaginationSchema = z.object({
  /** Current page (1-indexed) */
  page: z.number().int().positive(),
  /** Items per page */
  limit: z.number().int().positive(),
  /** Total number of results */
  total: z.number().int().nonnegative(),
  /** Total number of pages */
  totalPages: z.number().int().nonnegative(),
  /** Has next page */
  hasNext: z.boolean(),
  /** Has previous page */
  hasPrev: z.boolean(),
});

export type Pagination = z.infer<typeof PaginationSchema>;

// ============================================================================
// Search Response Schema
// ============================================================================

export const SearchResponseSchema = z.object({
  /** Search results */
  results: z.array(UnifiedSearchResultItemSchema),
  /** Pagination info */
  pagination: PaginationSchema,
  /** Facets for filtering */
  facets: z.array(FacetSchema).optional(),
  /** Query that was executed */
  query: z.object({
    raw: z.string(),
    parsed: z.string().optional(),
    took: z.number().nonnegative().optional(),
  }),
});

export type SearchResponse = z.infer<typeof SearchResponseSchema>;

// ============================================================================
// Type-Specific Search Response Schemas
// ============================================================================

export const CaseSearchResponseSchema = z.object({
  results: z.array(CaseSearchResultSchema),
  pagination: PaginationSchema,
  facets: z.array(FacetSchema).optional(),
  query: z.object({
    raw: z.string(),
    parsed: z.string().optional(),
    took: z.number().nonnegative().optional(),
  }),
});

export type CaseSearchResponse = z.infer<typeof CaseSearchResponseSchema>;

export const EvidenceSearchResponseSchema = z.object({
  results: z.array(EvidenceSearchResultSchema),
  pagination: PaginationSchema,
  facets: z.array(FacetSchema).optional(),
  query: z.object({
    raw: z.string(),
    parsed: z.string().optional(),
    took: z.number().nonnegative().optional(),
  }),
});

export type EvidenceSearchResponse = z.infer<
  typeof EvidenceSearchResponseSchema
>;

export const EntitySearchResponseSchema = z.object({
  results: z.array(EntitySearchResultSchema),
  pagination: PaginationSchema,
  facets: z.array(FacetSchema).optional(),
  query: z.object({
    raw: z.string(),
    parsed: z.string().optional(),
    took: z.number().nonnegative().optional(),
  }),
});

export type EntitySearchResponse = z.infer<typeof EntitySearchResponseSchema>;

// ============================================================================
// Suggestion Response Schema
// ============================================================================

export const SuggestionItemSchema = z.object({
  /** Suggested text */
  text: z.string(),
  /** Type of suggestion source */
  type: SearchResultTypeEnum,
  /** Relevance score */
  score: z.number().optional(),
});

export type SuggestionItem = z.infer<typeof SuggestionItemSchema>;

export const SuggestionResponseSchema = z.object({
  /** Suggested search terms */
  suggestions: z.array(SuggestionItemSchema),
  /** Original query */
  query: z.string(),
});

export type SuggestionResponse = z.infer<typeof SuggestionResponseSchema>;

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Creates pagination object from results
 */
export function createPagination(
  total: number,
  page: number,
  limit: number,
): Pagination {
  const totalPages = Math.ceil(total / limit);
  const normalizedPage = Math.min(page, Math.max(1, totalPages));

  return {
    page: normalizedPage,
    limit,
    total,
    totalPages,
    hasNext: normalizedPage < totalPages,
    hasPrev: normalizedPage > 1,
  };
}

/**
 * Creates a highlight snippet from text and matched terms
 */
export function createHighlight(
  field: string,
  text: string,
  matchedTerms: string[],
  contextLength: number = 100,
  highlightTag: string = "mark",
): Highlight {
  if (!text || matchedTerms.length === 0) {
    return { field, snippet: text?.slice(0, contextLength * 2) || "" };
  }

  let snippet = text;
  const positions: Array<{ start: number; end: number }> = [];

  // Find and highlight each matched term
  for (const term of matchedTerms) {
    const regex = new RegExp(`(${escapeRegex(term)})`, "gi");
    let match: RegExpExecArray | null;

    while ((match = regex.exec(snippet)) !== null) {
      positions.push({
        start: match.index,
        end: match.index + match[0].length,
      });
    }

    snippet = snippet.replace(regex, `<${highlightTag}>$1</${highlightTag}>`);
  }

  // Extract context around first match
  const firstHighlight = snippet.indexOf(`<${highlightTag}>`);
  if (firstHighlight > contextLength) {
    const start = Math.max(0, firstHighlight - contextLength);
    snippet = "..." + snippet.slice(start);
  }

  if (snippet.length > contextLength * 3) {
    snippet = snippet.slice(0, contextLength * 3) + "...";
  }

  return {
    field,
    snippet,
    positions: positions.length > 0 ? positions : undefined,
  };
}

/**
 * Escapes special regex characters
 */
function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
