/**
 * Relationship Extractor
 *
 * Identifies and extracts relationships between named entities using Z.ai GLM 4.7.
 * Supports: WORKS_FOR, LOCATED_IN, OWNS, FOUNDED_BY, RELATED_TO
 */

import { z } from "zod";
import {
  ExtractedEntity,
  ExtractedEntitySchema,
  EntityType,
} from "./ner.extractor";

/**
 * Relationship type enumeration
 */
export const RelationType = {
  WORKS_FOR: "WORKS_FOR",
  LOCATED_IN: "LOCATED_IN",
  OWNS: "OWNS",
  FOUNDED_BY: "FOUNDED_BY",
  RELATED_TO: "RELATED_TO",
} as const;

export type RelationType = (typeof RelationType)[keyof typeof RelationType];

export const RelationTypeSchema = z.enum([
  "WORKS_FOR",
  "LOCATED_IN",
  "OWNS",
  "FOUNDED_BY",
  "RELATED_TO",
]);

/**
 * Extracted relationship schema
 */
export const ExtractedRelationSchema = z.object({
  source: ExtractedEntitySchema,
  target: ExtractedEntitySchema,
  relation: RelationTypeSchema,
  confidence: z.number().min(0).max(1),
  evidence: z.string().optional(),
  bidirectional: z.boolean().default(false),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export type ExtractedRelation = z.infer<typeof ExtractedRelationSchema>;

/**
 * Relation extraction result schema
 */
export const RelationExtractionResultSchema = z.object({
  relations: z.array(ExtractedRelationSchema),
  entities: z.array(ExtractedEntitySchema),
  text: z.string(),
  processingTimeMs: z.number().nonnegative(),
  modelVersion: z.string(),
  extractedAt: z.string().datetime(),
});

export type RelationExtractionResult = z.infer<
  typeof RelationExtractionResultSchema
>;

/**
 * Relation extraction configuration
 */
export const RelationConfigSchema = z.object({
  minConfidence: z.number().min(0).max(1).default(0.6),
  maxRelations: z.number().int().positive().default(500),
  enabledRelations: z
    .array(RelationTypeSchema)
    .default(["WORKS_FOR", "LOCATED_IN", "OWNS", "FOUNDED_BY", "RELATED_TO"]),
  includeEvidence: z.boolean().default(true),
  maxEvidenceLength: z.number().int().positive().default(200),
});

export type RelationConfig = z.infer<typeof RelationConfigSchema>;

/**
 * GLM 4.7 API configuration
 */
const GLM_API_ENDPOINT =
  process.env.GLM_API_ENDPOINT || "https://api.z.ai/v1/chat/completions";
const GLM_API_KEY = process.env.GLM_API_KEY || "";
const GLM_MODEL_VERSION = "glm-4.7";

/**
 * Relationship extraction prompt template
 */
const RELATION_SYSTEM_PROMPT = `You are a Relationship Extraction system. Given text and a list of entities, identify relationships between them.

For each relationship found, provide:
- sourceIndex: Index of source entity in the provided list (0-indexed)
- targetIndex: Index of target entity in the provided list (0-indexed)
- relation: One of WORKS_FOR, LOCATED_IN, OWNS, FOUNDED_BY, RELATED_TO
- confidence: Your confidence score from 0.0 to 1.0
- evidence: The text snippet that supports this relationship
- bidirectional: Whether the relationship applies both ways

Relationship definitions:
- WORKS_FOR: Subject works for/employed by target (PERSON -> ORGANIZATION)
- LOCATED_IN: Subject is located in/at target (ENTITY -> LOCATION)
- OWNS: Subject owns/possesses target (PERSON/ORGANIZATION -> ENTITY)
- FOUNDED_BY: Subject was founded/created by target (ORGANIZATION -> PERSON)
- RELATED_TO: General association between entities

Return ONLY valid JSON array of relationships. No explanations.`;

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
 * Raw relation from GLM response
 */
interface RawRelationResponse {
  sourceIndex: number;
  targetIndex: number;
  relation: string;
  confidence: number;
  evidence?: string;
  bidirectional?: boolean;
}

/**
 * Relation Extractor Error
 */
export class RelationExtractorError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "RelationExtractorError";
  }
}

/**
 * Valid relationship pairs by entity type
 */
const VALID_RELATION_PAIRS: Record<
  RelationType,
  Array<[EntityType[], EntityType[]]>
> = {
  WORKS_FOR: [[["PERSON"], ["ORGANIZATION"]]],
  LOCATED_IN: [[["PERSON", "ORGANIZATION"], ["LOCATION"]]],
  OWNS: [
    [
      ["PERSON", "ORGANIZATION"],
      ["ORGANIZATION", "LOCATION"],
    ],
  ],
  FOUNDED_BY: [[["ORGANIZATION"], ["PERSON"]]],
  RELATED_TO: [
    [
      ["PERSON", "ORGANIZATION", "LOCATION", "DATE", "MONEY", "PERCENTAGE"],
      ["PERSON", "ORGANIZATION", "LOCATION", "DATE", "MONEY", "PERCENTAGE"],
    ],
  ],
};

/**
 * Relationship Extractor
 *
 * Uses Z.ai GLM 4.7 to identify relationships between extracted entities.
 */
export class RelationExtractor {
  private readonly config: RelationConfig;
  private readonly apiEndpoint: string;
  private readonly apiKey: string;

  constructor(config?: Partial<RelationConfig>) {
    this.config = RelationConfigSchema.parse(config || {});
    this.apiEndpoint = GLM_API_ENDPOINT;
    this.apiKey = GLM_API_KEY;
  }

  /**
   * Extract relationships from text given entities
   */
  async extract(
    text: string,
    entities: ExtractedEntity[],
  ): Promise<RelationExtractionResult> {
    const startTime = Date.now();

    if (!text || text.trim().length === 0 || entities.length < 2) {
      return this.createEmptyResult(text, entities, startTime);
    }

    const rawRelations = await this.callGlmApi(text, entities);
    const validatedRelations = this.validateAndFilterRelations(
      rawRelations,
      entities,
    );

    return {
      relations: validatedRelations,
      entities,
      text,
      processingTimeMs: Date.now() - startTime,
      modelVersion: GLM_MODEL_VERSION,
      extractedAt: new Date().toISOString(),
    };
  }

  /**
   * Extract relations from pre-extracted NER results
   */
  async extractFromNerResult(
    text: string,
    nerEntities: ExtractedEntity[],
  ): Promise<RelationExtractionResult> {
    return this.extract(text, nerEntities);
  }

  /**
   * Extract specific relation types only
   */
  async extractByType(
    text: string,
    entities: ExtractedEntity[],
    relationTypes: RelationType[],
  ): Promise<RelationExtractionResult> {
    const originalConfig = { ...this.config };
    this.config.enabledRelations = relationTypes;

    try {
      return await this.extract(text, entities);
    } finally {
      Object.assign(this.config, originalConfig);
    }
  }

  /**
   * Call GLM 4.7 API for relationship extraction
   */
  private async callGlmApi(
    text: string,
    entities: ExtractedEntity[],
  ): Promise<RawRelationResponse[]> {
    if (!this.apiKey) {
      throw new RelationExtractorError(
        "GLM API key not configured",
        "API_KEY_MISSING",
        { endpoint: this.apiEndpoint },
      );
    }

    const entityList = entities
      .map((e, i) => `${i}: "${e.text}" (${e.type})`)
      .join("\n");

    const userPrompt = `Text:\n${text}\n\nEntities:\n${entityList}\n\nExtract relationships between these entities.`;

    const requestBody = {
      model: GLM_MODEL_VERSION,
      messages: [
        { role: "system", content: RELATION_SYSTEM_PROMPT },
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
        throw new RelationExtractorError(
          `GLM API request failed: ${response.status} ${response.statusText}`,
          "API_REQUEST_FAILED",
          { status: response.status },
        );
      }

      const data = (await response.json()) as GlmApiResponse;
      const content = data.choices?.[0]?.message?.content;

      if (!content) {
        throw new RelationExtractorError(
          "Empty response from GLM API",
          "EMPTY_RESPONSE",
        );
      }

      return this.parseGlmResponse(content);
    } catch (error) {
      if (error instanceof RelationExtractorError) {
        throw error;
      }
      throw new RelationExtractorError(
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
  private parseGlmResponse(content: string): RawRelationResponse[] {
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
      throw new RelationExtractorError(
        "Failed to parse GLM response as JSON",
        "PARSE_ERROR",
        { content: content.substring(0, 200) },
      );
    }
  }

  /**
   * Validate and filter extracted relations
   */
  private validateAndFilterRelations(
    rawRelations: RawRelationResponse[],
    entities: ExtractedEntity[],
  ): ExtractedRelation[] {
    const validRelations: ExtractedRelation[] = [];
    const enabledRelationsSet = new Set(this.config.enabledRelations);

    for (const raw of rawRelations) {
      // Skip if relation type not enabled
      if (!enabledRelationsSet.has(raw.relation as RelationType)) {
        continue;
      }

      // Skip if confidence below threshold
      if (raw.confidence < this.config.minConfidence) {
        continue;
      }

      // Validate entity indices
      if (!this.validateIndices(raw, entities.length)) {
        continue;
      }

      // Validate relation type
      if (!this.isValidRelationType(raw.relation)) {
        continue;
      }

      const sourceEntity = entities[raw.sourceIndex];
      const targetEntity = entities[raw.targetIndex];

      // Validate entity type compatibility
      if (
        !this.isValidEntityPair(
          sourceEntity.type,
          targetEntity.type,
          raw.relation as RelationType,
        )
      ) {
        continue;
      }

      const relation: ExtractedRelation = {
        source: sourceEntity,
        target: targetEntity,
        relation: raw.relation as RelationType,
        confidence: Math.min(1, Math.max(0, raw.confidence)),
        bidirectional: raw.bidirectional ?? false,
      };

      // Add evidence if enabled
      if (this.config.includeEvidence && raw.evidence) {
        relation.evidence = raw.evidence.substring(
          0,
          this.config.maxEvidenceLength,
        );
      }

      validRelations.push(relation);

      // Limit total relations
      if (validRelations.length >= this.config.maxRelations) {
        break;
      }
    }

    return validRelations;
  }

  /**
   * Validate entity indices
   */
  private validateIndices(
    relation: RawRelationResponse,
    entityCount: number,
  ): boolean {
    if (relation.sourceIndex < 0 || relation.sourceIndex >= entityCount) {
      return false;
    }
    if (relation.targetIndex < 0 || relation.targetIndex >= entityCount) {
      return false;
    }
    if (relation.sourceIndex === relation.targetIndex) {
      return false;
    }
    return true;
  }

  /**
   * Check if relation type is valid
   */
  private isValidRelationType(type: string): boolean {
    return Object.values(RelationType).includes(type as RelationType);
  }

  /**
   * Check if entity pair is valid for relation type
   */
  private isValidEntityPair(
    sourceType: EntityType,
    targetType: EntityType,
    relationType: RelationType,
  ): boolean {
    const validPairs = VALID_RELATION_PAIRS[relationType];

    for (const [sourceTypes, targetTypes] of validPairs) {
      if (
        sourceTypes.includes(sourceType) &&
        targetTypes.includes(targetType)
      ) {
        return true;
      }
    }

    return false;
  }

  /**
   * Create empty result for insufficient input
   */
  private createEmptyResult(
    text: string,
    entities: ExtractedEntity[],
    startTime: number,
  ): RelationExtractionResult {
    return {
      relations: [],
      entities,
      text,
      processingTimeMs: Date.now() - startTime,
      modelVersion: GLM_MODEL_VERSION,
      extractedAt: new Date().toISOString(),
    };
  }

  /**
   * Get relation statistics from extraction result
   */
  getRelationStats(
    result: RelationExtractionResult,
  ): Record<RelationType, number> {
    const stats: Record<string, number> = {};

    for (const type of Object.values(RelationType)) {
      stats[type] = 0;
    }

    for (const relation of result.relations) {
      stats[relation.relation]++;
    }

    return stats as Record<RelationType, number>;
  }

  /**
   * Filter relations by minimum confidence
   */
  filterByConfidence(
    relations: ExtractedRelation[],
    minConfidence: number,
  ): ExtractedRelation[] {
    return relations.filter((r) => r.confidence >= minConfidence);
  }

  /**
   * Group relations by type
   */
  groupByType(
    relations: ExtractedRelation[],
  ): Map<RelationType, ExtractedRelation[]> {
    const groups = new Map<RelationType, ExtractedRelation[]>();

    for (const type of Object.values(RelationType)) {
      groups.set(type, []);
    }

    for (const relation of relations) {
      groups.get(relation.relation)?.push(relation);
    }

    return groups;
  }

  /**
   * Find all relations involving a specific entity
   */
  findRelationsForEntity(
    relations: ExtractedRelation[],
    entity: ExtractedEntity,
  ): ExtractedRelation[] {
    return relations.filter(
      (r) => r.source.text === entity.text || r.target.text === entity.text,
    );
  }

  /**
   * Build adjacency list representation of relations
   */
  buildRelationGraph(
    relations: ExtractedRelation[],
  ): Map<string, Array<{ entity: string; relation: RelationType }>> {
    const graph = new Map<
      string,
      Array<{ entity: string; relation: RelationType }>
    >();

    for (const relation of relations) {
      const sourceKey = `${relation.source.text}:${relation.source.type}`;
      const targetKey = `${relation.target.text}:${relation.target.type}`;

      if (!graph.has(sourceKey)) {
        graph.set(sourceKey, []);
      }
      graph
        .get(sourceKey)
        ?.push({ entity: targetKey, relation: relation.relation });

      if (relation.bidirectional) {
        if (!graph.has(targetKey)) {
          graph.set(targetKey, []);
        }
        graph
          .get(targetKey)
          ?.push({ entity: sourceKey, relation: relation.relation });
      }
    }

    return graph;
  }

  /**
   * Get entity clusters based on relations
   */
  getEntityClusters(relations: ExtractedRelation[]): Set<string>[] {
    const graph = this.buildRelationGraph(relations);
    const visited = new Set<string>();
    const clusters: Set<string>[] = [];

    const dfs = (node: string, cluster: Set<string>): void => {
      if (visited.has(node)) return;
      visited.add(node);
      cluster.add(node);

      const neighbors = graph.get(node) || [];
      for (const neighbor of neighbors) {
        dfs(neighbor.entity, cluster);
      }
    };

    for (const node of graph.keys()) {
      if (!visited.has(node)) {
        const cluster = new Set<string>();
        dfs(node, cluster);
        if (cluster.size > 0) {
          clusters.push(cluster);
        }
      }
    }

    return clusters;
  }
}

// Export singleton instance with default configuration
export const relationExtractor = new RelationExtractor();
