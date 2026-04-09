import type {
  AgentTaskResult,
  AggregatedResults,
  AgentResultData,
  SearchAgentResult,
  AnalyzeAgentResult,
  SynthesizeAgentResult,
  SearchResultItem,
  ExtractedEntity,
  ExtractedRelationship,
} from "../dto/agent-result.dto";

/**
 * Aggregation Strategy
 */
export type AggregationStrategy = "merge" | "compare" | "synthesize";

/**
 * Aggregation Options
 */
export interface AggregationOptions {
  strategy: AggregationStrategy;
  deduplicateResults?: boolean;
  mergeEntities?: boolean;
  combineRelationships?: boolean;
  resolveContradictions?: boolean;
  maxResults?: number;
}

/**
 * Default aggregation options
 */
const DEFAULT_AGGREGATION_OPTIONS: AggregationOptions = {
  strategy: "merge",
  deduplicateResults: true,
  mergeEntities: true,
  combineRelationships: true,
  resolveContradictions: false,
  maxResults: 100,
};

/**
 * Result Aggregator
 * Combines results from multiple agent tasks into unified outputs
 */
export class ResultAggregator {
  /**
   * Aggregate multiple task results
   */
  public aggregate(
    results: AgentTaskResult[],
    options: Partial<AggregationOptions> = {},
  ): AggregatedResults {
    const opts = { ...DEFAULT_AGGREGATION_OPTIONS, ...options };
    const startTime = Date.now();

    // Filter to only completed tasks with results
    const validResults = results.filter(
      (r) => r.state === "completed" && r.result,
    );

    if (validResults.length === 0) {
      throw new Error("No valid results to aggregate");
    }

    // Group results by type
    const resultsByType = this.groupResultsByType(validResults);

    // Aggregate based on strategy
    let combinedResults: AgentResultData;

    switch (opts.strategy) {
      case "merge":
        combinedResults = this.mergeResults(resultsByType, opts);
        break;
      case "compare":
        combinedResults = this.compareResults(resultsByType, opts);
        break;
      case "synthesize":
        combinedResults = this.synthesizeResults(resultsByType, opts);
        break;
      default:
        combinedResults = this.mergeResults(resultsByType, opts);
    }

    return {
      taskIds: results.map((r) => r.taskId),
      aggregationType: opts.strategy,
      combinedResults,
      individualResults: results,
      metadata: {
        aggregatedAt: new Date().toISOString(),
        totalExecutionTimeMs: Date.now() - startTime,
      },
    };
  }

  /**
   * Group results by their agent type
   */
  private groupResultsByType(results: AgentTaskResult[]): {
    search: SearchAgentResult[];
    analyze: AnalyzeAgentResult[];
    synthesize: SynthesizeAgentResult[];
  } {
    const groups = {
      search: [] as SearchAgentResult[],
      analyze: [] as AnalyzeAgentResult[],
      synthesize: [] as SynthesizeAgentResult[],
    };

    for (const result of results) {
      if (!result.result) continue;

      switch (result.result.type) {
        case "search":
          groups.search.push(result.result);
          break;
        case "analyze":
          groups.analyze.push(result.result);
          break;
        case "synthesize":
          groups.synthesize.push(result.result);
          break;
      }
    }

    return groups;
  }

  /**
   * Merge results strategy - combines all results into unified output
   */
  private mergeResults(
    groupedResults: ReturnType<typeof this.groupResultsByType>,
    options: AggregationOptions,
  ): AgentResultData {
    // Determine the primary result type based on what's available
    if (groupedResults.search.length > 0) {
      return this.mergeSearchResults(groupedResults.search, options);
    }

    if (groupedResults.analyze.length > 0) {
      return this.mergeAnalyzeResults(groupedResults.analyze, options);
    }

    if (groupedResults.synthesize.length > 0) {
      return this.mergeSynthesizeResults(groupedResults.synthesize, options);
    }

    throw new Error("No results available to merge");
  }

  /**
   * Merge multiple search results
   */
  private mergeSearchResults(
    results: SearchAgentResult[],
    options: AggregationOptions,
  ): SearchAgentResult {
    const allResults: SearchResultItem[] = [];
    const allSources = new Set<string>();
    let totalExecutionTime = 0;
    const queries: string[] = [];

    for (const result of results) {
      allResults.push(...result.results);
      result.sources.forEach((s) => allSources.add(s));
      totalExecutionTime += result.executionTimeMs;
      queries.push(result.query);
    }

    // Deduplicate if requested
    let mergedResults = options.deduplicateResults
      ? this.deduplicateSearchResults(allResults)
      : allResults;

    // Sort by relevance score
    mergedResults.sort((a, b) => b.relevanceScore - a.relevanceScore);

    // Limit results
    if (options.maxResults) {
      mergedResults = mergedResults.slice(0, options.maxResults);
    }

    return {
      type: "search",
      results: mergedResults,
      totalCount: mergedResults.length,
      query: queries.join(" OR "),
      executionTimeMs: totalExecutionTime,
      sources: Array.from(allSources),
    };
  }

  /**
   * Deduplicate search results based on ID and content similarity
   */
  private deduplicateSearchResults(
    results: SearchResultItem[],
  ): SearchResultItem[] {
    const seen = new Map<string, SearchResultItem>();

    for (const result of results) {
      const existing = seen.get(result.id);
      if (!existing || result.relevanceScore > existing.relevanceScore) {
        seen.set(result.id, result);
      }
    }

    return Array.from(seen.values());
  }

  /**
   * Merge multiple analyze results
   */
  private mergeAnalyzeResults(
    results: AnalyzeAgentResult[],
    options: AggregationOptions,
  ): AnalyzeAgentResult {
    const allEntities: ExtractedEntity[] = [];
    const allRelationships: ExtractedRelationship[] = [];
    const allFindings: NonNullable<AnalyzeAgentResult["keyFindings"]> = [];
    const allContradictions: NonNullable<AnalyzeAgentResult["contradictions"]> =
      [];
    const allTimeline: NonNullable<AnalyzeAgentResult["timeline"]> = [];
    let totalExecutionTime = 0;
    const summaries: string[] = [];

    for (const result of results) {
      if (result.entities) allEntities.push(...result.entities);
      if (result.relationships) allRelationships.push(...result.relationships);
      if (result.keyFindings) allFindings.push(...result.keyFindings);
      if (result.contradictions)
        allContradictions.push(...result.contradictions);
      if (result.timeline) allTimeline.push(...result.timeline);
      if (result.summary) summaries.push(result.summary);
      totalExecutionTime += result.executionTimeMs;
    }

    // Merge entities if requested
    const mergedEntities = options.mergeEntities
      ? this.mergeEntities(allEntities)
      : allEntities;

    // Merge relationships if requested
    const mergedRelationships = options.combineRelationships
      ? this.mergeRelationships(allRelationships)
      : allRelationships;

    // Sort timeline chronologically
    const sortedTimeline = [...allTimeline].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
    );

    return {
      type: "analyze",
      analysisType: "combined",
      summary: summaries.join("\n\n"),
      entities: mergedEntities,
      relationships: mergedRelationships,
      keyFindings: allFindings,
      contradictions: allContradictions,
      timeline: sortedTimeline,
      executionTimeMs: totalExecutionTime,
    };
  }

  /**
   * Merge entities, combining mentions of the same entity
   */
  private mergeEntities(entities: ExtractedEntity[]): ExtractedEntity[] {
    const entityMap = new Map<string, ExtractedEntity>();

    for (const entity of entities) {
      const key = `${entity.type}:${entity.name.toLowerCase()}`;
      const existing = entityMap.get(key);

      if (existing) {
        // Merge mentions
        existing.mentions.push(...entity.mentions);
        // Update confidence to max
        existing.confidence = Math.max(existing.confidence, entity.confidence);
        // Merge attributes
        existing.attributes = {
          ...existing.attributes,
          ...entity.attributes,
        };
      } else {
        entityMap.set(key, { ...entity });
      }
    }

    return Array.from(entityMap.values());
  }

  /**
   * Merge relationships, avoiding duplicates
   */
  private mergeRelationships(
    relationships: ExtractedRelationship[],
  ): ExtractedRelationship[] {
    const relMap = new Map<string, ExtractedRelationship>();

    for (const rel of relationships) {
      const key = `${rel.sourceEntity}:${rel.relationshipType}:${rel.targetEntity}`;
      const existing = relMap.get(key);

      if (existing) {
        existing.confidence = Math.max(existing.confidence, rel.confidence);
        existing.evidence = `${existing.evidence}; ${rel.evidence}`;
      } else {
        relMap.set(key, { ...rel });
      }
    }

    return Array.from(relMap.values());
  }

  /**
   * Merge multiple synthesize results
   */
  private mergeSynthesizeResults(
    results: SynthesizeAgentResult[],
    _options: AggregationOptions,
  ): SynthesizeAgentResult {
    const allContent: string[] = [];
    const allSections: NonNullable<
      SynthesizeAgentResult["structure"]
    >["sections"] = [];
    const allCitations: NonNullable<SynthesizeAgentResult["citations"]> = [];
    let totalExecutionTime = 0;
    let totalWordCount = 0;

    for (const result of results) {
      allContent.push(result.content);
      if (result.structure?.sections) {
        allSections.push(...result.structure.sections);
      }
      if (result.citations) {
        allCitations.push(...result.citations);
      }
      totalExecutionTime += result.executionTimeMs;
      if (result.metadata?.wordCount) {
        totalWordCount += result.metadata.wordCount;
      }
    }

    return {
      type: "synthesize",
      synthesisType: "merged",
      content: allContent.join("\n\n---\n\n"),
      structure: {
        sections: allSections,
      },
      citations: allCitations,
      metadata: {
        wordCount: totalWordCount,
        readingTimeMinutes: Math.ceil(totalWordCount / 200),
        complexity: "complex",
      },
      executionTimeMs: totalExecutionTime,
    };
  }

  /**
   * Compare results strategy - highlights differences between results
   */
  private compareResults(
    groupedResults: ReturnType<typeof this.groupResultsByType>,
    options: AggregationOptions,
  ): AgentResultData {
    // For comparison, we'll create an analysis result that highlights differences
    const comparison: AnalyzeAgentResult = {
      type: "analyze",
      analysisType: "comparison",
      summary: "Comparison analysis of multiple agent results",
      keyFindings: [],
      contradictions: [],
      executionTimeMs: 0,
    };

    // Compare search results if present
    if (groupedResults.search.length > 1) {
      const searchComparison = this.compareSearchResults(groupedResults.search);
      comparison.keyFindings?.push(...searchComparison.findings);
      comparison.contradictions?.push(...searchComparison.contradictions);
    }

    // Compare analyze results if present
    if (groupedResults.analyze.length > 1) {
      const analyzeComparison = this.compareAnalyzeResults(
        groupedResults.analyze,
      );
      comparison.keyFindings?.push(...analyzeComparison.findings);
      comparison.contradictions?.push(...analyzeComparison.contradictions);
    }

    // If no comparisons were made, fall back to merge
    if (!comparison.keyFindings?.length && !comparison.contradictions?.length) {
      return this.mergeResults(groupedResults, options);
    }

    return comparison;
  }

  /**
   * Compare multiple search results
   */
  private compareSearchResults(results: SearchAgentResult[]): {
    findings: NonNullable<AnalyzeAgentResult["keyFindings"]>;
    contradictions: NonNullable<AnalyzeAgentResult["contradictions"]>;
  } {
    const findings: NonNullable<AnalyzeAgentResult["keyFindings"]> = [];
    const contradictions: NonNullable<AnalyzeAgentResult["contradictions"]> =
      [];

    // Compare result counts
    const counts = results.map((r) => r.totalCount);
    const avgCount = counts.reduce((a, b) => a + b, 0) / counts.length;

    findings.push({
      finding: `Search queries returned an average of ${avgCount.toFixed(1)} results`,
      confidence: 1.0,
      supportingEvidence: results.map(
        (r) => `"${r.query}": ${r.totalCount} results`,
      ),
    });

    // Compare top results
    const topResultsByQuery = results.map((r) => ({
      query: r.query,
      topResults: r.results.slice(0, 5),
    }));

    const commonResults = this.findCommonResults(topResultsByQuery);
    if (commonResults.length > 0) {
      findings.push({
        finding: `${commonResults.length} results appeared in multiple searches`,
        confidence: 0.9,
        supportingEvidence: commonResults.map((r) => r.title),
      });
    }

    return { findings, contradictions };
  }

  /**
   * Find results that appear in multiple search queries
   */
  private findCommonResults(
    resultsByQuery: Array<{ query: string; topResults: SearchResultItem[] }>,
  ): SearchResultItem[] {
    const resultCount = new Map<
      string,
      { count: number; item: SearchResultItem }
    >();

    for (const { topResults } of resultsByQuery) {
      for (const result of topResults) {
        const existing = resultCount.get(result.id);
        if (existing) {
          existing.count++;
        } else {
          resultCount.set(result.id, { count: 1, item: result });
        }
      }
    }

    return Array.from(resultCount.values())
      .filter((r) => r.count > 1)
      .map((r) => r.item);
  }

  /**
   * Compare multiple analyze results
   */
  private compareAnalyzeResults(results: AnalyzeAgentResult[]): {
    findings: NonNullable<AnalyzeAgentResult["keyFindings"]>;
    contradictions: NonNullable<AnalyzeAgentResult["contradictions"]>;
  } {
    const findings: NonNullable<AnalyzeAgentResult["keyFindings"]> = [];
    const contradictions: NonNullable<AnalyzeAgentResult["contradictions"]> =
      [];

    // Compare entity counts
    const entityCounts = results.map((r) => r.entities?.length || 0);
    findings.push({
      finding: `Analyses extracted between ${Math.min(...entityCounts)} and ${Math.max(...entityCounts)} entities`,
      confidence: 1.0,
      supportingEvidence: entityCounts.map(
        (c, i) => `Analysis ${i + 1}: ${c} entities`,
      ),
    });

    // Find contradicting sentiments if present
    const sentiments = results
      .filter((r) => r.sentiment)
      .map((r) => r.sentiment!);
    if (sentiments.length > 1) {
      const labels = new Set(sentiments.map((s) => s.label));
      if (labels.size > 1) {
        contradictions.push({
          claim1: `Sentiment is ${sentiments[0].label}`,
          claim2: `Sentiment is ${sentiments[1].label}`,
          explanation:
            "Different analyses produced different sentiment assessments",
          severity: "moderate",
        });
      }
    }

    return { findings, contradictions };
  }

  /**
   * Synthesize results strategy - creates a unified synthesis from multiple results
   */
  private synthesizeResults(
    groupedResults: ReturnType<typeof this.groupResultsByType>,
    options: AggregationOptions,
  ): AgentResultData {
    // First merge all results
    const mergedSearch =
      groupedResults.search.length > 0
        ? this.mergeSearchResults(groupedResults.search, options)
        : null;

    const mergedAnalyze =
      groupedResults.analyze.length > 0
        ? this.mergeAnalyzeResults(groupedResults.analyze, options)
        : null;

    const mergedSynthesize =
      groupedResults.synthesize.length > 0
        ? this.mergeSynthesizeResults(groupedResults.synthesize, options)
        : null;

    // Create a unified synthesis
    const sections: NonNullable<
      SynthesizeAgentResult["structure"]
    >["sections"] = [];
    const citations: NonNullable<SynthesizeAgentResult["citations"]> = [];
    let totalExecutionTime = 0;

    if (mergedSearch) {
      sections.push({
        title: "Search Results",
        content: `Found ${mergedSearch.totalCount} relevant results across ${mergedSearch.sources.length} sources.`,
        sources: mergedSearch.sources,
      });
      totalExecutionTime += mergedSearch.executionTimeMs;
    }

    if (mergedAnalyze) {
      sections.push({
        title: "Analysis Findings",
        content: mergedAnalyze.summary || "Analysis completed.",
        sources: [],
      });

      if (mergedAnalyze.entities && mergedAnalyze.entities.length > 0) {
        sections.push({
          title: "Key Entities",
          content: mergedAnalyze.entities
            .slice(0, 10)
            .map((e) => `${e.type}: ${e.name}`)
            .join("\n"),
          sources: [],
        });
      }

      if (mergedAnalyze.keyFindings && mergedAnalyze.keyFindings.length > 0) {
        sections.push({
          title: "Key Findings",
          content: mergedAnalyze.keyFindings
            .map(
              (f) => `- ${f.finding} (confidence: ${f.confidence.toFixed(2)})`,
            )
            .join("\n"),
          sources: [],
        });
      }

      totalExecutionTime += mergedAnalyze.executionTimeMs;
    }

    if (mergedSynthesize) {
      sections.push({
        title: "Synthesis",
        content: mergedSynthesize.content,
        sources: [],
      });
      if (mergedSynthesize.citations) {
        citations.push(...mergedSynthesize.citations);
      }
      totalExecutionTime += mergedSynthesize.executionTimeMs;
    }

    const content = sections
      .map((s) => `## ${s.title}\n\n${s.content}`)
      .join("\n\n");
    const wordCount = content.split(/\s+/).length;

    return {
      type: "synthesize",
      synthesisType: "unified",
      content,
      structure: { sections },
      citations,
      metadata: {
        wordCount,
        readingTimeMinutes: Math.ceil(wordCount / 200),
        complexity: "complex",
      },
      executionTimeMs: totalExecutionTime,
    };
  }

  /**
   * Aggregate results for a specific case
   */
  public aggregateForCase(
    caseId: string,
    results: AgentTaskResult[],
    options?: Partial<AggregationOptions>,
  ): AggregatedResults {
    const caseResults = results.filter((r) => r.caseId === caseId);
    return this.aggregate(caseResults, options);
  }

  /**
   * Create summary statistics for a batch of results
   */
  public summarizeBatch(results: AgentTaskResult[]): {
    total: number;
    completed: number;
    failed: number;
    cancelled: number;
    pending: number;
    byType: Record<string, number>;
    avgExecutionTimeMs: number;
  } {
    const summary = {
      total: results.length,
      completed: 0,
      failed: 0,
      cancelled: 0,
      pending: 0,
      byType: {} as Record<string, number>,
      avgExecutionTimeMs: 0,
    };

    let totalTime = 0;
    let timeCount = 0;

    for (const result of results) {
      switch (result.state) {
        case "completed":
          summary.completed++;
          break;
        case "failed":
          summary.failed++;
          break;
        case "cancelled":
          summary.cancelled++;
          break;
        default:
          summary.pending++;
      }

      summary.byType[result.agentType] =
        (summary.byType[result.agentType] || 0) + 1;

      if (result.metrics.executionDurationMs) {
        totalTime += result.metrics.executionDurationMs;
        timeCount++;
      }
    }

    summary.avgExecutionTimeMs = timeCount > 0 ? totalTime / timeCount : 0;

    return summary;
  }
}

/**
 * Create a new result aggregator instance
 */
export function createResultAggregator(): ResultAggregator {
  return new ResultAggregator();
}
