/**
 * @fileoverview Search Query DTOs for the Search Service
 * @module @vero/search-service/dto/search-query
 */

import { z } from "zod";

// ============================================================================
// Query Syntax Parser
// ============================================================================

/**
 * Supported query syntax:
 * - "exact phrase"           - Exact match for quoted phrases
 * - word1 word2              - All words (AND)
 * - word1 OR word2           - Either word
 * - type:evidence            - Filter by type
 * - case:abc123              - Filter by case ID
 * - date:2024-01-01..        - Date range (from)
 * - date:..2024-12-31        - Date range (to)
 * - date:2024-01-01..2024-12-31 - Date range (both)
 * - -excluded                - Exclude term
 */

// ============================================================================
// Search Type Enum
// ============================================================================

export const SearchTypeEnum = z.enum(["cases", "evidence", "entities", "all"]);
export type SearchType = z.infer<typeof SearchTypeEnum>;

// ============================================================================
// Date Range Schema
// ============================================================================

export const DateRangeSchema = z
  .object({
    from: z.string().datetime().optional(),
    to: z.string().datetime().optional(),
  })
  .refine((data) => data.from !== undefined || data.to !== undefined, {
    message: "Date range must have at least one boundary",
  });

export type DateRange = z.infer<typeof DateRangeSchema>;

// ============================================================================
// Sort Order Schema
// ============================================================================

export const SortOrderEnum = z.enum(["asc", "desc"]);
export type SortOrder = z.infer<typeof SortOrderEnum>;

export const SortFieldEnum = z.enum([
  "score",
  "createdAt",
  "updatedAt",
  "title",
  "name",
  "relevance",
]);
export type SortField = z.infer<typeof SortFieldEnum>;

export const SortOptionSchema = z.object({
  field: SortFieldEnum,
  order: SortOrderEnum.default("desc"),
});

export type SortOption = z.infer<typeof SortOptionSchema>;

// ============================================================================
// Base Search Query Schema
// ============================================================================

export const BaseSearchQuerySchema = z.object({
  /** Search query string supporting advanced syntax */
  q: z.string().min(1, "Query string is required").max(500, "Query too long"),

  /** Page number (1-indexed) */
  page: z.coerce.number().int().positive().default(1),

  /** Results per page */
  limit: z.coerce.number().int().positive().max(100).default(20),

  /** Enable fuzzy matching */
  fuzzy: z.coerce.boolean().default(true),

  /** Enable prefix matching */
  prefix: z.coerce.boolean().default(true),

  /** Fuzzy threshold (0-1, lower = stricter) */
  fuzzyThreshold: z.coerce.number().min(0).max(1).optional(),

  /** Sort options */
  sort: SortOptionSchema.optional(),

  /** Enable highlight in results */
  highlight: z.coerce.boolean().default(true),

  /** Context length for highlights */
  highlightContext: z.coerce.number().int().positive().max(500).default(100),
});

export type BaseSearchQuery = z.infer<typeof BaseSearchQuerySchema>;

// ============================================================================
// Unified Search Query Schema
// ============================================================================

export const UnifiedSearchQuerySchema = BaseSearchQuerySchema.extend({
  /** Types to search (default: all) */
  types: z
    .union([
      SearchTypeEnum,
      z.array(SearchTypeEnum),
      z.string().transform((val) => val.split(",").map((t) => t.trim())),
    ])
    .optional()
    .default(["all"]),

  /** Filter by case ID */
  caseId: z.string().uuid().optional(),

  /** Date range filter */
  dateFrom: z.string().datetime().optional(),
  dateTo: z.string().datetime().optional(),
});

export type UnifiedSearchQuery = z.infer<typeof UnifiedSearchQuerySchema>;

// ============================================================================
// Case Search Query Schema
// ============================================================================

export const CaseSearchQuerySchema = BaseSearchQuerySchema.extend({
  /** Filter by case status */
  status: z
    .enum(["active", "pending", "closed", "archived", "review"])
    .optional(),

  /** Filter by tags (comma-separated) */
  tags: z
    .union([
      z.array(z.string()),
      z.string().transform((val) => val.split(",").map((t) => t.trim())),
    ])
    .optional(),

  /** Date range filter */
  dateFrom: z.string().datetime().optional(),
  dateTo: z.string().datetime().optional(),
});

export type CaseSearchQuery = z.infer<typeof CaseSearchQuerySchema>;

// ============================================================================
// Evidence Search Query Schema
// ============================================================================

export const EvidenceSearchQuerySchema = BaseSearchQuerySchema.extend({
  /** Filter by case ID */
  caseId: z.string().uuid().optional(),

  /** Filter by evidence type */
  type: z
    .enum([
      "document",
      "image",
      "video",
      "audio",
      "communication",
      "financial",
      "other",
    ])
    .optional(),

  /** Filter by source */
  source: z.string().optional(),

  /** Filter by tags */
  tags: z
    .union([
      z.array(z.string()),
      z.string().transform((val) => val.split(",").map((t) => t.trim())),
    ])
    .optional(),

  /** Date range filter */
  dateFrom: z.string().datetime().optional(),
  dateTo: z.string().datetime().optional(),
});

export type EvidenceSearchQuery = z.infer<typeof EvidenceSearchQuerySchema>;

// ============================================================================
// Entity Search Query Schema
// ============================================================================

export const EntitySearchQuerySchema = BaseSearchQuerySchema.extend({
  /** Filter by entity type */
  entityType: z
    .enum(["person", "organization", "location", "event", "document", "claim"])
    .optional(),

  /** Filter by case ID */
  caseId: z.string().uuid().optional(),
});

export type EntitySearchQuery = z.infer<typeof EntitySearchQuerySchema>;

// ============================================================================
// Suggestion Query Schema
// ============================================================================

export const SuggestionQuerySchema = z.object({
  /** Partial query for suggestions */
  q: z.string().min(1).max(100),

  /** Maximum suggestions to return */
  limit: z.coerce.number().int().positive().max(20).default(5),

  /** Types to suggest from */
  types: z
    .union([
      SearchTypeEnum,
      z.array(SearchTypeEnum),
      z.string().transform((val) => val.split(",").map((t) => t.trim())),
    ])
    .optional()
    .default(["all"]),
});

export type SuggestionQuery = z.infer<typeof SuggestionQuerySchema>;

// ============================================================================
// Validation Functions
// ============================================================================

export function validateUnifiedSearchQuery(data: unknown): UnifiedSearchQuery {
  return UnifiedSearchQuerySchema.parse(data);
}

export function validateCaseSearchQuery(data: unknown): CaseSearchQuery {
  return CaseSearchQuerySchema.parse(data);
}

export function validateEvidenceSearchQuery(
  data: unknown,
): EvidenceSearchQuery {
  return EvidenceSearchQuerySchema.parse(data);
}

export function validateEntitySearchQuery(data: unknown): EntitySearchQuery {
  return EntitySearchQuerySchema.parse(data);
}

export function validateSuggestionQuery(data: unknown): SuggestionQuery {
  return SuggestionQuerySchema.parse(data);
}

// ============================================================================
// Parsed Query Types
// ============================================================================

export interface ParsedSearchQuery {
  /** Main search text after filter extraction */
  text: string;
  /** Exact phrases to match */
  exactPhrases: string[];
  /** Terms to exclude */
  excludedTerms: string[];
  /** Filter conditions */
  filters: QueryFilterCondition[];
  /** Original raw query */
  raw: string;
  /** Whether to use OR logic (default AND) */
  useOr: boolean;
}

export interface QueryFilterCondition {
  field: string;
  operator: "eq" | "neq" | "gt" | "lt" | "gte" | "lte" | "contains" | "range";
  value: string | { from?: string; to?: string };
}

/**
 * Parses advanced query syntax into structured query object
 * @param query - Raw query string
 * @returns Parsed query with filters extracted
 */
export function parseAdvancedQuery(query: string): ParsedSearchQuery {
  const result: ParsedSearchQuery = {
    text: query,
    exactPhrases: [],
    excludedTerms: [],
    filters: [],
    raw: query,
    useOr: false,
  };

  let working = query;

  // Extract exact phrases ("quoted text")
  const phraseRegex = /"([^"]+)"/g;
  let phraseMatch: RegExpExecArray | null;
  while ((phraseMatch = phraseRegex.exec(working)) !== null) {
    result.exactPhrases.push(phraseMatch[1]);
  }
  working = working.replace(phraseRegex, " ").trim();

  // Check for OR logic
  if (/\bOR\b/i.test(working)) {
    result.useOr = true;
    working = working.replace(/\bOR\b/gi, " ");
  }

  // Extract excluded terms (-term)
  const excludeRegex = /-(\w+)/g;
  let excludeMatch: RegExpExecArray | null;
  while ((excludeMatch = excludeRegex.exec(working)) !== null) {
    result.excludedTerms.push(excludeMatch[1]);
  }
  working = working.replace(excludeRegex, " ").trim();

  // Extract field filters (field:value or field:"quoted value")
  const filterRegex = /(\w+):(?:"([^"]+)"|(\S+))/g;
  let filterMatch: RegExpExecArray | null;
  while ((filterMatch = filterRegex.exec(working)) !== null) {
    const field = filterMatch[1];
    const value = filterMatch[2] || filterMatch[3];

    // Handle date range syntax (date:2024-01-01..2024-12-31)
    if (field === "date" && value.includes("..")) {
      const [from, to] = value.split("..");
      result.filters.push({
        field: "date",
        operator: "range",
        value: { from: from || undefined, to: to || undefined },
      });
    } else {
      result.filters.push({
        field,
        operator: "eq",
        value,
      });
    }
  }
  working = working.replace(filterRegex, " ").trim();

  // Clean up remaining text
  result.text = working.replace(/\s+/g, " ").trim();

  return result;
}
