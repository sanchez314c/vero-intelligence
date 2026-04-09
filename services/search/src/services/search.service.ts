/**
 * @fileoverview Unified Search Service - Main search orchestration
 * @module @vero/search-service/services/search
 */

import {
  Injectable,
  Logger,
  OnModuleInit,
  OnModuleDestroy,
} from "@nestjs/common";
import {
  // Search Manager
  SearchManager,
  initializeSearchManager,
  getSearchManager,
  type SearchManagerConfig,
  type UnifiedSearchOptions as DbUnifiedSearchOptions,
  type IndexName,

  // Search helpers
  extractFacets,
  paginateResults,

  // Index types
  type EvidenceSearchResult as DbEvidenceSearchResult,
  type EntitySearchResult as DbEntitySearchResult,
  type CaseSearchResult as DbCaseSearchResult,
  type EvidenceSearchOptions,
  type EntitySearchOptions,
  type CaseSearchOptions,
} from "@vero/db/search";

import {
  type UnifiedSearchQuery,
  type CaseSearchQuery,
  type EvidenceSearchQuery,
  type EntitySearchQuery,
  type ParsedSearchQuery,
  parseAdvancedQuery,
} from "../dto/search-query.dto";

import {
  type SearchResponse,
  type CaseSearchResponse,
  type EvidenceSearchResponse,
  type EntitySearchResponse,
  type UnifiedSearchResultItem,
  type CaseSearchResult,
  type EvidenceSearchResult,
  type EntitySearchResult,
  type Facet,
  type Highlight,
  createPagination,
  createHighlight,
} from "../dto/search-result.dto";

/**
 * SearchService
 *
 * Provides unified search functionality across all VERO indexes:
 * - Cases
 * - Evidence
 * - Entities (graph nodes)
 *
 * Features:
 * - Advanced query syntax parsing
 * - Fuzzy and prefix matching
 * - Result highlighting
 * - Faceted search
 * - Pagination
 * - Multi-index unified search
 */
@Injectable()
export class SearchService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(SearchService.name);
  private manager: SearchManager | null = null;

  async onModuleInit(): Promise<void> {
    this.logger.log("Initializing SearchService...");

    const config: SearchManagerConfig = {
      indexPath: process.env["SEARCH_INDEX_PATH"] || "./data/search-indexes",
      autoLoad: true,
      autoSave: process.env["SEARCH_AUTO_SAVE"] === "true",
      autoSaveDebounce: parseInt(
        process.env["SEARCH_AUTO_SAVE_DEBOUNCE"] || "5000",
        10,
      ),
    };

    try {
      this.manager = await initializeSearchManager(config);
      this.logger.log("SearchService initialized successfully");
    } catch (error) {
      this.logger.error("Failed to initialize SearchService", error);
      throw error;
    }
  }

  async onModuleDestroy(): Promise<void> {
    this.logger.log("Shutting down SearchService...");

    if (this.manager) {
      await this.manager.shutdown();
      this.manager = null;
    }

    this.logger.log("SearchService shutdown complete");
  }

  /**
   * Gets the search manager, initializing if necessary
   */
  private getManager(): SearchManager {
    if (!this.manager) {
      this.manager = getSearchManager();
    }
    return this.manager;
  }

  // ==========================================================================
  // Unified Search
  // ==========================================================================

  /**
   * Performs unified search across all or specified indexes
   */
  async search(query: UnifiedSearchQuery): Promise<SearchResponse> {
    const startTime = Date.now();
    const manager = this.getManager();

    // Parse advanced query syntax
    const parsed = parseAdvancedQuery(query.q);

    // Determine which indexes to search
    const indexes = this.resolveIndexes(query.types);

    // Build search options
    const searchOptions: DbUnifiedSearchOptions = {
      indexes,
      limit: query.limit,
      offset: (query.page - 1) * query.limit,
      fuzzy: query.fuzzy ? (query.fuzzyThreshold ?? 0.2) : false,
      prefix: query.prefix,
    };

    // Execute search
    const searchQuery = this.buildSearchQuery(parsed);
    const rawResults = manager.search(searchQuery, searchOptions);

    // Transform results to unified format
    const results: UnifiedSearchResultItem[] = [];

    // Add case results
    for (const caseResult of rawResults.cases) {
      results.push(this.transformCaseResult(caseResult, parsed, query));
    }

    // Add evidence results
    for (const evidenceResult of rawResults.evidence) {
      results.push(this.transformEvidenceResult(evidenceResult, parsed, query));
    }

    // Add entity results
    for (const entityResult of rawResults.entities) {
      results.push(this.transformEntityResult(entityResult, parsed, query));
    }

    // Sort combined results by score
    results.sort((a, b) => b.score - a.score);

    // Apply any additional filters
    const filteredResults = this.applyQueryFilters(results, parsed, query);

    // Paginate
    const paginated = paginateResults(filteredResults, query.page, query.limit);

    // Extract facets
    const facets = this.extractResultFacets(filteredResults);

    return {
      results: paginated.items,
      pagination: createPagination(
        paginated.total,
        paginated.page,
        paginated.limit,
      ),
      facets,
      query: {
        raw: query.q,
        parsed: searchQuery,
        took: Date.now() - startTime,
      },
    };
  }

  // ==========================================================================
  // Type-Specific Search
  // ==========================================================================

  /**
   * Searches only cases
   */
  async searchCases(query: CaseSearchQuery): Promise<CaseSearchResponse> {
    const startTime = Date.now();
    const manager = this.getManager();

    const parsed = parseAdvancedQuery(query.q);
    const searchQuery = this.buildSearchQuery(parsed);

    const options: CaseSearchOptions = {
      fuzzy: query.fuzzy ? (query.fuzzyThreshold ?? 0.2) : false,
      prefix: query.prefix,
      limit: query.limit,
      offset: (query.page - 1) * query.limit,
      status: query.status,
    };

    const rawResults = manager.searchCases(searchQuery, options);

    // Transform and filter results
    const results: CaseSearchResult[] = rawResults
      .map((r) => this.transformCaseResult(r, parsed, query))
      .filter((r): r is CaseSearchResult => this.matchesCaseFilters(r, query));

    // Paginate
    const paginated = paginateResults(results, query.page, query.limit);

    // Extract facets
    const facets: Facet[] = [
      {
        field: "status",
        values: extractFacets(results, "status"),
      },
    ];

    return {
      results: paginated.items,
      pagination: createPagination(
        paginated.total,
        paginated.page,
        paginated.limit,
      ),
      facets,
      query: {
        raw: query.q,
        parsed: searchQuery,
        took: Date.now() - startTime,
      },
    };
  }

  /**
   * Searches only evidence
   */
  async searchEvidence(
    query: EvidenceSearchQuery,
  ): Promise<EvidenceSearchResponse> {
    const startTime = Date.now();
    const manager = this.getManager();

    const parsed = parseAdvancedQuery(query.q);
    const searchQuery = this.buildSearchQuery(parsed);

    const options: EvidenceSearchOptions = {
      fuzzy: query.fuzzy ? (query.fuzzyThreshold ?? 0.2) : false,
      prefix: query.prefix,
      limit: query.limit,
      offset: (query.page - 1) * query.limit,
      caseId: query.caseId,
      type: query.type,
    };

    const rawResults = manager.searchEvidence(searchQuery, options);

    // Transform and filter results
    const results: EvidenceSearchResult[] = rawResults
      .map((r) => this.transformEvidenceResult(r, parsed, query))
      .filter((r): r is EvidenceSearchResult =>
        this.matchesEvidenceFilters(r, query),
      );

    // Paginate
    const paginated = paginateResults(results, query.page, query.limit);

    // Extract facets
    const facets: Facet[] = [
      {
        field: "type",
        values: extractFacets(results, "type"),
      },
    ];

    return {
      results: paginated.items,
      pagination: createPagination(
        paginated.total,
        paginated.page,
        paginated.limit,
      ),
      facets,
      query: {
        raw: query.q,
        parsed: searchQuery,
        took: Date.now() - startTime,
      },
    };
  }

  /**
   * Searches only entities
   */
  async searchEntities(
    query: EntitySearchQuery,
  ): Promise<EntitySearchResponse> {
    const startTime = Date.now();
    const manager = this.getManager();

    const parsed = parseAdvancedQuery(query.q);
    const searchQuery = this.buildSearchQuery(parsed);

    const options: EntitySearchOptions = {
      fuzzy: query.fuzzy ? (query.fuzzyThreshold ?? 0.2) : false,
      prefix: query.prefix,
      limit: query.limit,
      offset: (query.page - 1) * query.limit,
      type: query.entityType,
    };

    const rawResults = manager.searchEntities(searchQuery, options);

    // Transform and filter results
    const results: EntitySearchResult[] = rawResults
      .map((r) => this.transformEntityResult(r, parsed, query))
      .filter((r): r is EntitySearchResult =>
        this.matchesEntityFilters(r, query),
      );

    // Paginate
    const paginated = paginateResults(results, query.page, query.limit);

    // Extract facets
    const facets: Facet[] = [
      {
        field: "entityType",
        values: extractFacets(results, "entityType"),
      },
    ];

    return {
      results: paginated.items,
      pagination: createPagination(
        paginated.total,
        paginated.page,
        paginated.limit,
      ),
      facets,
      query: {
        raw: query.q,
        parsed: searchQuery,
        took: Date.now() - startTime,
      },
    };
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
      evidence: "evidence",
      entities: "entities",
    };

    return typeArray
      .map((t) => indexMap[t])
      .filter((i): i is IndexName => i !== undefined);
  }

  /**
   * Builds search query string from parsed query
   */
  private buildSearchQuery(parsed: ParsedSearchQuery): string {
    let query = parsed.text;

    // Add exact phrases
    for (const phrase of parsed.exactPhrases) {
      query += ` "${phrase}"`;
    }

    return query.trim();
  }

  /**
   * Transforms database case result to DTO
   */
  private transformCaseResult(
    result: DbCaseSearchResult,
    parsed: ParsedSearchQuery,
    query: { highlight?: boolean; highlightContext?: number },
  ): CaseSearchResult {
    const highlights: Highlight[] = [];
    const matchedTerms = this.extractMatchedTerms(parsed);

    if (query.highlight && result.title) {
      highlights.push(
        createHighlight(
          "title",
          result.title,
          matchedTerms,
          query.highlightContext,
        ),
      );
    }

    return {
      id: result.id,
      score: result.score,
      resultType: "case",
      title: result.title || "",
      status: result.status || "active",
      highlights: highlights.length > 0 ? highlights : undefined,
      matchedTerms: matchedTerms.length > 0 ? matchedTerms : undefined,
    };
  }

  /**
   * Transforms database evidence result to DTO
   */
  private transformEvidenceResult(
    result: DbEvidenceSearchResult,
    parsed: ParsedSearchQuery,
    query: { highlight?: boolean; highlightContext?: number },
  ): EvidenceSearchResult {
    const highlights: Highlight[] = [];
    const matchedTerms = this.extractMatchedTerms(parsed);

    if (query.highlight && result.title) {
      highlights.push(
        createHighlight(
          "title",
          result.title,
          matchedTerms,
          query.highlightContext,
        ),
      );
    }

    return {
      id: result.id,
      score: result.score,
      resultType: "evidence",
      title: result.title || "",
      type: (result.type as EvidenceSearchResult["type"]) || "document",
      caseId: result.caseId || "",
      highlights: highlights.length > 0 ? highlights : undefined,
      matchedTerms: matchedTerms.length > 0 ? matchedTerms : undefined,
    };
  }

  /**
   * Transforms database entity result to DTO
   */
  private transformEntityResult(
    result: DbEntitySearchResult,
    parsed: ParsedSearchQuery,
    query: { highlight?: boolean; highlightContext?: number },
  ): EntitySearchResult {
    const highlights: Highlight[] = [];
    const matchedTerms = this.extractMatchedTerms(parsed);

    if (query.highlight && result.name) {
      highlights.push(
        createHighlight(
          "name",
          result.name,
          matchedTerms,
          query.highlightContext,
        ),
      );
    }

    return {
      id: result.id,
      score: result.score,
      resultType: "entity",
      name: result.name || "",
      entityType: (result.type as EntitySearchResult["entityType"]) || "person",
      highlights: highlights.length > 0 ? highlights : undefined,
      matchedTerms: matchedTerms.length > 0 ? matchedTerms : undefined,
    };
  }

  /**
   * Extracts matched terms from parsed query
   */
  private extractMatchedTerms(parsed: ParsedSearchQuery): string[] {
    const terms = parsed.text.split(/\s+/).filter((t) => t.length > 0);
    return [...terms, ...parsed.exactPhrases];
  }

  /**
   * Applies query filters to results
   */
  private applyQueryFilters(
    results: UnifiedSearchResultItem[],
    parsed: ParsedSearchQuery,
    query: UnifiedSearchQuery,
  ): UnifiedSearchResultItem[] {
    let filtered = results;

    // Apply case ID filter
    if (query.caseId) {
      filtered = filtered.filter((r) => {
        if (r.resultType === "evidence") {
          return r.caseId === query.caseId;
        }
        if (r.resultType === "case") {
          return r.id === query.caseId;
        }
        return true;
      });
    }

    // Apply exclusion filters
    if (parsed.excludedTerms.length > 0) {
      filtered = filtered.filter((r) => {
        const textToCheck = this.getSearchableText(r).toLowerCase();
        return !parsed.excludedTerms.some((term) =>
          textToCheck.includes(term.toLowerCase()),
        );
      });
    }

    // Apply field filters from query syntax
    for (const filter of parsed.filters) {
      if (filter.field === "type" && filter.operator === "eq") {
        filtered = filtered.filter((r) => {
          const value = filter.value as string;
          if (value === "case" || value === "cases")
            return r.resultType === "case";
          if (value === "evidence") return r.resultType === "evidence";
          if (value === "entity" || value === "entities")
            return r.resultType === "entity";
          return true;
        });
      }
    }

    return filtered;
  }

  /**
   * Gets searchable text from a result for filtering
   */
  private getSearchableText(result: UnifiedSearchResultItem): string {
    switch (result.resultType) {
      case "case":
        return `${result.title} ${result.description || ""}`;
      case "evidence":
        return `${result.title} ${result.description || ""}`;
      case "entity":
        return `${result.name} ${result.description || ""}`;
    }
  }

  /**
   * Checks if case result matches query filters
   */
  private matchesCaseFilters(
    result: CaseSearchResult,
    query: CaseSearchQuery,
  ): boolean {
    if (query.status && result.status !== query.status) {
      return false;
    }
    return true;
  }

  /**
   * Checks if evidence result matches query filters
   */
  private matchesEvidenceFilters(
    result: EvidenceSearchResult,
    query: EvidenceSearchQuery,
  ): boolean {
    if (query.caseId && result.caseId !== query.caseId) {
      return false;
    }
    if (query.type && result.type !== query.type) {
      return false;
    }
    return true;
  }

  /**
   * Checks if entity result matches query filters
   */
  private matchesEntityFilters(
    result: EntitySearchResult,
    query: EntitySearchQuery,
  ): boolean {
    if (query.entityType && result.entityType !== query.entityType) {
      return false;
    }
    return true;
  }

  /**
   * Extracts facets from combined results
   */
  private extractResultFacets(results: UnifiedSearchResultItem[]): Facet[] {
    const facets: Facet[] = [];

    // Result type facet
    const typeFacet: Facet = {
      field: "resultType",
      values: extractFacets(results, "resultType"),
    };
    facets.push(typeFacet);

    // Status facet for cases
    const cases = results.filter(
      (r): r is CaseSearchResult => r.resultType === "case",
    );
    if (cases.length > 0) {
      facets.push({
        field: "status",
        values: extractFacets(cases, "status"),
      });
    }

    // Type facet for evidence
    const evidence = results.filter(
      (r): r is EvidenceSearchResult => r.resultType === "evidence",
    );
    if (evidence.length > 0) {
      facets.push({
        field: "evidenceType",
        values: extractFacets(evidence, "type"),
      });
    }

    // Entity type facet
    const entities = results.filter(
      (r): r is EntitySearchResult => r.resultType === "entity",
    );
    if (entities.length > 0) {
      facets.push({
        field: "entityType",
        values: extractFacets(entities, "entityType"),
      });
    }

    return facets;
  }
}
