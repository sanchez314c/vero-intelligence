/**
 * Search DTOs - Data Transfer Objects for search operations
 */

/**
 * Document to be indexed
 */
export interface IndexDocumentDto {
  id?: string;
  content: string;
  title?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Single search result hit
 */
export interface SearchHit {
  id: string;
  title: string;
  snippet: string;
  score: number;
  metadata?: Record<string, unknown>;
}

/**
 * Search response
 */
export interface SearchResultDto {
  query: string;
  total: number;
  results: SearchHit[];
  timestamp: string;
}

/**
 * Autocomplete suggestion response
 */
export interface SuggestionDto {
  prefix: string;
  suggestions: string[];
  timestamp: string;
}

/**
 * Health check response
 */
export interface HealthResponseDto {
  status: "healthy" | "degraded" | "unhealthy";
  service: string;
  indexedDocuments: number;
  uptime: number;
  timestamp: string;
}
