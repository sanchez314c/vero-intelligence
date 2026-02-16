/**
 * @fileoverview Search utility functions - query builders, filters, highlighting
 * @module @vero/db/search/utils
 */

import { z } from "zod";
import type { SearchResult } from "minisearch";
import {
  PAGINATION_DEFAULTS,
  expandWithSynonyms,
} from "../config/search-settings.js";

// ============================================================================
// Query Builder Types
// ============================================================================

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

// ============================================================================
// Query Parsing
// ============================================================================

/**
 * Filter syntax regex patterns
 * Supports: field:value, field:"quoted value", -field:value (negation)
 */
const FILTER_PATTERN = /(-?)(\w+):(?:"([^"]+)"|(\S+))/g;
const QUOTED_PHRASE_PATTERN = /"([^"]+)"/g;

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
export function parseQuery(queryString: string): ParsedQuery {
  const filters: QueryFilter[] = [];
  let text = queryString;

  // Extract filters from query
  let match: RegExpExecArray | null;
  while ((match = FILTER_PATTERN.exec(queryString)) !== null) {
    const [fullMatch, negation, field, quotedValue, unquotedValue] = match;
    const value = quotedValue || unquotedValue;

    filters.push({
      field,
      value,
      operator: negation === "-" ? "neq" : "eq",
    });

    // Remove filter from text
    text = text.replace(fullMatch, "").trim();
  }

  // Clean up extra whitespace
  text = text.replace(/\s+/g, " ").trim();

  return {
    text,
    filters,
    raw: queryString,
  };
}

/**
 * Builds a query object suitable for MiniSearch
 *
 * @param text - Search text
 * @param options - Build options
 * @returns Processed query string with expansions
 */
export function buildQuery(
  text: string,
  options: BuildQueryOptions = {},
): string {
  if (!text || text.trim().length === 0) {
    return "";
  }

  const { expandSynonyms = false, combineWith = "OR" } = options;

  // Extract quoted phrases (keep them intact)
  const phrases: string[] = [];
  let processedText = text.replace(QUOTED_PHRASE_PATTERN, (_match, phrase) => {
    phrases.push(phrase);
    return `__PHRASE_${phrases.length - 1}__`;
  });

  // Split into terms
  let terms = processedText.split(/\s+/).filter((t) => t.length > 0);

  // Expand with synonyms if requested
  if (expandSynonyms) {
    const expandedTerms: string[] = [];
    for (const term of terms) {
      if (term.startsWith("__PHRASE_")) {
        expandedTerms.push(term);
      } else {
        const synonyms = expandWithSynonyms(term);
        expandedTerms.push(...synonyms);
      }
    }
    terms = [...new Set(expandedTerms)]; // Deduplicate
  }

  // Restore phrases
  terms = terms.map((term) => {
    const phraseMatch = term.match(/__PHRASE_(\d+)__/);
    if (phraseMatch) {
      return `"${phrases[parseInt(phraseMatch[1], 10)]}"`;
    }
    return term;
  });

  // Join terms based on combineWith
  if (combineWith === "AND") {
    return terms.join(" ");
  }

  return terms.join(" ");
}

/**
 * Creates a filter function from parsed filters
 *
 * @param filters - Array of QueryFilter objects
 * @returns Filter function for MiniSearch
 */
export function createFilterFunction(
  filters: QueryFilter[],
): (result: SearchResult) => boolean {
  if (filters.length === 0) {
    return () => true;
  }

  return (result: SearchResult) => {
    const doc = result as unknown as Record<string, unknown>;

    for (const filter of filters) {
      const fieldValue = doc[filter.field];
      const filterValue = filter.value.toLowerCase();

      if (fieldValue === undefined) {
        continue;
      }

      const actualValue = String(fieldValue).toLowerCase();

      switch (filter.operator) {
        case "eq":
          if (actualValue !== filterValue) {
            return false;
          }
          break;
        case "neq":
          if (actualValue === filterValue) {
            return false;
          }
          break;
        case "contains":
          if (!actualValue.includes(filterValue)) {
            return false;
          }
          break;
        case "gt":
          if (!(parseFloat(actualValue) > parseFloat(filterValue))) {
            return false;
          }
          break;
        case "lt":
          if (!(parseFloat(actualValue) < parseFloat(filterValue))) {
            return false;
          }
          break;
        case "gte":
          if (!(parseFloat(actualValue) >= parseFloat(filterValue))) {
            return false;
          }
          break;
        case "lte":
          if (!(parseFloat(actualValue) <= parseFloat(filterValue))) {
            return false;
          }
          break;
      }
    }

    return true;
  };
}

// ============================================================================
// Highlighting
// ============================================================================

/**
 * Highlights matching terms in text
 *
 * @param text - Text to highlight
 * @param matches - Array of match terms or positions
 * @param options - Highlight options
 * @returns Text with highlight markers
 */
export function highlightMatches(
  text: string,
  matches: string[] | Array<{ start: number; end: number }>,
  options: HighlightOptions = {},
): string {
  if (!text || !matches || matches.length === 0) {
    return text;
  }

  const { tag = "mark", className = "", contextLength } = options;
  const openTag = className ? `<${tag} class="${className}">` : `<${tag}>`;
  const closeTag = `</${tag}>`;

  // Handle string matches (search terms)
  if (typeof matches[0] === "string") {
    const terms = matches as string[];
    let result = text;

    for (const term of terms) {
      const regex = new RegExp(`(${escapeRegex(term)})`, "gi");
      result = result.replace(regex, `${openTag}$1${closeTag}`);
    }

    // Apply context length if specified
    if (contextLength && result.includes(openTag)) {
      return extractContextAroundMatches(
        result,
        openTag,
        closeTag,
        contextLength,
      );
    }

    return result;
  }

  // Handle position-based matches
  const positions = matches as Array<{ start: number; end: number }>;
  const sortedPositions = [...positions].sort((a, b) => b.start - a.start);

  let result = text;
  for (const pos of sortedPositions) {
    result =
      result.slice(0, pos.start) +
      openTag +
      result.slice(pos.start, pos.end) +
      closeTag +
      result.slice(pos.end);
  }

  if (contextLength) {
    return extractContextAroundMatches(
      result,
      openTag,
      closeTag,
      contextLength,
    );
  }

  return result;
}

/**
 * Extracts context around highlighted matches
 */
function extractContextAroundMatches(
  text: string,
  openTag: string,
  closeTag: string,
  contextLength: number,
): string {
  const firstMatch = text.indexOf(openTag);
  const lastMatch = text.lastIndexOf(closeTag);

  if (firstMatch === -1) {
    return text.slice(0, contextLength * 2) + "...";
  }

  const start = Math.max(0, firstMatch - contextLength);
  const end = Math.min(
    text.length,
    lastMatch + closeTag.length + contextLength,
  );

  let result = text.slice(start, end);

  if (start > 0) {
    result = "..." + result;
  }
  if (end < text.length) {
    result = result + "...";
  }

  return result;
}

/**
 * Escapes special regex characters
 */
function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// ============================================================================
// Facets
// ============================================================================

/**
 * Extracts facet counts from search results
 *
 * @param results - Array of search results
 * @param field - Field to extract facets from
 * @returns Array of facet values with counts, sorted by count descending
 */
export function extractFacets<T extends Record<string, unknown>>(
  results: T[],
  field: keyof T,
): FacetResult[] {
  const facetMap = new Map<string, number>();

  for (const result of results) {
    const value = result[field];
    if (value !== undefined && value !== null) {
      const key = String(value);
      facetMap.set(key, (facetMap.get(key) || 0) + 1);
    }
  }

  return Array.from(facetMap.entries())
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count);
}

/**
 * Extracts multiple facets at once
 *
 * @param results - Array of search results
 * @param fields - Array of fields to extract facets from
 * @returns Object mapping field names to facet arrays
 */
export function extractMultipleFacets<T extends Record<string, unknown>>(
  results: T[],
  fields: Array<keyof T>,
): Record<string, FacetResult[]> {
  const facets: Record<string, FacetResult[]> = {};

  for (const field of fields) {
    facets[String(field)] = extractFacets(results, field);
  }

  return facets;
}

// ============================================================================
// Pagination
// ============================================================================

/**
 * Paginates search results
 *
 * @param results - Full array of results
 * @param page - Page number (1-indexed)
 * @param limit - Items per page
 * @returns Paginated results with metadata
 */
export function paginateResults<T>(
  results: T[],
  page: number = PAGINATION_DEFAULTS.page,
  limit: number = PAGINATION_DEFAULTS.limit,
): PaginatedResults<T> {
  // Validate and constrain parameters
  const validPage = Math.max(1, page);
  const validLimit = Math.min(Math.max(1, limit), PAGINATION_DEFAULTS.maxLimit);

  const total = results.length;
  const totalPages = Math.ceil(total / validLimit);
  const normalizedPage = Math.min(validPage, Math.max(1, totalPages));

  const offset = (normalizedPage - 1) * validLimit;
  const items = results.slice(offset, offset + validLimit);

  return {
    items,
    total,
    page: normalizedPage,
    limit: validLimit,
    totalPages,
    hasNext: normalizedPage < totalPages,
    hasPrev: normalizedPage > 1,
  };
}

// ============================================================================
// Sorting
// ============================================================================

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
export function sortResults<T extends Record<string, unknown>>(
  results: T[],
  sortOptions: SortOption<T>[],
): T[] {
  if (sortOptions.length === 0) {
    return [...results];
  }

  return [...results].sort((a, b) => {
    for (const { field, direction } of sortOptions) {
      const aVal = a[field];
      const bVal = b[field];

      if (aVal === bVal) {
        continue;
      }

      if (aVal === undefined || aVal === null) {
        return direction === "asc" ? -1 : 1;
      }
      if (bVal === undefined || bVal === null) {
        return direction === "asc" ? 1 : -1;
      }

      const comparison =
        typeof aVal === "string"
          ? aVal.localeCompare(String(bVal))
          : Number(aVal) - Number(bVal);

      return direction === "asc" ? comparison : -comparison;
    }

    return 0;
  });
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Validates search options using Zod schema
 */
export const SearchRequestSchema = z.object({
  query: z.string().min(1, "Query is required"),
  page: z.number().int().positive().optional().default(1),
  limit: z
    .number()
    .int()
    .positive()
    .max(PAGINATION_DEFAULTS.maxLimit)
    .optional()
    .default(20),
  filters: z.record(z.string()).optional(),
  sort: z
    .array(
      z.object({
        field: z.string(),
        direction: z.enum(["asc", "desc"]),
      }),
    )
    .optional(),
  expandSynonyms: z.boolean().optional().default(false),
});

export type SearchRequest = z.infer<typeof SearchRequestSchema>;

/**
 * Validates and normalizes a search request
 *
 * @param request - Raw search request
 * @returns Validated and normalized request
 */
export function validateSearchRequest(request: unknown): SearchRequest {
  return SearchRequestSchema.parse(request);
}

/**
 * Combines multiple search results arrays, deduplicating by ID
 *
 * @param resultSets - Arrays of results to combine
 * @param idField - Field to use for deduplication
 * @returns Combined and deduplicated results
 */
export function combineResults<T extends Record<string, unknown>>(
  resultSets: T[][],
  idField: keyof T = "id" as keyof T,
): T[] {
  const seen = new Set<unknown>();
  const combined: T[] = [];

  for (const results of resultSets) {
    for (const result of results) {
      const id = result[idField];
      if (!seen.has(id)) {
        seen.add(id);
        combined.push(result);
      }
    }
  }

  return combined;
}

/**
 * Calculates search relevance score adjustments
 *
 * @param baseScore - Original MiniSearch score
 * @param boosts - Additional boost factors
 * @returns Adjusted score
 */
export function adjustScore(
  baseScore: number,
  boosts: { recency?: number; popularity?: number; exact?: boolean },
): number {
  let score = baseScore;

  if (boosts.recency !== undefined) {
    score *= 1 + boosts.recency * 0.5;
  }

  if (boosts.popularity !== undefined) {
    score *= 1 + Math.log10(1 + boosts.popularity) * 0.2;
  }

  if (boosts.exact) {
    score *= 2;
  }

  return score;
}
