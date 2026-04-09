import { Injectable, Logger } from "@nestjs/common";
import { IndexDocumentDto, SearchHit } from "./search.dto";

/**
 * Document stored in the search index
 */
interface IndexedDocument {
  id: string;
  content: string;
  title?: string;
  metadata?: Record<string, unknown>;
  indexedAt: Date;
  tokens: string[];
}

/**
 * SearchService - In-memory search implementation
 * Provides document indexing, full-text search, and autocomplete functionality
 */
@Injectable()
export class SearchService {
  private readonly logger = new Logger(SearchService.name);
  private readonly documents: Map<string, IndexedDocument> = new Map();
  private readonly suggestionIndex: Map<string, Set<string>> = new Map();
  private documentCounter = 0;

  /**
   * Search across all indexed documents
   * Uses simple token matching with relevance scoring
   */
  async search(query: string): Promise<SearchHit[]> {
    this.logger.log(`Executing search for: "${query}"`);

    const queryTokens = this.tokenize(query.toLowerCase());
    const results: SearchHit[] = [];

    for (const [id, doc] of this.documents) {
      const score = this.calculateScore(queryTokens, doc.tokens);

      if (score > 0) {
        const snippet = this.generateSnippet(doc.content, queryTokens);
        results.push({
          id,
          title: doc.title || this.generateTitle(doc.content),
          snippet,
          score,
          metadata: doc.metadata,
        });
      }
    }

    // Sort by relevance score descending
    results.sort((a, b) => b.score - a.score);

    this.logger.log(`Search returned ${results.length} results`);
    return results;
  }

  /**
   * Index a new document for searching
   */
  async indexDocument(document: IndexDocumentDto): Promise<string> {
    const id = document.id || this.generateDocumentId();
    const tokens = this.tokenize(document.content.toLowerCase());

    const indexedDoc: IndexedDocument = {
      id,
      content: document.content,
      title: document.title,
      metadata: document.metadata,
      indexedAt: new Date(),
      tokens,
    };

    this.documents.set(id, indexedDoc);
    this.updateSuggestionIndex(tokens);

    this.logger.log(`Indexed document: ${id}`);
    return id;
  }

  /**
   * Get autocomplete suggestions based on prefix
   */
  async getSuggestions(prefix: string): Promise<string[]> {
    this.logger.log(`Getting suggestions for: "${prefix}"`);

    const normalizedPrefix = prefix.toLowerCase();
    const suggestions: Set<string> = new Set();

    // Find all tokens that start with the prefix
    for (const [token] of this.suggestionIndex) {
      if (token.startsWith(normalizedPrefix)) {
        suggestions.add(token);
        if (suggestions.size >= 10) break;
      }
    }

    return Array.from(suggestions).sort();
  }

  /**
   * Get service health status
   */
  async getHealth(): Promise<{
    status: "healthy" | "degraded" | "unhealthy";
    documentCount: number;
  }> {
    return {
      status: "healthy",
      documentCount: this.documents.size,
    };
  }

  /**
   * Tokenize text into searchable terms
   */
  private tokenize(text: string): string[] {
    return text
      .replace(/[^\w\s]/g, " ")
      .split(/\s+/)
      .filter((token) => token.length > 2)
      .map((token) => token.toLowerCase());
  }

  /**
   * Calculate relevance score between query tokens and document tokens
   */
  private calculateScore(queryTokens: string[], docTokens: string[]): number {
    if (queryTokens.length === 0 || docTokens.length === 0) {
      return 0;
    }

    let matchCount = 0;
    const docTokenSet = new Set(docTokens);

    for (const queryToken of queryTokens) {
      // Exact match
      if (docTokenSet.has(queryToken)) {
        matchCount += 2;
        continue;
      }

      // Partial match
      for (const docToken of docTokens) {
        if (docToken.includes(queryToken) || queryToken.includes(docToken)) {
          matchCount += 1;
          break;
        }
      }
    }

    // Normalize score by query length
    return matchCount / queryTokens.length;
  }

  /**
   * Generate a snippet from content highlighting matching terms
   */
  private generateSnippet(content: string, queryTokens: string[]): string {
    const maxLength = 200;
    const words = content.split(/\s+/);

    // Find first occurrence of any query token
    let startIndex = 0;
    for (let i = 0; i < words.length; i++) {
      const wordLower = words[i].toLowerCase();
      if (queryTokens.some((token) => wordLower.includes(token))) {
        startIndex = Math.max(0, i - 5);
        break;
      }
    }

    const snippetWords = words.slice(startIndex, startIndex + 30);
    let snippet = snippetWords.join(" ");

    if (snippet.length > maxLength) {
      snippet = snippet.substring(0, maxLength) + "...";
    }

    if (startIndex > 0) {
      snippet = "..." + snippet;
    }

    return snippet;
  }

  /**
   * Generate a title from content if none provided
   */
  private generateTitle(content: string): string {
    const firstLine = content.split("\n")[0].trim();
    return firstLine.length > 60
      ? firstLine.substring(0, 60) + "..."
      : firstLine;
  }

  /**
   * Generate unique document ID
   */
  private generateDocumentId(): string {
    this.documentCounter++;
    return `doc_${Date.now()}_${this.documentCounter}`;
  }

  /**
   * Update the suggestion index with new tokens
   */
  private updateSuggestionIndex(tokens: string[]): void {
    for (const token of tokens) {
      if (!this.suggestionIndex.has(token)) {
        this.suggestionIndex.set(token, new Set());
      }
      this.suggestionIndex.get(token)!.add(token);
    }
  }
}
