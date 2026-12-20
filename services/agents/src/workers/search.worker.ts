import { EventEmitter } from "events";
import type { AgentTask, SearchTaskConfig } from "../dto/agent-task.dto";
import type {
  SearchAgentResult,
  ProgressUpdate,
} from "../dto/agent-result.dto";
import {
  SEARCH_AGENT_SYSTEM_PROMPT,
  buildSearchUserPrompt,
  buildSearchContext,
} from "../prompts/search.prompt";

/**
 * Z.AI API Configuration
 */
export interface ZaiApiConfig {
  apiKey: string;
  apiUrl: string;
  model: string;
  maxTokens: number;
  temperature: number;
  timeout: number;
}

/**
 * Z.AI API Message Format
 */
interface ZaiMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

/**
 * Z.AI API Response Format
 */
interface ZaiResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: Array<{
    index: number;
    message: {
      role: string;
      content: string;
    };
    finish_reason: string;
  }>;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

/**
 * Search Worker Events
 */
export interface SearchWorkerEvents {
  progress: (update: ProgressUpdate) => void;
  complete: (result: SearchAgentResult) => void;
  error: (error: Error) => void;
}

/**
 * Search Worker
 * Executes search tasks using the Z.AI GLM 4.7 model
 */
export class SearchWorker extends EventEmitter {
  private readonly config: ZaiApiConfig;
  private abortController: AbortController | null = null;

  constructor(config: ZaiApiConfig) {
    super();
    this.config = config;
  }

  /**
   * Execute a search task
   */
  public async execute(task: AgentTask): Promise<SearchAgentResult> {
    const startTime = Date.now();
    this.abortController = new AbortController();

    try {
      const config = task.config as SearchTaskConfig;

      // Emit initial progress
      this.emitProgress(
        task.taskId,
        "running",
        10,
        "Preparing search query...",
      );

      // Build the prompt
      const systemPrompt = SEARCH_AGENT_SYSTEM_PROMPT;
      const userPrompt = buildSearchUserPrompt(config);
      const context = buildSearchContext();

      // Emit progress
      this.emitProgress(task.taskId, "running", 30, "Executing search...");

      // Call Z.AI API
      const response = await this.callZaiApi(
        systemPrompt,
        context + userPrompt,
      );

      // Emit progress
      this.emitProgress(task.taskId, "running", 70, "Processing results...");

      // Parse the response
      const result = this.parseSearchResponse(response, config, startTime);

      // Emit progress
      this.emitProgress(task.taskId, "running", 90, "Finalizing results...");

      // Emit completion
      this.emit("complete", result);

      return result;
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      this.emit("error", err);
      throw err;
    } finally {
      this.abortController = null;
    }
  }

  /**
   * Cancel the current execution
   */
  public cancel(): void {
    if (this.abortController) {
      this.abortController.abort();
    }
  }

  /**
   * Call the Z.AI API
   */
  private async callZaiApi(
    systemPrompt: string,
    userPrompt: string,
  ): Promise<string> {
    const messages: ZaiMessage[] = [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ];

    const requestBody = {
      model: this.config.model,
      messages,
      max_tokens: this.config.maxTokens,
      temperature: this.config.temperature,
      response_format: { type: "json_object" },
    };

    const response = await fetch(`${this.config.apiUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.config.apiKey}`,
      },
      body: JSON.stringify(requestBody),
      signal: this.abortController?.signal,
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Z.AI API error: ${response.status} - ${errorText}`);
    }

    const data = (await response.json()) as ZaiResponse;

    if (!data.choices || data.choices.length === 0) {
      throw new Error("No response from Z.AI API");
    }

    return data.choices[0].message.content;
  }

  /**
   * Parse the search response from the model
   */
  private parseSearchResponse(
    responseContent: string,
    config: SearchTaskConfig,
    startTime: number,
  ): SearchAgentResult {
    const executionTimeMs = Date.now() - startTime;

    try {
      const parsed = JSON.parse(responseContent);

      // Validate and transform the response
      const results = Array.isArray(parsed.results)
        ? parsed.results.map((r: Record<string, unknown>, index: number) => ({
            id: String(r.id || `result-${index}`),
            title: String(r.title || "Untitled"),
            content: String(r.content || ""),
            source: String(r.source || "unknown"),
            relevanceScore: this.normalizeScore(r.relevanceScore),
            metadata: typeof r.metadata === "object" ? r.metadata : {},
            highlights: Array.isArray(r.highlights)
              ? r.highlights.map(String)
              : [],
            url: typeof r.url === "string" ? r.url : undefined,
            timestamp:
              typeof r.timestamp === "string" ? r.timestamp : undefined,
          }))
        : [];

      // Filter by minimum relevance threshold
      const filteredResults = results.filter(
        (r: { relevanceScore: number }) => r.relevanceScore >= 0.3,
      );

      // Limit results
      const limitedResults = filteredResults.slice(0, config.maxResults);

      // Extract unique sources
      const sources: string[] = Array.from(
        new Set(limitedResults.map((r: { source: string }) => r.source as string)),
      );

      return {
        type: "search",
        results: limitedResults,
        totalCount: limitedResults.length,
        query: config.query,
        executionTimeMs,
        sources,
      };
    } catch {
      // If parsing fails, return empty results
      return {
        type: "search",
        results: [],
        totalCount: 0,
        query: config.query,
        executionTimeMs,
        sources: [],
      };
    }
  }

  /**
   * Normalize a score to 0-1 range
   */
  private normalizeScore(score: unknown): number {
    if (typeof score !== "number") {
      return 0.5;
    }
    return Math.min(1, Math.max(0, score));
  }

  /**
   * Emit a progress update
   */
  private emitProgress(
    taskId: string,
    state: "running" | "completed" | "failed",
    percent: number,
    message: string,
  ): void {
    const update: ProgressUpdate = {
      taskId,
      state,
      progressPercent: percent,
      message,
      timestamp: new Date().toISOString(),
    };
    this.emit("progress", update);
  }
}

/**
 * Create a search worker instance
 */
export function createSearchWorker(config: ZaiApiConfig): SearchWorker {
  return new SearchWorker(config);
}

/**
 * Default search worker configuration from environment
 */
export function getDefaultSearchWorkerConfig(): ZaiApiConfig {
  return {
    apiKey: process.env["ZAI_API_KEY"] || "",
    apiUrl: process.env["ZAI_API_URL"] || "https://api.z.ai/v1",
    model: process.env["ZAI_MODEL"] || "glm-4.7",
    maxTokens: parseInt(process.env["ZAI_MAX_TOKENS"] || "4096", 10),
    temperature: parseFloat(process.env["ZAI_TEMPERATURE"] || "0.3"),
    timeout: parseInt(process.env["ZAI_AGENT_TIMEOUT"] || "120000", 10),
  };
}
