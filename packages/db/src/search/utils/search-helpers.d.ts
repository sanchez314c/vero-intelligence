/**
 * @fileoverview Search utility functions - query builders, filters, highlighting
 * @module @vero/db/search/utils
 */
import { z } from "zod";
import type { SearchResult } from "minisearch";
export interface ParsedQuery {
    /** Main search text after extracting filters */
    text: string;
    /** Extracted filter conditions */
    filters: QueryFilter[];
    /** Original raw query */
    raw: string;
}
export interface QueryFilter {
    field: string;
    value: string;
    operator: "eq" | "neq" | "contains" | "gt" | "lt" | "gte" | "lte";
}
export interface BuildQueryOptions {
    /** Expand query terms with synonyms */
    expandSynonyms?: boolean;
    /** Fields to restrict search to */
    fields?: string[];
    /** Whether to use AND or OR for multiple terms */
    combineWith?: "AND" | "OR";
}
export interface HighlightOptions {
    /** Tag to wrap around matches (default: <mark>) */
    tag?: string;
    /** CSS class for highlight tag */
    className?: string;
    /** Maximum context length around matches */
    contextLength?: number;
}
export interface FacetResult {
    value: string;
    count: number;
}
export interface PaginatedResults<T> {
    items: T[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
}
/**
 * Parses a user query string, extracting filters and search text
 *
 * Supported filter syntax:
 * - type:document - exact match
 * - status:active - exact match
 * - -status:closed - negation (exclude)
 * - field:"multi word value" - quoted values
 *
 * @param queryString - Raw query string from user
 * @returns ParsedQuery with text and filters separated
 */
export declare function parseQuery(queryString: string): ParsedQuery;
/**
 * Builds a query object suitable for MiniSearch
 *
 * @param text - Search text
 * @param options - Build options
 * @returns Processed query string with expansions
 */
export declare function buildQuery(text: string, options?: BuildQueryOptions): string;
/**
 * Creates a filter function from parsed filters
 *
 * @param filters - Array of QueryFilter objects
 * @returns Filter function for MiniSearch
 */
export declare function createFilterFunction(filters: QueryFilter[]): (result: SearchResult) => boolean;
/**
 * Highlights matching terms in text
 *
 * @param text - Text to highlight
 * @param matches - Array of match terms or positions
 * @param options - Highlight options
 * @returns Text with highlight markers
 */
export declare function highlightMatches(text: string, matches: string[] | Array<{
    start: number;
    end: number;
}>, options?: HighlightOptions): string;
/**
 * Extracts facet counts from search results
 *
 * @param results - Array of search results
 * @param field - Field to extract facets from
 * @returns Array of facet values with counts, sorted by count descending
 */
export declare function extractFacets<T extends Record<string, unknown>>(results: T[], field: keyof T): FacetResult[];
/**
 * Extracts multiple facets at once
 *
 * @param results - Array of search results
 * @param fields - Array of fields to extract facets from
 * @returns Object mapping field names to facet arrays
 */
export declare function extractMultipleFacets<T extends Record<string, unknown>>(results: T[], fields: Array<keyof T>): Record<string, FacetResult[]>;
/**
 * Paginates search results
 *
 * @param results - Full array of results
 * @param page - Page number (1-indexed)
 * @param limit - Items per page
 * @returns Paginated results with metadata
 */
export declare function paginateResults<T>(results: T[], page?: number, limit?: number): PaginatedResults<T>;
export type SortDirection = "asc" | "desc";
export interface SortOption<T> {
    field: keyof T;
    direction: SortDirection;
}
/**
 * Sorts results by a field
 *
 * @param results - Array of results to sort
 * @param sortOptions - Sort configuration
 * @returns Sorted array (new array, doesn't mutate input)
 */
export declare function sortResults<T extends Record<string, unknown>>(results: T[], sortOptions: SortOption<T>[]): T[];
/**
 * Validates search options using Zod schema
 */
export declare const SearchRequestSchema: z.ZodObject<{
    query: z.ZodString;
    page: z.ZodDefault<z.ZodOptional<z.ZodNumber>>;
    limit: z.ZodDefault<z.ZodOptional<z.ZodNumber>>;
    filters: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
    sort: z.ZodOptional<z.ZodArray<z.ZodObject<{
        field: z.ZodString;
        direction: z.ZodEnum<["asc", "desc"]>;
    }, "strip", z.ZodTypeAny, {
        field: string;
        direction: "asc" | "desc";
    }, {
        field: string;
        direction: "asc" | "desc";
    }>, "many">>;
    expandSynonyms: z.ZodDefault<z.ZodOptional<z.ZodBoolean>>;
}, "strip", z.ZodTypeAny, {
    query: string;
    page: number;
    limit: number;
    expandSynonyms: boolean;
    sort?: {
        field: string;
        direction: "asc" | "desc";
    }[] | undefined;
    filters?: Record<string, string> | undefined;
}, {
    query: string;
    sort?: {
        field: string;
        direction: "asc" | "desc";
    }[] | undefined;
    page?: number | undefined;
    limit?: number | undefined;
    expandSynonyms?: boolean | undefined;
    filters?: Record<string, string> | undefined;
}>;
export type SearchRequest = z.infer<typeof SearchRequestSchema>;
/**
 * Validates and normalizes a search request
 *
 * @param request - Raw search request
 * @returns Validated and normalized request
 */
export declare function validateSearchRequest(request: unknown): SearchRequest;
/**
 * Combines multiple search results arrays, deduplicating by ID
 *
 * @param resultSets - Arrays of results to combine
 * @param idField - Field to use for deduplication
 * @returns Combined and deduplicated results
 */
export declare function combineResults<T extends Record<string, unknown>>(resultSets: T[][], idField?: keyof T): T[];
/**
 * Calculates search relevance score adjustments
 *
 * @param baseScore - Original MiniSearch score
 * @param boosts - Additional boost factors
 * @returns Adjusted score
 */
export declare function adjustScore(baseScore: number, boosts: {
    recency?: number;
    popularity?: number;
    exact?: boolean;
}): number;
//# sourceMappingURL=search-helpers.d.ts.map