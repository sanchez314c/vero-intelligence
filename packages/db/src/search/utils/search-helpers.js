/**
 * @fileoverview Search utility functions - query builders, filters, highlighting
 * @module @vero/db/search/utils
 */
import { z } from "zod";
import { PAGINATION_DEFAULTS, expandWithSynonyms, } from "../config/search-settings.js";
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
export function parseQuery(queryString) {
    const filters = [];
    let text = queryString;
    // Extract filters from query
    let match;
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
export function buildQuery(text, options = {}) {
    if (!text || text.trim().length === 0) {
        return "";
    }
    const { expandSynonyms = false, combineWith = "OR" } = options;
    // Extract quoted phrases (keep them intact)
    const phrases = [];
    let processedText = text.replace(QUOTED_PHRASE_PATTERN, (_match, phrase) => {
        phrases.push(phrase);
        return `__PHRASE_${phrases.length - 1}__`;
    });
    // Split into terms
    let terms = processedText.split(/\s+/).filter((t) => t.length > 0);
    // Expand with synonyms if requested
    if (expandSynonyms) {
        const expandedTerms = [];
        for (const term of terms) {
            if (term.startsWith("__PHRASE_")) {
                expandedTerms.push(term);
            }
            else {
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
export function createFilterFunction(filters) {
    if (filters.length === 0) {
        return () => true;
    }
    return (result) => {
        const doc = result;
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
export function highlightMatches(text, matches, options = {}) {
    if (!text || !matches || matches.length === 0) {
        return text;
    }
    const { tag = "mark", className = "", contextLength } = options;
    const openTag = className ? `<${tag} class="${className}">` : `<${tag}>`;
    const closeTag = `</${tag}>`;
    // Handle string matches (search terms)
    if (typeof matches[0] === "string") {
        const terms = matches;
        let result = text;
        for (const term of terms) {
            const regex = new RegExp(`(${escapeRegex(term)})`, "gi");
            result = result.replace(regex, `${openTag}$1${closeTag}`);
        }
        // Apply context length if specified
        if (contextLength && result.includes(openTag)) {
            return extractContextAroundMatches(result, openTag, closeTag, contextLength);
        }
        return result;
    }
    // Handle position-based matches
    const positions = matches;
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
        return extractContextAroundMatches(result, openTag, closeTag, contextLength);
    }
    return result;
}
/**
 * Extracts context around highlighted matches
 */
function extractContextAroundMatches(text, openTag, closeTag, contextLength) {
    const firstMatch = text.indexOf(openTag);
    const lastMatch = text.lastIndexOf(closeTag);
    if (firstMatch === -1) {
        return text.slice(0, contextLength * 2) + "...";
    }
    const start = Math.max(0, firstMatch - contextLength);
    const end = Math.min(text.length, lastMatch + closeTag.length + contextLength);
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
function escapeRegex(str) {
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
export function extractFacets(results, field) {
    const facetMap = new Map();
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
export function extractMultipleFacets(results, fields) {
    const facets = {};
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
export function paginateResults(results, page = PAGINATION_DEFAULTS.page, limit = PAGINATION_DEFAULTS.limit) {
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
/**
 * Sorts results by a field
 *
 * @param results - Array of results to sort
 * @param sortOptions - Sort configuration
 * @returns Sorted array (new array, doesn't mutate input)
 */
export function sortResults(results, sortOptions) {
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
            const comparison = typeof aVal === "string"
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
        .array(z.object({
        field: z.string(),
        direction: z.enum(["asc", "desc"]),
    }))
        .optional(),
    expandSynonyms: z.boolean().optional().default(false),
});
/**
 * Validates and normalizes a search request
 *
 * @param request - Raw search request
 * @returns Validated and normalized request
 */
export function validateSearchRequest(request) {
    return SearchRequestSchema.parse(request);
}
/**
 * Combines multiple search results arrays, deduplicating by ID
 *
 * @param resultSets - Arrays of results to combine
 * @param idField - Field to use for deduplication
 * @returns Combined and deduplicated results
 */
export function combineResults(resultSets, idField = "id") {
    const seen = new Set();
    const combined = [];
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
export function adjustScore(baseScore, boosts) {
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
//# sourceMappingURL=search-helpers.js.map