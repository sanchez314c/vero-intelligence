/**
 * @fileoverview Suggestion Service - Autocomplete and search suggestions
 * @module @vero/search-service/services/suggestion
 */

import { Injectable, Logger } from "@nestjs/common";
import {
  getSearchManager,
  SearchManager,
  type IndexName,
} from "@vero/db/search";

import { type SuggestionQuery, type SearchType } from "../dto/search-query.dto";

import {
  type SuggestionResponse,
  type SuggestionItem,
} from "../dto/search-result.dto";

/**
 * SuggestionService
 *
 * Provides autocomplete and search suggestion functionality:
 * - Real-time suggestions as user types
 * - Multi-index suggestion aggregation
 * - Weighted suggestion ranking
 * - Recent search tracking (optional)
 */
@Injectable()
export class SuggestionService {
  private readonly logger = new Logger(SuggestionService.name);

  /** Cache for recent suggestions to improve performance */
  private readonly suggestionCache = new Map<
    string,
    { suggestions: SuggestionItem[]; timestamp: number }
  >();

  /** Cache TTL in milliseconds */
  private readonly cacheTtl = 30000; // 30 seconds

  /** Maximum cache entries */
  private readonly maxCacheEntries = 1000;

  /**
   * Gets the search manager instance
   */
  private getManager(): SearchManager {
    return getSearchManager();
  }

  // ==========================================================================
  // Main Suggestion Methods
  // ==========================================================================

  /**
   * Gets search suggestions based on partial query
   */
  async getSuggestions(query: SuggestionQuery): Promise<SuggestionResponse> {
    const normalizedQuery = query.q.toLowerCase().trim();

    // Check cache first
    const cached = this.getCachedSuggestions(normalizedQuery, query.types);
    if (cached) {
      return {
        suggestions: cached.slice(0, query.limit),
        query: query.q,
      };
    }

    const manager = this.getManager();
    const suggestions: SuggestionItem[] = [];

    // Determine which indexes to get suggestions from
    const indexes = this.resolveIndexes(query.types);

    // Get suggestions from each index
    if (indexes.includes("cases")) {
      const caseSuggestions = manager.suggestCases(
        normalizedQuery,
        query.limit,
      );
      for (const text of caseSuggestions) {
        suggestions.push({
          text,
          type: "case",
          score: this.calculateSuggestionScore(text, normalizedQuery),
        });
      }
    }

    if (indexes.includes("evidence")) {
      const evidenceSuggestions = manager.suggestEvidence(
        normalizedQuery,
        query.limit,
      );
      for (const text of evidenceSuggestions) {
        suggestions.push({
          text,
          type: "evidence",
          score: this.calculateSuggestionScore(text, normalizedQuery),
        });
      }
    }

    if (indexes.includes("entities")) {
      const entitySuggestions = manager.suggestEntities(
        normalizedQuery,
        query.limit,
      );
      for (const text of entitySuggestions) {
        suggestions.push({
          text,
          type: "entity",
          score: this.calculateSuggestionScore(text, normalizedQuery),
        });
      }
    }

    // Sort by score and deduplicate
    const uniqueSuggestions = this.deduplicateSuggestions(suggestions);
    uniqueSuggestions.sort((a, b) => (b.score || 0) - (a.score || 0));

    // Cache the results
    this.cacheSuggestions(normalizedQuery, query.types, uniqueSuggestions);

    return {
      suggestions: uniqueSuggestions.slice(0, query.limit),
      query: query.q,
    };
  }

  /**
   * Gets suggestions for a specific index type
   */
  async getSuggestionsForType(
    query: string,
    type: "cases" | "evidence" | "entities",
    limit: number = 5,
  ): Promise<SuggestionResponse> {
    const normalizedQuery = query.toLowerCase().trim();
    const manager = this.getManager();
    const suggestions: SuggestionItem[] = [];

    let rawSuggestions: string[] = [];

    switch (type) {
      case "cases":
        rawSuggestions = manager.suggestCases(normalizedQuery, limit);
        break;
      case "evidence":
        rawSuggestions = manager.suggestEvidence(normalizedQuery, limit);
        break;
      case "entities":
        rawSuggestions = manager.suggestEntities(normalizedQuery, limit);
        break;
    }

    const typeMap: Record<string, SuggestionItem["type"]> = {
      cases: "case",
      evidence: "evidence",
      entities: "entity",
    };

    for (const text of rawSuggestions) {
      suggestions.push({
        text,
        type: typeMap[type],
        score: this.calculateSuggestionScore(text, normalizedQuery),
      });
    }

    suggestions.sort((a, b) => (b.score || 0) - (a.score || 0));

    return {
      suggestions: suggestions.slice(0, limit),
      query,
    };
  }

  /**
   * Gets combined suggestions with context-aware ranking
   */
  async getContextualSuggestions(
    query: string,
    context: {
      caseId?: string;
      recentTypes?: SearchType[];
      recentQueries?: string[];
    },
    limit: number = 10,
  ): Promise<SuggestionResponse> {
    const baseSuggestions = await this.getSuggestions({
      q: query,
      limit: limit * 2, // Get more to filter
      types: ["all"],
    });

    // Apply context-based boosting
    const boostedSuggestions = baseSuggestions.suggestions.map((suggestion) => {
      let boost = 1.0;

      // Boost suggestions matching recent types
      if (context.recentTypes?.includes(suggestion.type as SearchType)) {
        boost *= 1.5;
      }

      // Boost suggestions similar to recent queries
      if (context.recentQueries) {
        for (const recentQuery of context.recentQueries) {
          if (
            suggestion.text.toLowerCase().includes(recentQuery.toLowerCase())
          ) {
            boost *= 1.2;
            break;
          }
        }
      }

      return {
        ...suggestion,
        score: (suggestion.score || 0) * boost,
      };
    });

    // Re-sort by boosted score
    boostedSuggestions.sort((a, b) => (b.score || 0) - (a.score || 0));

    return {
      suggestions: boostedSuggestions.slice(0, limit),
      query,
    };
  }

  // ==========================================================================
  // Prefix Completion
  // ==========================================================================

  /**
   * Gets prefix completions for a partial word
   */
  async getPrefixCompletions(
    prefix: string,
    limit: number = 10,
  ): Promise<string[]> {
    if (prefix.length < 2) {
      return [];
    }

    const suggestions = await this.getSuggestions({
      q: prefix,
      limit: limit * 2,
      types: ["all"],
    });

    // Extract unique completion words
    const completions = new Set<string>();

    for (const suggestion of suggestions.suggestions) {
      const words = suggestion.text.toLowerCase().split(/\s+/);
      for (const word of words) {
        if (
          word.startsWith(prefix.toLowerCase()) &&
          word.length > prefix.length
        ) {
          completions.add(word);
        }
      }
    }

    return Array.from(completions).slice(0, limit);
  }

  // ==========================================================================
  // Private Helpers
  // ==========================================================================

  /**
   * Resolves query types to index names
   */
  private resolveIndexes(types: string | string[] | undefined): IndexName[] {
    const typeArray = Array.isArray(types) ? types : [types || "all"];

    if (typeArray.includes("all")) {
      return ["evidence", "entities", "cases"];
    }

    const indexMap: Record<string, IndexName> = {
      cases: "cases",
      case: "cases",
      evidence: "evidence",
      entities: "entities",
      entity: "entities",
    };

    return typeArray
      .map((t) => indexMap[t])
      .filter((i): i is IndexName => i !== undefined);
  }

  /**
   * Calculates relevance score for a suggestion
   */
  private calculateSuggestionScore(suggestion: string, query: string): number {
    const normalizedSuggestion = suggestion.toLowerCase();
    const normalizedQuery = query.toLowerCase();

    let score = 0;

    // Exact match boost
    if (normalizedSuggestion === normalizedQuery) {
      score += 100;
    }

    // Starts with query boost
    if (normalizedSuggestion.startsWith(normalizedQuery)) {
      score += 50;
    }

    // Contains query boost
    if (normalizedSuggestion.includes(normalizedQuery)) {
      score += 25;
    }

    // Word boundary match boost
    const words = normalizedSuggestion.split(/\s+/);
    for (const word of words) {
      if (word.startsWith(normalizedQuery)) {
        score += 30;
        break;
      }
    }

    // Shorter suggestions get a small boost (more specific)
    score += Math.max(0, 20 - suggestion.length);

    // Query coverage bonus
    const coverage = normalizedQuery.length / normalizedSuggestion.length;
    score += coverage * 10;

    return score;
  }

  /**
   * Deduplicates suggestions by text
   */
  private deduplicateSuggestions(
    suggestions: SuggestionItem[],
  ): SuggestionItem[] {
    const seen = new Map<string, SuggestionItem>();

    for (const suggestion of suggestions) {
      const key = suggestion.text.toLowerCase();
      const existing = seen.get(key);

      if (!existing || (suggestion.score || 0) > (existing.score || 0)) {
        seen.set(key, suggestion);
      }
    }

    return Array.from(seen.values());
  }

  /**
   * Gets cached suggestions if available and not expired
   */
  private getCachedSuggestions(
    query: string,
    types: string | string[] | undefined,
  ): SuggestionItem[] | null {
    const cacheKey = this.buildCacheKey(query, types);
    const cached = this.suggestionCache.get(cacheKey);

    if (cached && Date.now() - cached.timestamp < this.cacheTtl) {
      return cached.suggestions;
    }

    // Remove expired entry
    if (cached) {
      this.suggestionCache.delete(cacheKey);
    }

    return null;
  }

  /**
   * Caches suggestions for future requests
   */
  private cacheSuggestions(
    query: string,
    types: string | string[] | undefined,
    suggestions: SuggestionItem[],
  ): void {
    // Enforce cache size limit
    if (this.suggestionCache.size >= this.maxCacheEntries) {
      // Remove oldest entries
      const entriesToRemove = Math.floor(this.maxCacheEntries * 0.2);
      const entries = Array.from(this.suggestionCache.entries())
        .sort((a, b) => a[1].timestamp - b[1].timestamp)
        .slice(0, entriesToRemove);

      for (const [key] of entries) {
        this.suggestionCache.delete(key);
      }
    }

    const cacheKey = this.buildCacheKey(query, types);
    this.suggestionCache.set(cacheKey, {
      suggestions,
      timestamp: Date.now(),
    });
  }

  /**
   * Builds cache key from query and types
   */
  private buildCacheKey(
    query: string,
    types: string | string[] | undefined,
  ): string {
    const typeStr = Array.isArray(types)
      ? types.sort().join(",")
      : types || "all";
    return `${query}|${typeStr}`;
  }

  /**
   * Clears the suggestion cache
   */
  clearCache(): void {
    this.suggestionCache.clear();
    this.logger.log("Suggestion cache cleared");
  }
}
