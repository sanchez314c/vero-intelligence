import { EventEmitter } from "events";
import type { AgentTask, SynthesizeTaskConfig } from "../dto/agent-task.dto";
import type {
  SynthesizeAgentResult,
  ProgressUpdate,
} from "../dto/agent-result.dto";
import {
  SYNTHESIZE_AGENT_SYSTEM_PROMPT,
  buildSynthesizeUserPrompt,
  buildSynthesizeContext,
  SYNTHESIS_TONE_CONFIG,
} from "../prompts/synthesize.prompt";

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
 * Synthesize Worker Events
 */
export interface SynthesizeWorkerEvents {
  progress: (update: ProgressUpdate) => void;
  complete: (result: SynthesizeAgentResult) => void;
  error: (error: Error) => void;
}

/**
 * Synthesize Worker
 * Executes synthesis tasks using the Z.AI GLM 4.7 model
 */
export class SynthesizeWorker extends EventEmitter {
  private readonly config: ZaiApiConfig;
  private abortController: AbortController | null = null;

  constructor(config: ZaiApiConfig) {
    super();
    this.config = config;
  }

  /**
   * Execute a synthesis task
   */
  public async execute(task: AgentTask): Promise<SynthesizeAgentResult> {
    const startTime = Date.now();
    this.abortController = new AbortController();

    try {
      const config = task.config as SynthesizeTaskConfig;

      // Emit initial progress
      this.emitProgress(
        task.taskId,
        "running",
        10,
        "Preparing synthesis inputs...",
      );

      // Get tone configuration
      const toneConfig = SYNTHESIS_TONE_CONFIG[config.tone];

      // Build the prompt
      const systemPrompt = this.buildSystemPromptWithTone(toneConfig as typeof SYNTHESIS_TONE_CONFIG["analytical"]);
      const userPrompt = buildSynthesizeUserPrompt(config);
      const context = buildSynthesizeContext();

      // Emit progress
      this.emitProgress(
        task.taskId,
        "running",
        25,
        `Starting ${config.synthesisType} synthesis...`,
      );

      // Calculate appropriate max tokens based on target length
      const targetTokens = Math.min(
        this.config.maxTokens,
        Math.ceil(config.maxLength * 1.5), // Rough estimate: 1.5 tokens per word
      );

      // Call Z.AI API
      const response = await this.callZaiApi(
        systemPrompt,
        context + userPrompt,
        targetTokens,
      );

      // Emit progress
      this.emitProgress(
        task.taskId,
        "running",
        65,
        "Processing synthesis output...",
      );

      // Parse the response
      const result = this.parseSynthesizeResponse(response, config, startTime);

      // Emit progress
      this.emitProgress(task.taskId, "running", 85, "Extracting citations...");

      // Post-process based on synthesis type
      const processedResult = this.postProcessResult(result, config);

      // Emit progress
      this.emitProgress(task.taskId, "running", 95, "Finalizing synthesis...");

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
   * Build system prompt with tone configuration
   */
  private buildSystemPromptWithTone(
    toneConfig: (typeof SYNTHESIS_TONE_CONFIG)["analytical"],
  ): string {
    return `${SYNTHESIZE_AGENT_SYSTEM_PROMPT}

## TONE CONFIGURATION
- Vocabulary Level: ${toneConfig.vocabulary}
- Sentence Structure: ${toneConfig.sentenceStructure}
- Hedging Level: ${toneConfig.hedgingLevel}
- Use Contractions: ${toneConfig.contractions ? "Yes" : "No"}`;
  }

  /**
   * Call the Z.AI API
   */
  private async callZaiApi(
    systemPrompt: string,
    userPrompt: string,
    maxTokens: number,
  ): Promise<string> {
    const messages: ZaiMessage[] = [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ];

    const requestBody = {
      model: this.config.model,
      messages,
      max_tokens: maxTokens,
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
   * Parse the synthesis response from the model
   */
  private parseSynthesizeResponse(
    responseContent: string,
    config: SynthesizeTaskConfig,
    startTime: number,
  ): SynthesizeAgentResult {
    const executionTimeMs = Date.now() - startTime;

    try {
      const parsed = JSON.parse(responseContent);

      const result: SynthesizeAgentResult = {
        type: "synthesize",
        synthesisType: config.synthesisType,
        content: "",
        executionTimeMs,
      };

      // Parse main content
      if (typeof parsed.content === "string") {
        result.content = parsed.content;
      } else if (typeof parsed.narrative === "string") {
        result.content = parsed.narrative;
      } else if (typeof parsed.report === "string") {
        result.content = parsed.report;
      } else if (typeof parsed.summary === "string") {
        result.content = parsed.summary;
      }

      // Parse structure if present
      if (parsed.structure && Array.isArray(parsed.structure.sections)) {
        result.structure = {
          sections: parsed.structure.sections.map(
            (s: Record<string, unknown>) => ({
              title: String(s.title || "Section"),
              content: String(s.content || ""),
              sources: Array.isArray(s.sources) ? s.sources.map(String) : [],
            }),
          ),
        };
      }

      // Parse hypothesis if present
      if (parsed.hypothesis && typeof parsed.hypothesis === "object") {
        result.hypothesis = {
          statement: String(parsed.hypothesis.statement || ""),
          confidence: this.normalizeScore(parsed.hypothesis.confidence),
          supportingEvidence: Array.isArray(
            parsed.hypothesis.supportingEvidence,
          )
            ? parsed.hypothesis.supportingEvidence.map(String)
            : [],
          contradictingEvidence: Array.isArray(
            parsed.hypothesis.contradictingEvidence,
          )
            ? parsed.hypothesis.contradictingEvidence.map(String)
            : [],
          assumptions: Array.isArray(parsed.hypothesis.assumptions)
            ? parsed.hypothesis.assumptions.map(String)
            : [],
        };
      }

      // Parse citations if present
      if (Array.isArray(parsed.citations)) {
        result.citations = parsed.citations.map(
          (c: Record<string, unknown>) => ({
            sourceId: String(c.sourceId || ""),
            text: String(c.text || ""),
            location: String(c.location || ""),
          }),
        );
      }

      // Calculate metadata
      const wordCount = result.content.split(/\s+/).filter(Boolean).length;
      result.metadata = {
        wordCount,
        readingTimeMinutes: Math.ceil(wordCount / 200),
        complexity: this.assessComplexity(result.content),
      };

      return result;
    } catch {
      // If parsing fails, treat entire response as content
      const wordCount = responseContent.split(/\s+/).filter(Boolean).length;
      return {
        type: "synthesize",
        synthesisType: config.synthesisType,
        content: responseContent,
        metadata: {
          wordCount,
          readingTimeMinutes: Math.ceil(wordCount / 200),
          complexity: "moderate",
        },
        executionTimeMs,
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
   * Assess content complexity
   */
  private assessComplexity(content: string): "simple" | "moderate" | "complex" {
    const words = content.split(/\s+/);
    const avgWordLength =
      words.reduce((sum, w) => sum + w.length, 0) / words.length;
    const sentences = content.split(/[.!?]+/).filter(Boolean);
    const avgSentenceLength = words.length / sentences.length;

    // Simple heuristic based on average word and sentence length
    if (avgWordLength > 7 && avgSentenceLength > 25) {
      return "complex";
    }
    if (avgWordLength > 5 && avgSentenceLength > 15) {
      return "moderate";
    }
    return "simple";
  }

  /**
   * Post-process result based on synthesis type
   */
  private postProcessResult(
    result: SynthesizeAgentResult,
    config: SynthesizeTaskConfig,
  ): SynthesizeAgentResult {
    switch (config.synthesisType) {
      case "hypothesis":
        // Ensure hypothesis is present
        if (!result.hypothesis) {
          result.hypothesis = {
            statement: result.content.substring(0, 500),
            confidence: 0.5,
            supportingEvidence: [],
            contradictingEvidence: [],
            assumptions: [],
          };
        }
        break;

      case "report":
        // Ensure structure is present
        if (!result.structure || result.structure.sections.length === 0) {
          result.structure = {
            sections: [
              {
                title: "Report",
                content: result.content,
                sources: config.inputs.map((i) => i.sourceId),
              },
            ],
          };
        }
        break;

      case "evidence_summary":
        // Add source references to citations if not present
        if (!result.citations || result.citations.length === 0) {
          result.citations = config.inputs.map((input, index) => ({
            sourceId: input.sourceId,
            text: input.content.substring(0, 200),
            location: `Source ${index + 1}`,
          }));
        }
        break;
    }

    // Ensure content doesn't exceed maxLength
    if (result.metadata && result.metadata.wordCount > config.maxLength) {
      const words = result.content.split(/\s+/);
      result.content = words.slice(0, config.maxLength).join(" ") + "...";
      result.metadata.wordCount = config.maxLength;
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
 * Create a synthesize worker instance
 */
export function createSynthesizeWorker(config: ZaiApiConfig): SynthesizeWorker {
  return new SynthesizeWorker(config);
}

/**
 * Default synthesize worker configuration from environment
 */
export function getDefaultSynthesizeWorkerConfig(): ZaiApiConfig {
  return {
    apiKey: process.env["ZAI_API_KEY"] || "",
    apiUrl: process.env["ZAI_API_URL"] || "https://api.z.ai/v1",
    model: process.env["ZAI_MODEL"] || "glm-4.7",
    maxTokens: parseInt(process.env["ZAI_MAX_TOKENS"] || "8192", 10),
    temperature: parseFloat(process.env["ZAI_TEMPERATURE"] || "0.7"),
    timeout: parseInt(process.env["ZAI_AGENT_TIMEOUT"] || "180000", 10),
  };
}
