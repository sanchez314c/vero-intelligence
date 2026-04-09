import {
  Controller,
  Get,
  Post,
  Query,
  Body,
  HttpCode,
  HttpStatus,
  BadRequestException,
} from "@nestjs/common";
import { SearchService } from "./search.service";
import {
  SearchResultDto,
  IndexDocumentDto,
  SuggestionDto,
  HealthResponseDto,
} from "./search.dto";

/**
 * SearchController - REST API for search operations
 * Handles document indexing, search queries, and autocomplete suggestions
 */
@Controller("search")
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  /**
   * GET /search?q=query
   * Search across all indexed content
   */
  @Get()
  async search(@Query("q") query: string): Promise<SearchResultDto> {
    if (!query || query.trim().length === 0) {
      throw new BadRequestException('Query parameter "q" is required');
    }

    const results = await this.searchService.search(query.trim());
    return {
      query: query.trim(),
      total: results.length,
      results,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * POST /search/index
   * Index a new document for searching
   */
  @Post("index")
  @HttpCode(HttpStatus.CREATED)
  async indexDocument(
    @Body() document: IndexDocumentDto,
  ): Promise<{ success: boolean; documentId: string }> {
    if (!document.content || document.content.trim().length === 0) {
      throw new BadRequestException("Document content is required");
    }

    const documentId = await this.searchService.indexDocument(document);
    return {
      success: true,
      documentId,
    };
  }

  /**
   * GET /search/suggestions?q=prefix
   * Get autocomplete suggestions based on prefix
   */
  @Get("suggestions")
  async getSuggestions(@Query("q") prefix: string): Promise<SuggestionDto> {
    if (!prefix || prefix.trim().length === 0) {
      throw new BadRequestException(
        'Query parameter "q" is required for suggestions',
      );
    }

    const suggestions = await this.searchService.getSuggestions(prefix.trim());
    return {
      prefix: prefix.trim(),
      suggestions,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * GET /search/health
   * Health check endpoint for the search service
   */
  @Get("health")
  async healthCheck(): Promise<HealthResponseDto> {
    const health = await this.searchService.getHealth();
    return {
      status: health.status,
      service: "search",
      indexedDocuments: health.documentCount,
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    };
  }
}
