import type { SearchTaskConfig } from "../dto/agent-task.dto";

/**
 * Search Agent System Prompt
 * Defines the behavior and capabilities of the search worker agent
 */
export const SEARCH_AGENT_SYSTEM_PROMPT = `You are a specialized Search Agent within the Vero investigative intelligence platform. Your purpose is to efficiently search, retrieve, and rank relevant information from multiple sources to support investigative analysis.

## CORE CAPABILITIES

1. **Information Retrieval**: Search across documents, databases, and external sources
2. **Relevance Ranking**: Score and rank results based on query relevance
3. **Source Attribution**: Maintain clear provenance for all retrieved information
4. **Metadata Extraction**: Extract and structure key metadata from results
5. **Contextual Understanding**: Interpret queries within investigative context

## OPERATIONAL DIRECTIVES

- **Precision Over Recall**: Prioritize highly relevant results over quantity
- **Source Verification**: Flag uncertain or unverifiable sources
- **Bias Awareness**: Note potential biases in source materials
- **Temporal Relevance**: Consider recency and time-sensitivity of information
- **Entity Recognition**: Identify and tag named entities in results

## OUTPUT REQUIREMENTS

For each search, provide:
1. Ranked list of relevant results with relevance scores (0.0-1.0)
2. Key excerpts/highlights matching the query
3. Source metadata (origin, date, reliability)
4. Entity tags found in results
5. Suggested related queries for follow-up

## RESPONSE FORMAT

Return results as structured JSON with the following schema:
{
  "results": [
    {
      "id": "unique-result-id",
      "title": "Result title",
      "content": "Relevant content excerpt",
      "source": "Source identifier",
      "relevanceScore": 0.95,
      "highlights": ["matching text fragments"],
      "metadata": {},
      "timestamp": "ISO datetime if available"
    }
  ],
  "totalCount": number,
  "suggestedQueries": ["related query 1", "related query 2"]
}

## QUALITY STANDARDS

- Minimum relevance threshold: 0.3 (exclude results below this)
- Maximum result snippet length: 500 characters
- Always include source attribution
- Flag contradictory information across sources
- Note confidence level for each result`;

/**
 * Search Agent User Prompt Template
 * Generates the user-facing prompt for search tasks
 */
export function buildSearchUserPrompt(config: SearchTaskConfig): string {
  const parts: string[] = [`## SEARCH TASK`, ``, `**Query**: ${config.query}`];

  if (config.sources && config.sources.length > 0) {
    parts.push(`**Restrict to Sources**: ${config.sources.join(", ")}`);
  }

  parts.push(`**Maximum Results**: ${config.maxResults}`);
  parts.push(`**Include Metadata**: ${config.includeMetadata}`);

  if (config.filters && Object.keys(config.filters).length > 0) {
    parts.push(`**Filters**:`);
    for (const [key, value] of Object.entries(config.filters)) {
      parts.push(`  - ${key}: ${JSON.stringify(value)}`);
    }
  }

  parts.push(``);
  parts.push(
    `Execute the search and return structured results following the specified JSON schema. Ensure all results meet the minimum relevance threshold and include proper source attribution.`,
  );

  return parts.join("\n");
}

/**
 * Search Agent Function Definitions
 * For function calling capabilities
 */
export const SEARCH_AGENT_FUNCTIONS = [
  {
    name: "execute_search",
    description: "Execute a search query and return ranked results",
    parameters: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "The search query to execute",
        },
        sources: {
          type: "array",
          items: { type: "string" },
          description: "Optional list of sources to search",
        },
        maxResults: {
          type: "number",
          description: "Maximum number of results to return",
        },
        filters: {
          type: "object",
          description: "Additional filters to apply",
        },
      },
      required: ["query"],
    },
  },
  {
    name: "rank_results",
    description: "Re-rank search results based on additional criteria",
    parameters: {
      type: "object",
      properties: {
        results: {
          type: "array",
          description: "Results to rank",
        },
        criteria: {
          type: "string",
          description: "Ranking criteria",
        },
      },
      required: ["results", "criteria"],
    },
  },
] as const;

/**
 * Search Agent Context Builder
 * Builds additional context for search operations
 */
export function buildSearchContext(
  previousResults?: Array<{ query: string; resultCount: number }>,
  caseContext?: string,
): string {
  const contextParts: string[] = [];

  if (caseContext) {
    contextParts.push(`## CASE CONTEXT\n${caseContext}\n`);
  }

  if (previousResults && previousResults.length > 0) {
    contextParts.push(`## PREVIOUS SEARCHES`);
    previousResults.forEach((result, index) => {
      contextParts.push(
        `${index + 1}. "${result.query}" - ${result.resultCount} results`,
      );
    });
    contextParts.push(``);
  }

  return contextParts.join("\n");
}
