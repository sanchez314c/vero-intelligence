/**
 * Edge Operations
 * CRUD operations for graph edges/relationships
 */

import { getGraph } from "./connection.js";
import {
  RELATIONSHIP_TYPES,
  type RelationshipType,
  type EdgeAttributes,
  createBaseEdgeAttributes,
  validateEdgeAttributes,
} from "./relationships/types.js";

export interface CreateEdgeInput {
  sourceKey: string;
  targetKey: string;
  relationshipType: RelationshipType;
  confidence?: number;
  source?: string;
  notes?: string;
  attributes?: Record<string, unknown>;
}

export interface EdgeResult {
  key: string;
  sourceKey: string;
  targetKey: string;
  attributes: EdgeAttributes;
}

/**
 * Create a new edge between two nodes
 */
export function createEdge(input: CreateEdgeInput): EdgeResult {
  const graph = getGraph();

  if (!graph.hasNode(input.sourceKey)) {
    throw new Error(`Source node not found: ${input.sourceKey}`);
  }

  if (!graph.hasNode(input.targetKey)) {
    throw new Error(`Target node not found: ${input.targetKey}`);
  }

  const baseAttrs = createBaseEdgeAttributes({
    confidence: input.confidence,
    source: input.source,
    notes: input.notes,
  });

  const fullAttrs = {
    ...baseAttrs,
    relationshipType: input.relationshipType,
    ...input.attributes,
  };

  const validated = validateEdgeAttributes(input.relationshipType, fullAttrs);

  const edgeKey = graph.addEdge(input.sourceKey, input.targetKey, validated);

  return {
    key: edgeKey,
    sourceKey: input.sourceKey,
    targetKey: input.targetKey,
    attributes: validated,
  };
}

/**
 * Get an edge by its key
 */
export function getEdge(edgeKey: string): EdgeResult | null {
  const graph = getGraph();

  if (!graph.hasEdge(edgeKey)) {
    return null;
  }

  const attrs = graph.getEdgeAttributes(edgeKey) as EdgeAttributes;
  const [sourceKey, targetKey] = graph.extremities(edgeKey);

  return {
    key: edgeKey,
    sourceKey,
    targetKey,
    attributes: attrs,
  };
}

/**
 * Update an edge's attributes
 */
export function updateEdge(
  edgeKey: string,
  updates: Partial<EdgeAttributes>,
): EdgeResult {
  const graph = getGraph();

  if (!graph.hasEdge(edgeKey)) {
    throw new Error(`Edge not found: ${edgeKey}`);
  }

  const current = graph.getEdgeAttributes(edgeKey) as EdgeAttributes;
  const now = new Date().toISOString();

  const updated = {
    ...current,
    ...updates,
    id: current.id,
    createdAt: current.createdAt,
    updatedAt: now,
  };

  const validated = validateEdgeAttributes(current.relationshipType, updated);

  graph.setEdgeAttributes(edgeKey, validated);

  const [sourceKey, targetKey] = graph.extremities(edgeKey);

  return {
    key: edgeKey,
    sourceKey,
    targetKey,
    attributes: validated,
  };
}

/**
 * Delete an edge
 */
export function deleteEdge(edgeKey: string): boolean {
  const graph = getGraph();

  if (!graph.hasEdge(edgeKey)) {
    return false;
  }

  graph.dropEdge(edgeKey);
  return true;
}

/**
 * Get all edges between two nodes
 */
export function getEdgesBetween(
  sourceKey: string,
  targetKey: string,
): EdgeResult[] {
  const graph = getGraph();
  const results: EdgeResult[] = [];

  if (!graph.hasNode(sourceKey) || !graph.hasNode(targetKey)) {
    return results;
  }

  graph.forEachEdge(sourceKey, (edgeKey, attrs, source, target) => {
    if (
      (source === sourceKey && target === targetKey) ||
      (source === targetKey && target === sourceKey)
    ) {
      results.push({
        key: edgeKey,
        sourceKey: source,
        targetKey: target,
        attributes: attrs as EdgeAttributes,
      });
    }
  });

  return results;
}

/**
 * Get all edges of a specific type
 */
export function getEdgesByType(
  relationshipType: RelationshipType,
): EdgeResult[] {
  const graph = getGraph();
  const results: EdgeResult[] = [];

  graph.forEachEdge((edgeKey, attrs, source, target) => {
    if ((attrs as EdgeAttributes).relationshipType === relationshipType) {
      results.push({
        key: edgeKey,
        sourceKey: source,
        targetKey: target,
        attributes: attrs as EdgeAttributes,
      });
    }
  });

  return results;
}

/**
 * Get all edges connected to a node
 */
export function getNodeEdges(nodeKey: string): EdgeResult[] {
  const graph = getGraph();
  const results: EdgeResult[] = [];

  if (!graph.hasNode(nodeKey)) {
    return results;
  }

  graph.forEachEdge(nodeKey, (edgeKey, attrs, source, target) => {
    results.push({
      key: edgeKey,
      sourceKey: source,
      targetKey: target,
      attributes: attrs as EdgeAttributes,
    });
  });

  return results;
}

/**
 * Get outgoing edges from a node
 */
export function getOutgoingEdges(nodeKey: string): EdgeResult[] {
  const graph = getGraph();
  const results: EdgeResult[] = [];

  if (!graph.hasNode(nodeKey)) {
    return results;
  }

  graph.forEachOutEdge(nodeKey, (edgeKey, attrs, source, target) => {
    results.push({
      key: edgeKey,
      sourceKey: source,
      targetKey: target,
      attributes: attrs as EdgeAttributes,
    });
  });

  return results;
}

/**
 * Get incoming edges to a node
 */
export function getIncomingEdges(nodeKey: string): EdgeResult[] {
  const graph = getGraph();
  const results: EdgeResult[] = [];

  if (!graph.hasNode(nodeKey)) {
    return results;
  }

  graph.forEachInEdge(nodeKey, (edgeKey, attrs, source, target) => {
    results.push({
      key: edgeKey,
      sourceKey: source,
      targetKey: target,
      attributes: attrs as EdgeAttributes,
    });
  });

  return results;
}

/**
 * Find edges by confidence threshold
 */
export function getEdgesByConfidence(
  minConfidence: number,
  maxConfidence: number = 100,
): EdgeResult[] {
  const graph = getGraph();
  const results: EdgeResult[] = [];

  graph.forEachEdge((edgeKey, attrs, source, target) => {
    const confidence = (attrs as EdgeAttributes).confidence ?? 0;
    if (confidence >= minConfidence && confidence <= maxConfidence) {
      results.push({
        key: edgeKey,
        sourceKey: source,
        targetKey: target,
        attributes: attrs as EdgeAttributes,
      });
    }
  });

  return results.sort(
    (a, b) => b.attributes.confidence - a.attributes.confidence,
  );
}

/**
 * Get all relationship types currently in use
 */
export function getActiveRelationshipTypes(): RelationshipType[] {
  const graph = getGraph();
  const types = new Set<RelationshipType>();

  graph.forEachEdge((_, attrs) => {
    const type = (attrs as EdgeAttributes).relationshipType;
    if (type && Object.values(RELATIONSHIP_TYPES).includes(type)) {
      types.add(type);
    }
  });

  return Array.from(types);
}

/**
 * Count edges by relationship type
 */
export function countEdgesByType(): Record<RelationshipType, number> {
  const graph = getGraph();
  const counts: Partial<Record<RelationshipType, number>> = {};

  graph.forEachEdge((_, attrs) => {
    const type = (attrs as EdgeAttributes).relationshipType;
    if (type) {
      counts[type] = (counts[type] ?? 0) + 1;
    }
  });

  return counts as Record<RelationshipType, number>;
}
