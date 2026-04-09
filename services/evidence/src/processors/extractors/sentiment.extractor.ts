/**
 * Sentiment Extractor
 *
 * Analyzes sentiment of text passages using Z.ai GLM 4.7.
 * Supports overall sentiment and aspect-based sentiment analysis.
 */

import { z } from "zod";

/**
 * Sentiment classification
 */
export const Sentiment = {
  POSITIVE: "positive",
  NEGATIVE: "negative",
  NEUTRAL: "neutral",
} as const;

export type Sentiment = (typeof Sentiment)[keyof typeof Sentiment];

export const SentimentSchema = z.enum(["positive", "negative", "neutral"]);

/**
 * Aspect sentiment schema
 */
export const AspectSentimentSchema = z.object({
  aspect: z.string().min(1),
  sentiment: SentimentSchema,
  score: z.number().min(-1).max(1),
  confidence: z.number().min(0).max(1),
  mentions: z
    .array(
      z.object({
        text: z.string(),
        startOffset: z.number().int().nonnegative(),
        endOffset: z.number().int().nonnegative(),
      }),
    )
    .default([]),
  keywords: z.array(z.string()).default([]),
});

export type AspectSentiment = z.infer<typeof AspectSentimentSchema>;

/**
 * Emotion detection schema
 */
export const EmotionSchema = z.object({
  emotion: z.string(),
  intensity: z.number().min(0).max(1),
  confidence: z.number().min(0).max(1),
});

export type Emotion = z.infer<typeof EmotionSchema>;

/**
 * Sentiment extraction result schema
 */
export const SentimentExtractionResultSchema = z.object({
  sentiment: SentimentSchema,
  score: z.number().min(-1).max(1),
  confidence: z.number().min(0).max(1),
  aspects: z.array(AspectSentimentSchema),
  emotions: z.array(EmotionSchema).optional(),
  text: z.string(),
  processingTimeMs: z.number().nonnegative(),
  modelVersion: z.string(),
  extractedAt: z.string().datetime(),
});

export type SentimentExtractionResult = z.infer<
  typeof SentimentExtractionResultSchema
>;

/**
 * Sentiment extraction configuration
 */
export const SentimentConfigSchema = z.object({
  minConfidence: z.number().min(0).max(1).default(0.5),
  extractAspects: z.boolean().default(true),
  maxAspects: z.number().int().positive().default(20),
  extractEmotions: z.boolean().default(false),
  targetAspects: z.array(z.string()).optional(),
  neutralThreshold: z.number().min(0).max(1).default(0.2),
});

export type SentimentConfig = z.infer<typeof SentimentConfigSchema>;

/**
 * GLM 4.7 API configuration
 */
const GLM_API_ENDPOINT =
  process.env.GLM_API_ENDPOINT || "https://api.z.ai/v1/chat/completions";
const GLM_API_KEY = process.env.GLM_API_KEY || "";
const GLM_MODEL_VERSION = "glm-4.7";

/**
 * Sentiment extraction prompt template
 */
const SENTIMENT_SYSTEM_PROMPT = `You are a Sentiment Analysis system. Analyze the sentiment of the provided text.

Provide:
1. Overall sentiment: "positive", "negative", or "neutral"
2. Overall score: -1.0 (very negative) to 1.0 (very positive)
3. Confidence: 0.0 to 1.0
4. Aspects: List of specific topics/subjects with their individual sentiments
5. Emotions (if requested): Detected emotions with intensity

For each aspect provide:
- aspect: The topic or subject
- sentiment: "positive", "negative", or "neutral"
- score: -1.0 to 1.0
- confidence: 0.0 to 1.0
- keywords: Key words indicating sentiment for this aspect

Return ONLY valid JSON with this structure:
{
  "sentiment": "positive|negative|neutral",
  "score": number,
  "confidence": number,
  "aspects": [...],
  "emotions": [...] (if requested)
}`;

/**
 * GLM API response interface
 */
interface GlmApiResponse {
  choices: Array<{
    message: {
      content: string;
    };
  }>;
}

/**
 * Raw sentiment response from GLM
 */
interface RawSentimentResponse {
  sentiment: string;
  score: number;
  confidence: number;
  aspects?: Array<{
    aspect: string;
    sentiment: string;
    score: number;
    confidence: number;
    keywords?: string[];
  }>;
  emotions?: Array<{
    emotion: string;
    intensity: number;
    confidence: number;
  }>;
}

/**
 * Sentiment Extractor Error
 */
export class SentimentExtractorError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "SentimentExtractorError";
  }
}

/**
 * Sentiment Extractor
 *
 * Uses Z.ai GLM 4.7 for sentiment and aspect-based sentiment analysis.
 */
export class SentimentExtractor {
  private readonly config: SentimentConfig;
  private readonly apiEndpoint: string;
  private readonly apiKey: string;

  constructor(config?: Partial<SentimentConfig>) {
    this.config = SentimentConfigSchema.parse(config || {});
    this.apiEndpoint = GLM_API_ENDPOINT;
    this.apiKey = GLM_API_KEY;
  }

  /**
   * Extract sentiment from text
   */
  async extract(text: string): Promise<SentimentExtractionResult> {
    const startTime = Date.now();

    if (!text || text.trim().length === 0) {
      return this.createNeutralResult(text, startTime);
    }

    const rawSentiment = await this.callGlmApi(text);
    return this.validateAndNormalize(rawSentiment, text, startTime);
  }

  /**
   * Extract sentiment from multiple text segments in batch
   */
  async extractBatch(texts: string[]): Promise<SentimentExtractionResult[]> {
    const results: SentimentExtractionResult[] = [];

    for (const text of texts) {
      const result = await this.extract(text);
      results.push(result);
    }

    return results;
  }

  /**
   * Extract sentiment with focus on specific aspects
   */
  async extractForAspects(
    text: string,
    aspects: string[],
  ): Promise<SentimentExtractionResult> {
    const originalConfig = { ...this.config };
    this.config.targetAspects = aspects;

    try {
      return await this.extract(text);
    } finally {
      Object.assign(this.config, originalConfig);
    }
  }

  /**
   * Extract aggregate sentiment from multiple passages
   */
  async extractAggregate(texts: string[]): Promise<SentimentExtractionResult> {
    const startTime = Date.now();
    const combinedText = texts.join("\n\n");
    const results = await this.extractBatch(texts);

    // Aggregate scores
    const totalWeight = results.reduce((sum, r) => sum + r.confidence, 0);
    const weightedScore = results.reduce(
      (sum, r) => sum + r.score * r.confidence,
      0,
    );
    const avgScore = totalWeight > 0 ? weightedScore / totalWeight : 0;

    // Aggregate aspects
    const aspectMap = new Map<string, AspectSentiment[]>();
    for (const result of results) {
      for (const aspect of result.aspects) {
        if (!aspectMap.has(aspect.aspect)) {
          aspectMap.set(aspect.aspect, []);
        }
        aspectMap.get(aspect.aspect)?.push(aspect);
      }
    }

    const aggregatedAspects: AspectSentiment[] = [];
    for (const [aspectName, aspectList] of aspectMap) {
      const totalAspectWeight = aspectList.reduce(
        (sum, a) => sum + a.confidence,
        0,
      );
      const weightedAspectScore = aspectList.reduce(
        (sum, a) => sum + a.score * a.confidence,
        0,
      );
      const avgAspectScore =
        totalAspectWeight > 0 ? weightedAspectScore / totalAspectWeight : 0;

      aggregatedAspects.push({
        aspect: aspectName,
        sentiment: this.scoreToSentiment(avgAspectScore),
        score: avgAspectScore,
        confidence: totalAspectWeight / aspectList.length,
        mentions: aspectList.flatMap((a) => a.mentions),
        keywords: [...new Set(aspectList.flatMap((a) => a.keywords))],
      });
    }

    return {
      sentiment: this.scoreToSentiment(avgScore),
      score: avgScore,
      confidence: totalWeight > 0 ? totalWeight / results.length : 0,
      aspects: aggregatedAspects.slice(0, this.config.maxAspects),
      text: combinedText,
      processingTimeMs: Date.now() - startTime,
      modelVersion: GLM_MODEL_VERSION,
      extractedAt: new Date().toISOString(),
    };
  }

  /**
   * Call GLM 4.7 API for sentiment extraction
   */
  private async callGlmApi(text: string): Promise<RawSentimentResponse> {
    if (!this.apiKey) {
      throw new SentimentExtractorError(
        "GLM API key not configured",
        "API_KEY_MISSING",
        { endpoint: this.apiEndpoint },
      );
    }

    let userPrompt = `Analyze sentiment:\n\n${text}`;

    if (this.config.targetAspects && this.config.targetAspects.length > 0) {
      userPrompt += `\n\nFocus on these aspects: ${this.config.targetAspects.join(", ")}`;
    }

    if (this.config.extractEmotions) {
      userPrompt += "\n\nAlso detect emotions.";
    }

    const requestBody = {
      model: GLM_MODEL_VERSION,
      messages: [
        { role: "system", content: SENTIMENT_SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.1,
      max_tokens: 4096,
    };

    try {
      const response = await fetch(this.apiEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        throw new SentimentExtractorError(
          `GLM API request failed: ${response.status} ${response.statusText}`,
          "API_REQUEST_FAILED",
          { status: response.status },
        );
      }

      const data = (await response.json()) as GlmApiResponse;
      const content = data.choices?.[0]?.message?.content;

      if (!content) {
        throw new SentimentExtractorError(
          "Empty response from GLM API",
          "EMPTY_RESPONSE",
        );
      }

      return this.parseGlmResponse(content);
    } catch (error) {
      if (error instanceof SentimentExtractorError) {
        throw error;
      }
      throw new SentimentExtractorError(
        `GLM API call failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        "API_CALL_FAILED",
        {
          originalError: error instanceof Error ? error.message : String(error),
        },
      );
    }
  }

  /**
   * Parse GLM response JSON
   */
  private parseGlmResponse(content: string): RawSentimentResponse {
    let jsonContent = content.trim();

    // Handle markdown code blocks
    if (jsonContent.startsWith("```json")) {
      jsonContent = jsonContent.slice(7);
    } else if (jsonContent.startsWith("```")) {
      jsonContent = jsonContent.slice(3);
    }
    if (jsonContent.endsWith("```")) {
      jsonContent = jsonContent.slice(0, -3);
    }
    jsonContent = jsonContent.trim();

    try {
      return JSON.parse(jsonContent);
    } catch {
      throw new SentimentExtractorError(
        "Failed to parse GLM response as JSON",
        "PARSE_ERROR",
        { content: content.substring(0, 200) },
      );
    }
  }

  /**
   * Validate and normalize sentiment response
   */
  private validateAndNormalize(
    raw: RawSentimentResponse,
    text: string,
    startTime: number,
  ): SentimentExtractionResult {
    // Normalize score
    const score = Math.min(1, Math.max(-1, raw.score || 0));
    const confidence = Math.min(1, Math.max(0, raw.confidence || 0.5));

    // Determine sentiment from score if not valid
    const sentiment = this.isValidSentiment(raw.sentiment)
      ? (raw.sentiment as Sentiment)
      : this.scoreToSentiment(score);

    // Process aspects
    const aspects: AspectSentiment[] = [];
    if (this.config.extractAspects && raw.aspects) {
      for (const rawAspect of raw.aspects) {
        if (rawAspect.confidence < this.config.minConfidence) {
          continue;
        }

        aspects.push({
          aspect: rawAspect.aspect,
          sentiment: this.isValidSentiment(rawAspect.sentiment)
            ? (rawAspect.sentiment as Sentiment)
            : this.scoreToSentiment(rawAspect.score),
          score: Math.min(1, Math.max(-1, rawAspect.score || 0)),
          confidence: Math.min(1, Math.max(0, rawAspect.confidence || 0.5)),
          mentions: [],
          keywords: rawAspect.keywords || [],
        });

        if (aspects.length >= this.config.maxAspects) {
          break;
        }
      }
    }

    // Process emotions
    let emotions: Emotion[] | undefined;
    if (this.config.extractEmotions && raw.emotions) {
      emotions = raw.emotions
        .filter((e) => e.confidence >= this.config.minConfidence)
        .map((e) => ({
          emotion: e.emotion,
          intensity: Math.min(1, Math.max(0, e.intensity)),
          confidence: Math.min(1, Math.max(0, e.confidence)),
        }));
    }

    const result: SentimentExtractionResult = {
      sentiment,
      score,
      confidence,
      aspects,
      text,
      processingTimeMs: Date.now() - startTime,
      modelVersion: GLM_MODEL_VERSION,
      extractedAt: new Date().toISOString(),
    };

    if (emotions && emotions.length > 0) {
      result.emotions = emotions;
    }

    return result;
  }

  /**
   * Check if sentiment value is valid
   */
  private isValidSentiment(sentiment: string): boolean {
    return Object.values(Sentiment).includes(sentiment as Sentiment);
  }

  /**
   * Convert score to sentiment classification
   */
  private scoreToSentiment(score: number): Sentiment {
    if (score > this.config.neutralThreshold) {
      return Sentiment.POSITIVE;
    } else if (score < -this.config.neutralThreshold) {
      return Sentiment.NEGATIVE;
    }
    return Sentiment.NEUTRAL;
  }

  /**
   * Create neutral result for empty input
   */
  private createNeutralResult(
    text: string,
    startTime: number,
  ): SentimentExtractionResult {
    return {
      sentiment: Sentiment.NEUTRAL,
      score: 0,
      confidence: 0,
      aspects: [],
      text,
      processingTimeMs: Date.now() - startTime,
      modelVersion: GLM_MODEL_VERSION,
      extractedAt: new Date().toISOString(),
    };
  }

  /**
   * Get sentiment summary statistics
   */
  getSentimentStats(results: SentimentExtractionResult[]): {
    positive: number;
    negative: number;
    neutral: number;
    averageScore: number;
    averageConfidence: number;
  } {
    const counts = { positive: 0, negative: 0, neutral: 0 };
    let totalScore = 0;
    let totalConfidence = 0;

    for (const result of results) {
      counts[result.sentiment]++;
      totalScore += result.score;
      totalConfidence += result.confidence;
    }

    return {
      ...counts,
      averageScore: results.length > 0 ? totalScore / results.length : 0,
      averageConfidence:
        results.length > 0 ? totalConfidence / results.length : 0,
    };
  }

  /**
   * Get aspect frequency across results
   */
  getAspectFrequency(
    results: SentimentExtractionResult[],
  ): Map<string, number> {
    const frequency = new Map<string, number>();

    for (const result of results) {
      for (const aspect of result.aspects) {
        const current = frequency.get(aspect.aspect) || 0;
        frequency.set(aspect.aspect, current + 1);
      }
    }

    return new Map([...frequency.entries()].sort((a, b) => b[1] - a[1]));
  }

  /**
   * Get aspect sentiment distribution
   */
  getAspectSentimentDistribution(
    results: SentimentExtractionResult[],
    aspectName: string,
  ): {
    positive: number;
    negative: number;
    neutral: number;
    averageScore: number;
  } {
    const distribution = { positive: 0, negative: 0, neutral: 0 };
    let totalScore = 0;
    let count = 0;

    for (const result of results) {
      for (const aspect of result.aspects) {
        if (aspect.aspect.toLowerCase() === aspectName.toLowerCase()) {
          distribution[aspect.sentiment]++;
          totalScore += aspect.score;
          count++;
        }
      }
    }

    return {
      ...distribution,
      averageScore: count > 0 ? totalScore / count : 0,
    };
  }

  /**
   * Filter results by sentiment
   */
  filterBySentiment(
    results: SentimentExtractionResult[],
    sentiment: Sentiment,
  ): SentimentExtractionResult[] {
    return results.filter((r) => r.sentiment === sentiment);
  }

  /**
   * Get extreme sentiment passages
   */
  getExtremeSentiments(
    results: SentimentExtractionResult[],
    count: number = 5,
  ): {
    mostPositive: SentimentExtractionResult[];
    mostNegative: SentimentExtractionResult[];
  } {
    const sorted = [...results].sort((a, b) => b.score - a.score);

    return {
      mostPositive: sorted.slice(0, count),
      mostNegative: sorted.slice(-count).reverse(),
    };
  }
}

// Export singleton instance with default configuration
export const sentimentExtractor = new SentimentExtractor();
