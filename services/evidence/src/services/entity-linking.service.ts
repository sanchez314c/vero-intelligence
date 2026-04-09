/**
 * Entity Linking Service
 *
 * Links extracted entities to existing graph nodes using fuzzy matching.
 * Handles disambiguation and creates connections between evidence and knowledge graph.
 */

import { z } from "zod";
import {
  ExtractedEntity,
  EntityType,
} from "../processors/extractors/ner.extractor";

/**
 * Linked entity result schema
 */
export const LinkedEntitySchema = z.object({
  extractedEntity: z.object({
    text: z.string(),
    type: z.string(),
    startOffset: z.number(),
    endOffset: z.number(),
    confidence: z.number(),
    normalizedValue: z.string().optional(),
  }),
  linkedNodeId: z.string().uuid().nullable(),
  linkedNodeName: z.string().nullable(),
  linkedNodeType: z.string().nullable(),
  linkConfidence: z.number().min(0).max(1),
  matchType: z.enum(["EXACT", "FUZZY", "ALIAS", "NONE"]),
  disambiguationScore: z.number().min(0).max(1).optional(),
  alternativeCandidates: z
    .array(
      z.object({
        nodeId: z.string().uuid(),
        nodeName: z.string(),
        score: z.number().min(0).max(1),
      }),
    )
    .default([]),
});

export type LinkedEntity = z.infer<typeof LinkedEntitySchema>;

/**
 * Entity linking result schema
 */
export const EntityLinkingResultSchema = z.object({
  linkedEntities: z.array(LinkedEntitySchema),
  newEntitiesCreated: z.number().int().nonnegative(),
  entitiesLinked: z.number().int().nonnegative(),
  entitiesUnlinked: z.number().int().nonnegative(),
  evidenceId: z.string().uuid().optional(),
  processingTimeMs: z.number().nonnegative(),
  linkedAt: z.string().datetime(),
});

export type EntityLinkingResult = z.infer<typeof EntityLinkingResultSchema>;

/**
 * Entity linking configuration schema
 */
export const EntityLinkingConfigSchema = z.object({
  minMatchScore: z.number().min(0).max(1).default(0.7),
  fuzzyMatchThreshold: z.number().min(0).max(1).default(0.8),
  maxCandidates: z.number().int().positive().default(5),
  enableAliasMatching: z.boolean().default(true),
  enableFuzzyMatching: z.boolean().default(true),
  autoCreateUnmatched: z.boolean().default(false),
  typeMapping: z.record(z.string(), z.string()).default({
    PERSON: "Person",
    ORGANIZATION: "Organization",
    LOCATION: "Location",
    DATE: "Event",
    MONEY: "Transaction",
    PERCENTAGE: "Metric",
  }),
});

export type EntityLinkingConfig = z.infer<typeof EntityLinkingConfigSchema>;

/**
 * Graph node interface (from knowledge base)
 */
export interface GraphNode {
  id: string;
  name: string;
  type: string;
  aliases: string[];
  properties: Record<string, unknown>;
}

/**
 * Graph node repository interface
 */
export interface GraphNodeRepository {
  findByName(name: string, type?: string): Promise<GraphNode[]>;
  findByAlias(alias: string, type?: string): Promise<GraphNode[]>;
  searchFuzzy(
    query: string,
    type?: string,
    limit?: number,
  ): Promise<GraphNode[]>;
  create(node: Omit<GraphNode, "id">): Promise<GraphNode>;
  addAlias(nodeId: string, alias: string): Promise<void>;
  linkEvidence(
    nodeId: string,
    evidenceId: string,
    confidence: number,
  ): Promise<void>;
}

/**
 * Entity Linking Error
 */
export class EntityLinkingError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "EntityLinkingError";
  }
}

/**
 * Match type enumeration
 */
export const MatchType = {
  EXACT: "EXACT",
  FUZZY: "FUZZY",
  ALIAS: "ALIAS",
  NONE: "NONE",
} as const;

export type MatchType = (typeof MatchType)[keyof typeof MatchType];

/**
 * Entity Linking Service
 *
 * Matches extracted entities to existing knowledge graph nodes with
 * fuzzy matching, alias resolution, and disambiguation.
 */
export class EntityLinkingService {
  private readonly config: EntityLinkingConfig;
  private graphRepository: GraphNodeRepository | null = null;

  constructor(config?: Partial<EntityLinkingConfig>) {
    this.config = EntityLinkingConfigSchema.parse(config || {});
  }

  /**
   * Set the graph node repository
   */
  setRepository(repository: GraphNodeRepository): void {
    this.graphRepository = repository;
  }

  /**
   * Link extracted entities to graph nodes
   */
  async linkEntities(
    entities: ExtractedEntity[],
    evidenceId?: string,
  ): Promise<EntityLinkingResult> {
    const startTime = Date.now();
    const linkedEntities: LinkedEntity[] = [];
    let newEntitiesCreated = 0;
    let entitiesLinked = 0;
    let entitiesUnlinked = 0;

    for (const entity of entities) {
      const linked = await this.linkSingleEntity(entity);
      linkedEntities.push(linked);

      if (linked.linkedNodeId) {
        entitiesLinked++;

        // Create evidence link if repository available and evidenceId provided
        if (this.graphRepository && evidenceId) {
          await this.graphRepository.linkEvidence(
            linked.linkedNodeId,
            evidenceId,
            linked.linkConfidence,
          );
        }
      } else if (this.config.autoCreateUnmatched) {
        const newNode = await this.createNewNode(entity);
        if (newNode) {
          linked.linkedNodeId = newNode.id;
          linked.linkedNodeName = newNode.name;
          linked.linkedNodeType = newNode.type;
          linked.linkConfidence = 1.0;
          linked.matchType = MatchType.EXACT;
          newEntitiesCreated++;

          if (this.graphRepository && evidenceId) {
            await this.graphRepository.linkEvidence(
              newNode.id,
              evidenceId,
              1.0,
            );
          }
        } else {
          entitiesUnlinked++;
        }
      } else {
        entitiesUnlinked++;
      }
    }

    return {
      linkedEntities,
      newEntitiesCreated,
      entitiesLinked,
      entitiesUnlinked,
      evidenceId,
      processingTimeMs: Date.now() - startTime,
      linkedAt: new Date().toISOString(),
    };
  }

  /**
   * Link a single entity to graph nodes
   */
  private async linkSingleEntity(
    entity: ExtractedEntity,
  ): Promise<LinkedEntity> {
    const baseLinked: LinkedEntity = {
      extractedEntity: {
        text: entity.text,
        type: entity.type,
        startOffset: entity.startOffset,
        endOffset: entity.endOffset,
        confidence: entity.confidence,
        normalizedValue: entity.normalizedValue,
      },
      linkedNodeId: null,
      linkedNodeName: null,
      linkedNodeType: null,
      linkConfidence: 0,
      matchType: MatchType.NONE,
      alternativeCandidates: [],
    };

    if (!this.graphRepository) {
      return baseLinked;
    }

    const graphType = this.config.typeMapping[entity.type] || entity.type;
    const normalizedName = entity.normalizedValue || entity.text;

    // Try exact match first
    const exactMatches = await this.graphRepository.findByName(
      normalizedName,
      graphType,
    );
    if (exactMatches.length > 0) {
      const best = exactMatches[0];
      return {
        ...baseLinked,
        linkedNodeId: best.id,
        linkedNodeName: best.name,
        linkedNodeType: best.type,
        linkConfidence: 1.0,
        matchType: MatchType.EXACT,
        alternativeCandidates: exactMatches
          .slice(1, this.config.maxCandidates + 1)
          .map((n) => ({
            nodeId: n.id,
            nodeName: n.name,
            score: 0.99,
          })),
      };
    }

    // Try alias match
    if (this.config.enableAliasMatching) {
      const aliasMatches = await this.graphRepository.findByAlias(
        normalizedName,
        graphType,
      );
      if (aliasMatches.length > 0) {
        const best = aliasMatches[0];
        return {
          ...baseLinked,
          linkedNodeId: best.id,
          linkedNodeName: best.name,
          linkedNodeType: best.type,
          linkConfidence: 0.95,
          matchType: MatchType.ALIAS,
          alternativeCandidates: aliasMatches
            .slice(1, this.config.maxCandidates + 1)
            .map((n) => ({
              nodeId: n.id,
              nodeName: n.name,
              score: 0.9,
            })),
        };
      }
    }

    // Try fuzzy match
    if (this.config.enableFuzzyMatching) {
      const fuzzyMatches = await this.graphRepository.searchFuzzy(
        normalizedName,
        graphType,
        this.config.maxCandidates,
      );

      const scoredMatches = fuzzyMatches
        .map((node) => ({
          node,
          score: this.calculateSimilarity(normalizedName, node.name),
        }))
        .filter((m) => m.score >= this.config.fuzzyMatchThreshold);

      if (scoredMatches.length > 0) {
        scoredMatches.sort((a, b) => b.score - a.score);
        const best = scoredMatches[0];

        // Disambiguation if multiple candidates are close
        const disambiguationScore = this.calculateDisambiguationScore(
          entity,
          best.node,
          scoredMatches.slice(1).map((m) => m.node),
        );

        return {
          ...baseLinked,
          linkedNodeId: best.node.id,
          linkedNodeName: best.node.name,
          linkedNodeType: best.node.type,
          linkConfidence: best.score * disambiguationScore,
          matchType: MatchType.FUZZY,
          disambiguationScore,
          alternativeCandidates: scoredMatches
            .slice(1, this.config.maxCandidates + 1)
            .map((m) => ({
              nodeId: m.node.id,
              nodeName: m.node.name,
              score: m.score,
            })),
        };
      }
    }

    return baseLinked;
  }

  /**
   * Create a new graph node for unmatched entity
   */
  private async createNewNode(
    entity: ExtractedEntity,
  ): Promise<GraphNode | null> {
    if (!this.graphRepository) {
      return null;
    }

    try {
      const graphType = this.config.typeMapping[entity.type] || entity.type;
      const node = await this.graphRepository.create({
        name: entity.normalizedValue || entity.text,
        type: graphType,
        aliases:
          entity.normalizedValue && entity.normalizedValue !== entity.text
            ? [entity.text]
            : [],
        properties: {
          sourceType: "ENTITY_EXTRACTION",
          originalText: entity.text,
          entityType: entity.type,
          confidence: entity.confidence,
          createdAt: new Date().toISOString(),
        },
      });

      return node;
    } catch (error) {
      throw new EntityLinkingError(
        `Failed to create node: ${error instanceof Error ? error.message : "Unknown error"}`,
        "NODE_CREATION_FAILED",
        { entity: entity.text },
      );
    }
  }

  /**
   * Calculate string similarity using Levenshtein-based Jaro-Winkler
   */
  private calculateSimilarity(s1: string, s2: string): number {
    const str1 = s1.toLowerCase().trim();
    const str2 = s2.toLowerCase().trim();

    if (str1 === str2) return 1.0;
    if (str1.length === 0 || str2.length === 0) return 0.0;

    const matchWindow = Math.floor(Math.max(str1.length, str2.length) / 2) - 1;
    const str1Matches = new Array(str1.length).fill(false);
    const str2Matches = new Array(str2.length).fill(false);

    let matches = 0;
    let transpositions = 0;

    // Find matches
    for (let i = 0; i < str1.length; i++) {
      const start = Math.max(0, i - matchWindow);
      const end = Math.min(i + matchWindow + 1, str2.length);

      for (let j = start; j < end; j++) {
        if (str2Matches[j] || str1[i] !== str2[j]) continue;
        str1Matches[i] = true;
        str2Matches[j] = true;
        matches++;
        break;
      }
    }

    if (matches === 0) return 0.0;

    // Count transpositions
    let k = 0;
    for (let i = 0; i < str1.length; i++) {
      if (!str1Matches[i]) continue;
      while (!str2Matches[k]) k++;
      if (str1[i] !== str2[k]) transpositions++;
      k++;
    }

    // Jaro similarity
    const jaro =
      (matches / str1.length +
        matches / str2.length +
        (matches - transpositions / 2) / matches) /
      3;

    // Jaro-Winkler adjustment for common prefix
    let prefix = 0;
    for (let i = 0; i < Math.min(4, Math.min(str1.length, str2.length)); i++) {
      if (str1[i] === str2[i]) prefix++;
      else break;
    }

    return jaro + prefix * 0.1 * (1 - jaro);
  }

  /**
   * Calculate disambiguation score when multiple candidates exist
   */
  private calculateDisambiguationScore(
    entity: ExtractedEntity,
    bestMatch: GraphNode,
    alternatives: GraphNode[],
  ): number {
    if (alternatives.length === 0) {
      return 1.0;
    }

    // Factor 1: Type match
    const expectedType = this.config.typeMapping[entity.type] || entity.type;
    const typeMatch = bestMatch.type === expectedType ? 1.0 : 0.8;

    // Factor 2: Score gap from alternatives
    const bestScore = this.calculateSimilarity(entity.text, bestMatch.name);
    const nextBestScore =
      alternatives.length > 0
        ? Math.max(
            ...alternatives.map((a) =>
              this.calculateSimilarity(entity.text, a.name),
            ),
          )
        : 0;
    const scoreGap = bestScore - nextBestScore;
    const gapFactor = Math.min(1.0, scoreGap * 2 + 0.5);

    // Factor 3: Alias evidence
    const hasAliasEvidence = bestMatch.aliases.some(
      (alias) => this.calculateSimilarity(entity.text, alias) > 0.9,
    )
      ? 1.1
      : 1.0;

    return Math.min(1.0, typeMatch * gapFactor * hasAliasEvidence);
  }

  /**
   * Batch link entities with deduplication
   */
  async batchLinkEntities(
    entityBatches: Array<{ entities: ExtractedEntity[]; evidenceId: string }>,
  ): Promise<EntityLinkingResult[]> {
    const results: EntityLinkingResult[] = [];

    for (const batch of entityBatches) {
      const result = await this.linkEntities(batch.entities, batch.evidenceId);
      results.push(result);
    }

    return results;
  }

  /**
   * Re-link entity with manual selection
   */
  async relinkEntity(
    entity: ExtractedEntity,
    selectedNodeId: string,
    evidenceId?: string,
  ): Promise<LinkedEntity> {
    if (!this.graphRepository) {
      throw new EntityLinkingError(
        "Graph repository not configured",
        "REPOSITORY_NOT_SET",
      );
    }

    const nodes = await this.graphRepository.findByName(selectedNodeId);
    const selectedNode = nodes.find((n) => n.id === selectedNodeId);

    if (!selectedNode) {
      throw new EntityLinkingError(
        `Node not found: ${selectedNodeId}`,
        "NODE_NOT_FOUND",
        { nodeId: selectedNodeId },
      );
    }

    // Add entity text as alias if different
    if (entity.text.toLowerCase() !== selectedNode.name.toLowerCase()) {
      await this.graphRepository.addAlias(selectedNodeId, entity.text);
    }

    // Link evidence if provided
    if (evidenceId) {
      await this.graphRepository.linkEvidence(selectedNodeId, evidenceId, 1.0);
    }

    return {
      extractedEntity: {
        text: entity.text,
        type: entity.type,
        startOffset: entity.startOffset,
        endOffset: entity.endOffset,
        confidence: entity.confidence,
        normalizedValue: entity.normalizedValue,
      },
      linkedNodeId: selectedNode.id,
      linkedNodeName: selectedNode.name,
      linkedNodeType: selectedNode.type,
      linkConfidence: 1.0,
      matchType: MatchType.EXACT,
      alternativeCandidates: [],
    };
  }

  /**
   * Get linking statistics
   */
  getLinkingStats(results: EntityLinkingResult[]): {
    totalEntities: number;
    totalLinked: number;
    totalUnlinked: number;
    totalCreated: number;
    linkRate: number;
    matchTypeDistribution: Record<MatchType, number>;
  } {
    let totalEntities = 0;
    let totalLinked = 0;
    let totalUnlinked = 0;
    let totalCreated = 0;
    const matchTypeCounts: Record<string, number> = {
      EXACT: 0,
      FUZZY: 0,
      ALIAS: 0,
      NONE: 0,
    };

    for (const result of results) {
      totalEntities += result.linkedEntities.length;
      totalLinked += result.entitiesLinked;
      totalUnlinked += result.entitiesUnlinked;
      totalCreated += result.newEntitiesCreated;

      for (const linked of result.linkedEntities) {
        matchTypeCounts[linked.matchType]++;
      }
    }

    return {
      totalEntities,
      totalLinked,
      totalUnlinked,
      totalCreated,
      linkRate: totalEntities > 0 ? totalLinked / totalEntities : 0,
      matchTypeDistribution: matchTypeCounts as Record<MatchType, number>,
    };
  }
}

// Export singleton instance with default configuration
export const entityLinkingService = new EntityLinkingService();
