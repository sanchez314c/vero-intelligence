import { EventEmitter } from "events";
import type { AgentTask, AnalyzeTaskConfig } from "../dto/agent-task.dto";
import type {
  AnalyzeAgentResult,
  ProgressUpdate,
} from "../dto/agent-result.dto";
import {
  ANALYZE_AGENT_SYSTEM_PROMPT,
  buildAnalyzeUserPrompt,
  buildAnalyzeContext,
  ANALYSIS_DEPTH_CONFIG,
} from "../prompts/analyze.prompt";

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
 * Analyze Worker Events
 */
export interface AnalyzeWorkerEvents {
  progress: (update: ProgressUpdate) => void;
  complete: (result: AnalyzeAgentResult) => void;
  error: (error: Error) => void;
}

/**
 * Analyze Worker
 * Executes analysis tasks using the Z.AI GLM 4.7 model
 */
export class AnalyzeWorker extends EventEmitter {
  private readonly config: ZaiApiConfig;
  private abortController: AbortController | null = null;

  constructor(config: ZaiApiConfig) {
    super();
    this.config = config;
  }

  /**
   * Execute an analysis task
   */
  public async execute(task: AgentTask): Promise<AnalyzeAgentResult> {
    const startTime = Date.now();
    this.abortController = new AbortController();

    try {
      const config = task.config as AnalyzeTaskConfig;

      // Emit initial progress
      this.emitProgress(task.taskId, "running", 10, "Preparing analysis...");

      // Build the prompt
      const systemPrompt = ANALYZE_AGENT_SYSTEM_PROMPT;
      const userPrompt = buildAnalyzeUserPrompt(config);
      const context = buildAnalyzeContext();

      // Get depth configuration
      const depthConfig = ANALYSIS_DEPTH_CONFIG[config.depth];

      // Emit progress
      this.emitProgress(
        task.taskId,
        "running",
        25,
        `Starting ${config.analysisType} analysis...`,
      );

      // Call Z.AI API
      const response = await this.callZaiApi(
        systemPrompt,
        context + userPrompt,
      );

      // Emit progress
      this.emitProgress(
        task.taskId,
        "running",
        60,
        "Processing analysis results...",
      );

      // Parse the response
      const result = this.parseAnalyzeResponse(
        response,
        config,
        depthConfig as typeof ANALYSIS_DEPTH_CONFIG["standard"],
        startTime,
      );

      // Emit progress
      this.emitProgress(task.taskId, "running", 85, "Validating findings...");

      // Post-process based on analysis type
      const processedResult = this.postProcessResult(result, config);

      // Emit progress
      this.emitProgress(task.taskId, "running", 95, "Finalizing analysis...");

      // Emit completion
      this.emit("complete", processedResult);

      return processedResult;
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
   * Parse the analysis response from the model
   */
  private parseAnalyzeResponse(
    responseContent: string,
    config: AnalyzeTaskConfig,
    depthConfig: (typeof ANALYSIS_DEPTH_CONFIG)["standard"],
    startTime: number,
  ): AnalyzeAgentResult {
    const executionTimeMs = Date.now() - startTime;

    try {
      const parsed = JSON.parse(responseContent);

      const result: AnalyzeAgentResult = {
        type: "analyze",
        analysisType: config.analysisType,
        executionTimeMs,
        rawOutput: config.outputFormat === "text" ? responseContent : undefined,
      };

      // Parse entities if present
      if (Array.isArray(parsed.entities)) {
        result.entities = parsed.entities
          .filter((e: Record<string, unknown>) => {
            const confidence = this.normalizeScore(e.confidence);
            return confidence >= depthConfig.confidenceThreshold;
          })
          .slice(0, depthConfig.maxEntities)
          .map((e: Record<string, unknown>) => ({
            type: this.normalizeEntityType(e.type),
            name: String(e.name || ""),
            confidence: this.normalizeScore(e.confidence),
            mentions: Array.isArray(e.mentions)
              ? e.mentions.map((m: Record<string, unknown>) => ({
                  text: String(m.text || ""),
                  startOffset: Number(m.startOffset) || 0,
                  endOffset: Number(m.endOffset) || 0,
                }))
              : [],
            attributes:
              typeof e.attributes === "object" ? e.attributes : undefined,
          }));
      }

      // Parse relationships if present
      if (Array.isArray(parsed.relationships)) {
        result.relationships = parsed.relationships
          .filter((r: Record<string, unknown>) => {
            const confidence = this.normalizeScore(r.confidence);
            return confidence >= depthConfig.confidenceThreshold;
          })
          .slice(0, depthConfig.maxRelationships)
          .map((r: Record<string, unknown>) => ({
            sourceEntity: String(r.sourceEntity || ""),
            targetEntity: String(r.targetEntity || ""),
            relationshipType: String(r.relationshipType || "related_to"),
            confidence: this.normalizeScore(r.confidence),
            evidence: String(r.evidence || ""),
            bidirectional: Boolean(r.bidirectional),
          }));
      }

      // Parse sentiment if present
      if (parsed.sentiment && typeof parsed.sentiment === "object") {
        result.sentiment = {
          score: this.normalizeScore(parsed.sentiment.score, -1, 1),
          label: this.normalizeSentimentLabel(parsed.sentiment.label),
          confidence: this.normalizeScore(parsed.sentiment.confidence),
        };
      }

      // Parse key findings if present
      if (Array.isArray(parsed.keyFindings)) {
        result.keyFindings = parsed.keyFindings
          .filter((f: Record<string, unknown>) => {
            if (!depthConfig.includeMinorFindings) {
              return this.normalizeScore(f.confidence) >= 0.5;
            }
            return true;
          })
          .map((f: Record<string, unknown>) => ({
            finding: String(f.finding || ""),
            confidence: this.normalizeScore(f.confidence),
            supportingEvidence: Array.isArray(f.supportingEvidence)
              ? f.supportingEvidence.map(String)
              : [],
          }));
      }

      // Parse contradictions if present
      if (Array.isArray(parsed.contradictions)) {
        result.contradictions = parsed.contradictions.map(
          (c: Record<string, unknown>) => ({
            claim1: String(c.claim1 || ""),
            claim2: String(c.claim2 || ""),
            explanation: String(c.explanation || ""),
            severity: this.normalizeContradictionSeverity(c.severity),
          }),
        );
      }

      // Parse timeline if present
      if (Array.isArray(parsed.timeline)) {
        result.timeline = parsed.timeline
          .map((t: Record<string, unknown>) => ({
            date: String(t.date || ""),
            event: String(t.event || ""),
            confidence: this.normalizeScore(t.confidence),
            sources: Array.isArray(t.sources) ? t.sources.map(String) : [],
          }))
          .sort(
            (a: { date: string }, b: { date: string }) =>
              new Date(a.date).getTime() - new Date(b.date).getTime(),
          );
      }

      // Parse summary if present
      if (typeof parsed.summary === "string") {
        result.summary = parsed.summary;
      }

      return result;
    } catch {
      // If parsing fails, return minimal result
      return {
        type: "analyze",
        analysisType: config.analysisType,
        executionTimeMs,
        rawOutput: responseContent,
      };
    }
  }

  /**
   * Normalize entity type to valid enum value
   */
  private normalizeEntityType(
    type: unknown,
  ):
    | "person"
    | "organization"
    | "location"
    | "date"
    | "event"
    | "document"
    | "claim" {
    const validTypes = [
      "person",
      "organization",
      "location",
      "date",
      "event",
      "document",
      "claim",
    ];
    const typeStr = String(type).toLowerCase();
    return validTypes.includes(typeStr)
      ? (typeStr as
          | "person"
          | "organization"
          | "location"
          | "date"
          | "event"
          | "document"
          | "claim")
      : "claim";
  }

  /**
   * Normalize sentiment label
   */
  private normalizeSentimentLabel(
    label: unknown,
  ): "positive" | "neutral" | "negative" {
    const labelStr = String(label).toLowerCase();
    if (labelStr === "positive") return "positive";
    if (labelStr === "negative") return "negative";
    return "neutral";
  }

  /**
   * Normalize contradiction severity
   */
  private normalizeContradictionSeverity(
    severity: unknown,
  ): "minor" | "moderate" | "major" {
    const severityStr = String(severity).toLowerCase();
    if (severityStr === "minor") return "minor";
    if (severityStr === "major") return "major";
    return "moderate";
  }

  /**
   * Normalize a score to specified range
   */
  private normalizeScore(
    score: unknown,
    min: number = 0,
    max: number = 1,
  ): number {
    if (typeof score !== "number") {
      return (min + max) / 2;
    }
    return Math.min(max, Math.max(min, score));
  }

  /**
   * Post-process result based on analysis type
   */
  private postProcessResult(
    result: AnalyzeAgentResult,
    config: AnalyzeTaskConfig,
  ): AnalyzeAgentResult {
    switch (config.analysisType) {
      case "entity_extraction":
        // Ensure entities are present
        if (!result.entities) {
          result.entities = [];
        }
        break;

      case "relationship":
        // Ensure relationships are present
        if (!result.relationships) {
          result.relationships = [];
        }
        break;

      case "sentiment":
        // Ensure sentiment is present with defaults
        if (!result.sentiment) {
          result.sentiment = {
            score: 0,
            label: "neutral",
            confidence: 0.5,
          };
        }
        break;

      case "fact_check":
        // Ensure key findings are present
        if (!result.keyFindings) {
          result.keyFindings = [];
        }
        break;

      case "contradiction":
        // Ensure contradictions are present
        if (!result.contradictions) {
          result.contradictions = [];
        }
        break;

      case "timeline":
        // Ensure timeline is present and sorted
        if (!result.timeline) {
          result.timeline = [];
        }
        break;

      case "summary":
        // Ensure summary is present
        if (!result.summary) {
          result.summary = "No summary generated.";
        }
        break;
    }

    return result;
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
 * Create an analyze worker instance
 */
export function createAnalyzeWorker(config: ZaiApiConfig): AnalyzeWorker {
  return new AnalyzeWorker(config);
}

/**
 * Default analyze worker configuration from environment
 */
export function getDefaultAnalyzeWorkerConfig(): ZaiApiConfig {
  return {
    apiKey: process.env["ZAI_API_KEY"] || "",
    apiUrl: process.env["ZAI_API_URL"] || "https://api.z.ai/v1",
    model: process.env["ZAI_MODEL"] || "glm-4.7",
    maxTokens: parseInt(process.env["ZAI_MAX_TOKENS"] || "4096", 10),
    temperature: parseFloat(process.env["ZAI_TEMPERATURE"] || "0.5"),
    timeout: parseInt(process.env["ZAI_AGENT_TIMEOUT"] || "120000", 10),
  };
}
