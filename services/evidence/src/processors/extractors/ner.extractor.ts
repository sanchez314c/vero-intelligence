/**
 * Named Entity Recognition (NER) Extractor
 *
 * Extracts named entities from text using Z.ai GLM 4.7 model.
 * Identifies: PERSON, ORGANIZATION, LOCATION, DATE, MONEY, PERCENTAGE
 */

import { z } from "zod";

/**
 * Entity type enumeration
 */
export const EntityType = {
  PERSON: "PERSON",
  ORGANIZATION: "ORGANIZATION",
  LOCATION: "LOCATION",
  DATE: "DATE",
  MONEY: "MONEY",
  PERCENTAGE: "PERCENTAGE",
} as const;

export type EntityType = (typeof EntityType)[keyof typeof EntityType];

export const EntityTypeSchema = z.enum([
  "PERSON",
  "ORGANIZATION",
  "LOCATION",
  "DATE",
  "MONEY",
  "PERCENTAGE",
]);

/**
 * Extracted entity schema
 */
export const ExtractedEntitySchema = z.object({
  text: z.string().min(1),
  type: EntityTypeSchema,
  startOffset: z.number().int().nonnegative(),
  endOffset: z.number().int().nonnegative(),
  confidence: z.number().min(0).max(1),
  normalizedValue: z.string().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export type ExtractedEntity = z.infer<typeof ExtractedEntitySchema>;

/**
 * NER extraction result schema
 */
export const NerExtractionResultSchema = z.object({
  entities: z.array(ExtractedEntitySchema),
  text: z.string(),
  processingTimeMs: z.number().nonnegative(),
  modelVersion: z.string(),
  extractedAt: z.string().datetime(),
});

export type NerExtractionResult = z.infer<typeof NerExtractionResultSchema>;

/**
 * NER extraction configuration
 */
export const NerConfigSchema = z.object({
  minConfidence: z.number().min(0).max(1).default(0.5),
  maxEntities: z.number().int().positive().default(1000),
  enabledTypes: z
    .array(EntityTypeSchema)
    .default([
      "PERSON",
      "ORGANIZATION",
      "LOCATION",
      "DATE",
      "MONEY",
      "PERCENTAGE",
    ]),
  includeOverlapping: z.boolean().default(false),
  normalizeEntities: z.boolean().default(true),
});

export type NerConfig = z.infer<typeof NerConfigSchema>;

/**
 * GLM 4.7 API configuration
 */
const GLM_API_ENDPOINT =
  process.env.GLM_API_ENDPOINT || "https://api.z.ai/v1/chat/completions";
const GLM_API_KEY = process.env.GLM_API_KEY || "";
const GLM_MODEL_VERSION = "glm-4.7";

/**
 * NER extraction prompt template
 */
const NER_SYSTEM_PROMPT = `You are a Named Entity Recognition (NER) system. Extract entities from the provided text.

For each entity found, provide:
- text: The exact text span
- type: One of PERSON, ORGANIZATION, LOCATION, DATE, MONEY, PERCENTAGE
- startOffset: Character position where entity starts (0-indexed)
- endOffset: Character position where entity ends (exclusive)
- confidence: Your confidence score from 0.0 to 1.0
- normalizedValue: (optional) Standardized form of the entity

Return ONLY valid JSON array of entities. No explanations.

Entity type definitions:
- PERSON: Names of individuals (first name, last name, full names, nicknames)
- ORGANIZATION: Companies, agencies, institutions, teams, groups
- LOCATION: Cities, countries, addresses, geographic features, buildings
- DATE: Dates, times, durations, periods (absolute or relative)
- MONEY: Monetary amounts with or without currency symbols
- PERCENTAGE: Percentage values with or without % symbol`;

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
 * Raw entity from GLM response
 */
interface RawEntityResponse {
  text: string;
  type: string;
  startOffset: number;
  endOffset: number;
  confidence: number;
  normalizedValue?: string;
}

/**
 * NER Extractor Error
 */
export class NerExtractorError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "NerExtractorError";
  }
}

/**
 * Named Entity Recognition Extractor
 *
 * Uses Z.ai GLM 4.7 for entity extraction with configurable thresholds.
 */
export class NerExtractor {
  private readonly config: NerConfig;
  private readonly apiEndpoint: string;
  private readonly apiKey: string;

  constructor(config?: Partial<NerConfig>) {
    this.config = NerConfigSchema.parse(config || {});
    this.apiEndpoint = GLM_API_ENDPOINT;
    this.apiKey = GLM_API_KEY;
  }

  /**
   * Extract named entities from text
   */
  async extract(text: string): Promise<NerExtractionResult> {
    const startTime = Date.now();

    if (!text || text.trim().length === 0) {
      return this.createEmptyResult(text, startTime);
    }

    const rawEntities = await this.callGlmApi(text);
    const validatedEntities = this.validateAndFilterEntities(rawEntities, text);

    return {
      entities: validatedEntities,
      text,
      processingTimeMs: Date.now() - startTime,
      modelVersion: GLM_MODEL_VERSION,
      extractedAt: new Date().toISOString(),
    };
  }

  /**
   * Extract entities from multiple text segments in batch
   */
  async extractBatch(texts: string[]): Promise<NerExtractionResult[]> {
    const results: NerExtractionResult[] = [];

    for (const text of texts) {
      const result = await this.extract(text);
      results.push(result);
    }

    return results;
  }

  /**
   * Extract entities with specific type filter
   */
  async extractByType(
    text: string,
    types: EntityType[],
  ): Promise<NerExtractionResult> {
    const originalConfig = { ...this.config };
    this.config.enabledTypes = types;

    try {
      return await this.extract(text);
    } finally {
      Object.assign(this.config, originalConfig);
    }
  }

  /**
   * Call GLM 4.7 API for entity extraction
   */
  private async callGlmApi(text: string): Promise<RawEntityResponse[]> {
    if (!this.apiKey) {
      throw new NerExtractorError(
        "GLM API key not configured",
        "API_KEY_MISSING",
        { endpoint: this.apiEndpoint },
      );
    }

    const requestBody = {
      model: GLM_MODEL_VERSION,
      messages: [
        { role: "system", content: NER_SYSTEM_PROMPT },
        { role: "user", content: `Extract entities from:\n\n${text}` },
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
        throw new NerExtractorError(
          `GLM API request failed: ${response.status} ${response.statusText}`,
          "API_REQUEST_FAILED",
          { status: response.status },
        );
      }

      const data = (await response.json()) as GlmApiResponse;
      const content = data.choices?.[0]?.message?.content;

      if (!content) {
        throw new NerExtractorError(
          "Empty response from GLM API",
          "EMPTY_RESPONSE",
        );
      }

      return this.parseGlmResponse(content);
    } catch (error) {
      if (error instanceof NerExtractorError) {
        throw error;
      }
      throw new NerExtractorError(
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
  private parseGlmResponse(content: string): RawEntityResponse[] {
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
      const parsed = JSON.parse(jsonContent);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      throw new NerExtractorError(
        "Failed to parse GLM response as JSON",
        "PARSE_ERROR",
        { content: content.substring(0, 200) },
      );
    }
  }

  /**
   * Validate and filter extracted entities
   */
  private validateAndFilterEntities(
    rawEntities: RawEntityResponse[],
    sourceText: string,
  ): ExtractedEntity[] {
    const validEntities: ExtractedEntity[] = [];
    const enabledTypesSet = new Set(this.config.enabledTypes);

    for (const raw of rawEntities) {
      // Skip if type not enabled
      if (!enabledTypesSet.has(raw.type as EntityType)) {
        continue;
      }

      // Skip if confidence below threshold
      if (raw.confidence < this.config.minConfidence) {
        continue;
      }

      // Validate offsets
      if (!this.validateOffsets(raw, sourceText)) {
        continue;
      }

      // Validate entity type
      if (!this.isValidEntityType(raw.type)) {
        continue;
      }

      const entity: ExtractedEntity = {
        text: raw.text,
        type: raw.type as EntityType,
        startOffset: raw.startOffset,
        endOffset: raw.endOffset,
        confidence: Math.min(1, Math.max(0, raw.confidence)),
      };

      // Add normalized value if available and normalization enabled
      if (this.config.normalizeEntities && raw.normalizedValue) {
        entity.normalizedValue = raw.normalizedValue;
      } else if (this.config.normalizeEntities) {
        entity.normalizedValue = this.normalizeEntity(entity);
      }

      validEntities.push(entity);

      // Limit total entities
      if (validEntities.length >= this.config.maxEntities) {
        break;
      }
    }

    // Remove overlapping entities if not allowed
    if (!this.config.includeOverlapping) {
      return this.removeOverlappingEntities(validEntities);
    }

    return validEntities;
  }

  /**
   * Validate entity offsets against source text
   */
  private validateOffsets(
    entity: RawEntityResponse,
    sourceText: string,
  ): boolean {
    if (entity.startOffset < 0 || entity.endOffset < 0) {
      return false;
    }
    if (entity.startOffset >= entity.endOffset) {
      return false;
    }
    if (entity.endOffset > sourceText.length) {
      return false;
    }
    return true;
  }

  /**
   * Check if entity type is valid
   */
  private isValidEntityType(type: string): boolean {
    return Object.values(EntityType).includes(type as EntityType);
  }

  /**
   * Normalize entity value based on type
   */
  private normalizeEntity(entity: ExtractedEntity): string {
    const text = entity.text.trim();

    switch (entity.type) {
      case EntityType.PERSON:
        return this.normalizePersonName(text);
      case EntityType.ORGANIZATION:
        return this.normalizeOrganization(text);
      case EntityType.LOCATION:
        return this.normalizeLocation(text);
      case EntityType.DATE:
        return this.normalizeDate(text);
      case EntityType.MONEY:
        return this.normalizeMoney(text);
      case EntityType.PERCENTAGE:
        return this.normalizePercentage(text);
      default:
        return text;
    }
  }

  /**
   * Normalize person name
   */
  private normalizePersonName(name: string): string {
    return name
      .split(/\s+/)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
      .join(" ");
  }

  /**
   * Normalize organization name
   */
  private normalizeOrganization(name: string): string {
    const preserveCase = [
      "LLC",
      "Inc",
      "Corp",
      "Ltd",
      "Co",
      "PLC",
      "GmbH",
      "AG",
    ];
    const words = name.split(/\s+/);

    return words
      .map((word) => {
        const upper = word.toUpperCase();
        if (preserveCase.some((p) => upper === p.toUpperCase())) {
          return preserveCase.find((p) => upper === p.toUpperCase()) || word;
        }
        return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
      })
      .join(" ");
  }

  /**
   * Normalize location
   */
  private normalizeLocation(location: string): string {
    return location
      .split(/\s+/)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
      .join(" ");
  }

  /**
   * Normalize date to ISO format where possible
   */
  private normalizeDate(dateStr: string): string {
    try {
      const date = new Date(dateStr);
      if (!isNaN(date.getTime())) {
        return date.toISOString().split("T")[0];
      }
    } catch {
      // Fall through to return original
    }
    return dateStr;
  }

  /**
   * Normalize money value
   */
  private normalizeMoney(money: string): string {
    const cleaned = money.replace(/[,\s]/g, "");
    const match = cleaned.match(
      /([A-Z$\u20AC\u00A3]{0,3})?\s*([\d.]+)\s*([A-Z]{0,3})?/i,
    );

    if (match) {
      const currency = match[1] || match[3] || "USD";
      const amount = parseFloat(match[2]);
      if (!isNaN(amount)) {
        return `${currency.toUpperCase()} ${amount.toFixed(2)}`;
      }
    }
    return money;
  }

  /**
   * Normalize percentage value
   */
  private normalizePercentage(percentage: string): string {
    const match = percentage.match(/([\d.]+)\s*%?/);
    if (match) {
      const value = parseFloat(match[1]);
      if (!isNaN(value)) {
        return `${value}%`;
      }
    }
    return percentage;
  }

  /**
   * Remove overlapping entities, keeping highest confidence
   */
  private removeOverlappingEntities(
    entities: ExtractedEntity[],
  ): ExtractedEntity[] {
    const sorted = [...entities].sort((a, b) => b.confidence - a.confidence);
    const result: ExtractedEntity[] = [];
    const covered = new Set<number>();

    for (const entity of sorted) {
      let hasOverlap = false;
      for (let i = entity.startOffset; i < entity.endOffset; i++) {
        if (covered.has(i)) {
          hasOverlap = true;
          break;
        }
      }

      if (!hasOverlap) {
        result.push(entity);
        for (let i = entity.startOffset; i < entity.endOffset; i++) {
          covered.add(i);
        }
      }
    }

    return result.sort((a, b) => a.startOffset - b.startOffset);
  }

  /**
   * Create empty result for empty input
   */
  private createEmptyResult(
    text: string,
    startTime: number,
  ): NerExtractionResult {
    return {
      entities: [],
      text,
      processingTimeMs: Date.now() - startTime,
      modelVersion: GLM_MODEL_VERSION,
      extractedAt: new Date().toISOString(),
    };
  }

  /**
   * Get entity statistics from extraction result
   */
  getEntityStats(result: NerExtractionResult): Record<EntityType, number> {
    const stats: Record<string, number> = {};

    for (const type of Object.values(EntityType)) {
      stats[type] = 0;
    }

    for (const entity of result.entities) {
      stats[entity.type]++;
    }

    return stats as Record<EntityType, number>;
  }

  /**
   * Filter entities by minimum confidence
   */
  filterByConfidence(
    entities: ExtractedEntity[],
    minConfidence: number,
  ): ExtractedEntity[] {
    return entities.filter((e) => e.confidence >= minConfidence);
  }

  /**
   * Group entities by type
   */
  groupByType(entities: ExtractedEntity[]): Map<EntityType, ExtractedEntity[]> {
    const groups = new Map<EntityType, ExtractedEntity[]>();

    for (const type of Object.values(EntityType)) {
      groups.set(type, []);
    }

    for (const entity of entities) {
      groups.get(entity.type)?.push(entity);
    }

    return groups;
  }

  /**
   * Find co-occurring entities (entities within N characters of each other)
   */
  findCoOccurring(
    entities: ExtractedEntity[],
    maxDistance: number = 100,
  ): Array<[ExtractedEntity, ExtractedEntity]> {
    const pairs: Array<[ExtractedEntity, ExtractedEntity]> = [];

    for (let i = 0; i < entities.length; i++) {
      for (let j = i + 1; j < entities.length; j++) {
        const e1 = entities[i];
        const e2 = entities[j];
        const distance = Math.min(
          Math.abs(e1.endOffset - e2.startOffset),
          Math.abs(e2.endOffset - e1.startOffset),
        );

        if (distance <= maxDistance) {
          pairs.push([e1, e2]);
        }
      }
    }

    return pairs;
  }
}

// Export singleton instance with default configuration
export const nerExtractor = new NerExtractor();
