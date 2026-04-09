/**
 * Relationship Service
 * CRUD operations for graph edges/relationships
 */

import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import {
  getGraph,
  buildNodeKey,
  parseNodeKey,
  createEdge,
  getEdge,
  updateEdge,
  deleteEdge,
  getNodeEdges,
  getEdgesByType,
  getEdgesBetween,
  type RelationshipType as DbRelationshipType,
  type EdgeAttributes,
} from "@vero/db/graph";
import {
  RelationshipType,
  CreateRelationshipDto,
  UpdateRelationshipDto,
} from "../dto/create-relationship.dto";
import { RelationshipFilterDto, PaginationDto } from "../dto/graph-query.dto";
import {
  GraphRelationship,
  GraphRelationshipWithNodes,
  PaginatedRelationshipsResult,
  GraphNode,
} from "../dto/analysis-result.dto";
import { NodeType } from "../dto/create-node.dto";

@Injectable()
export class RelationshipService {
  private readonly logger = new Logger(RelationshipService.name);

  /**
   * Create a new relationship
   */
  createRelationship(input: CreateRelationshipDto): GraphRelationship {
    const graph = getGraph();

    // Resolve source and target node keys
    const sourceKey = this.resolveNodeKey(input.sourceId);
    const targetKey = this.resolveNodeKey(input.targetId);

    if (!sourceKey || !graph.hasNode(sourceKey)) {
      throw new NotFoundException(`Source node not found: ${input.sourceId}`);
    }

    if (!targetKey || !graph.hasNode(targetKey)) {
      throw new NotFoundException(`Target node not found: ${input.targetId}`);
    }

    const result = createEdge({
      sourceKey,
      targetKey,
      relationshipType: input.type as DbRelationshipType,
      confidence: input.confidence,
      source: input.source,
      notes: input.notes,
      attributes: input.properties,
    });

    this.logger.debug(`Created relationship: ${result.key}`);

    return this.formatRelationship(
      result.key,
      result.attributes,
      sourceKey,
      targetKey,
    );
  }

  /**
   * Get a relationship by key
   */
  getRelationship(edgeKey: string): GraphRelationship | null {
    const result = getEdge(edgeKey);
    if (!result) return null;

    return this.formatRelationship(
      result.key,
      result.attributes,
      result.sourceKey,
      result.targetKey,
    );
  }

  /**
   * Get a relationship with resolved nodes
   */
  getRelationshipWithNodes(edgeKey: string): GraphRelationshipWithNodes | null {
    const graph = getGraph();
    const result = getEdge(edgeKey);
    if (!result) return null;

    const sourceAttrs = graph.getNodeAttributes(result.sourceKey);
    const targetAttrs = graph.getNodeAttributes(result.targetKey);

    const relationship = this.formatRelationship(
      result.key,
      result.attributes,
      result.sourceKey,
      result.targetKey,
    );

    return {
      ...relationship,
      source: this.formatNode(result.sourceKey, sourceAttrs),
      target: this.formatNode(result.targetKey, targetAttrs),
    };
  }

  /**
   * Update a relationship
   */
  updateRelationship(
    edgeKey: string,
    input: UpdateRelationshipDto,
  ): GraphRelationship {
    const existing = getEdge(edgeKey);
    if (!existing) {
      throw new NotFoundException(`Relationship not found: ${edgeKey}`);
    }

    const updates: Partial<EdgeAttributes> = {};
    if (input.confidence !== undefined) updates.confidence = input.confidence;
    if (input.source !== undefined) updates.source = input.source;
    if (input.notes !== undefined) updates.notes = input.notes;

    const result = updateEdge(edgeKey, {
      ...updates,
      ...input.properties,
    } as any);

    this.logger.debug(`Updated relationship: ${edgeKey}`);

    return this.formatRelationship(
      result.key,
      result.attributes,
      result.sourceKey,
      result.targetKey,
    );
  }

  /**
   * Delete a relationship
   */
  deleteRelationship(edgeKey: string): boolean {
    const result = deleteEdge(edgeKey);
    if (result) {
      this.logger.debug(`Deleted relationship: ${edgeKey}`);
    }
    return result;
  }

  /**
   * Get all relationships for a node
   */
  getNodeRelationships(nodeKey: string): GraphRelationship[] {
    const edges = getNodeEdges(nodeKey);
    return edges.map((edge) =>
      this.formatRelationship(
        edge.key,
        edge.attributes,
        edge.sourceKey,
        edge.targetKey,
      ),
    );
  }

  /**
   * Get relationships between two nodes
   */
  getRelationshipsBetween(
    sourceKey: string,
    targetKey: string,
  ): GraphRelationship[] {
    const edges = getEdgesBetween(sourceKey, targetKey);
    return edges.map((edge) =>
      this.formatRelationship(
        edge.key,
        edge.attributes,
        edge.sourceKey,
        edge.targetKey,
      ),
    );
  }

  /**
   * Get relationships by type
   */
  getRelationshipsByType(type: RelationshipType): GraphRelationship[] {
    const edges = getEdgesByType(type as DbRelationshipType);
    return edges.map((edge) =>
      this.formatRelationship(
        edge.key,
        edge.attributes,
        edge.sourceKey,
        edge.targetKey,
      ),
    );
  }

  /**
   * List relationships with filtering and pagination
   */
  listRelationships(
    filter?: RelationshipFilterDto,
    pagination?: PaginationDto,
  ): PaginatedRelationshipsResult {
    const graph = getGraph();
    const relationships: GraphRelationship[] = [];

    graph.forEachEdge((edgeKey, attributes, source, target) => {
      const relationship = this.formatRelationship(
        edgeKey,
        attributes as EdgeAttributes,
        source,
        target,
      );

      if (this.matchesFilter(relationship, filter, source, target)) {
        relationships.push(relationship);
      }
    });

    // Sort by createdAt descending
    relationships.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const offset = pagination?.offset ?? 0;
    const limit = pagination?.limit ?? 50;
    const paginatedRelationships = relationships.slice(offset, offset + limit);

    return {
      relationships: paginatedRelationships,
      total: relationships.length,
      offset,
      limit,
      hasMore: offset + limit < relationships.length,
    };
  }

  /**
   * Get outgoing relationships from a node
   */
  getOutgoingRelationships(nodeKey: string): GraphRelationship[] {
    const graph = getGraph();
    const relationships: GraphRelationship[] = [];

    if (!graph.hasNode(nodeKey)) {
      return relationships;
    }

    graph.forEachOutEdge(nodeKey, (edgeKey, attributes, source, target) => {
      relationships.push(
        this.formatRelationship(
          edgeKey,
          attributes as EdgeAttributes,
          source,
          target,
        ),
      );
    });

    return relationships;
  }

  /**
   * Get incoming relationships to a node
   */
  getIncomingRelationships(nodeKey: string): GraphRelationship[] {
    const graph = getGraph();
    const relationships: GraphRelationship[] = [];

    if (!graph.hasNode(nodeKey)) {
      return relationships;
    }

    graph.forEachInEdge(nodeKey, (edgeKey, attributes, source, target) => {
      relationships.push(
        this.formatRelationship(
          edgeKey,
          attributes as EdgeAttributes,
          source,
          target,
        ),
      );
    });

    return relationships;
  }

  /**
   * Batch create relationships
   */
  batchCreate(inputs: CreateRelationshipDto[]): {
    created: GraphRelationship[];
    failed: Array<{ index: number; error: string }>;
  } {
    const created: GraphRelationship[] = [];
    const failed: Array<{ index: number; error: string }> = [];

    inputs.forEach((input, index) => {
      try {
        const relationship = this.createRelationship(input);
        created.push(relationship);
      } catch (error) {
        failed.push({
          index,
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }
    });

    return { created, failed };
  }

  /**
   * Resolve node key from ID or key
   */
  private resolveNodeKey(idOrKey: string): string | null {
    const graph = getGraph();

    // If it's already a valid key
    if (graph.hasNode(idOrKey)) {
      return idOrKey;
    }

    // Try to find by ID across all node types
    const nodeTypes: string[] = [
      "person",
      "organization",
      "location",
      "event",
      "document",
      "claim",
    ];
    for (const type of nodeTypes) {
      const key = `${type}:${idOrKey}`;
      if (graph.hasNode(key)) {
        return key;
      }
    }

    return null;
  }

  /**
   * Check if filter matches relationship
   */
  private matchesFilter(
    relationship: GraphRelationship,
    filter?: RelationshipFilterDto,
    sourceKey?: string,
    targetKey?: string,
  ): boolean {
    if (!filter) return true;

    if (filter.types && filter.types.length > 0) {
      if (!filter.types.includes(relationship.type as RelationshipType)) {
        return false;
      }
    }

    if (
      filter.minConfidence !== undefined &&
      relationship.confidence < filter.minConfidence
    ) {
      return false;
    }

    if (
      filter.maxConfidence !== undefined &&
      relationship.confidence > filter.maxConfidence
    ) {
      return false;
    }

    if (filter.sourceNodeId && sourceKey) {
      const resolvedSourceKey = this.resolveNodeKey(filter.sourceNodeId);
      if (resolvedSourceKey !== sourceKey) {
        return false;
      }
    }

    if (filter.targetNodeId && targetKey) {
      const resolvedTargetKey = this.resolveNodeKey(filter.targetNodeId);
      if (resolvedTargetKey !== targetKey) {
        return false;
      }
    }

    return true;
  }

  /**
   * Format edge attributes to GraphRelationship
   */
  private formatRelationship(
    edgeKey: string,
    attributes: EdgeAttributes,
    sourceKey: string,
    targetKey: string,
  ): GraphRelationship {
    const { relationshipType, id, confidence, createdAt, updatedAt, ...rest } =
      attributes;

    return {
      id,
      key: edgeKey,
      type: relationshipType as RelationshipType,
      sourceId: sourceKey,
      targetId: targetKey,
      confidence,
      properties: rest as Record<string, unknown>,
      createdAt,
      updatedAt,
    };
  }

  /**
   * Format node attributes to GraphNode
   */
  private formatNode(
    nodeKey: string,
    attributes: Record<string, unknown>,
  ): GraphNode {
    const {
      nodeType,
      id,
      name,
      description,
      confidence,
      createdAt,
      updatedAt,
      ...rest
    } = attributes as {
      nodeType: string;
      id: string;
      name: string;
      description?: string;
      confidence: number;
      createdAt: string;
      updatedAt: string;
      [key: string]: unknown;
    };

    return {
      id: id as string,
      key: nodeKey,
      type: nodeType as NodeType,
      label: name as string,
      description: description as string | undefined,
      confidence: confidence as number,
      properties: rest,
      createdAt: createdAt as string,
      updatedAt: updatedAt as string,
    };
  }
}
