/**
 * Graph Utility Functions
 *
 * Core utilities for graph data transformation and calculations
 */

import type { Graph, GraphNode, Edge, NodeType, EdgeType } from "@vero/core";
import type {
  D3Node,
  D3Link,
  D3Graph,
  GraphFilters,
  GraphStats,
  GraphPath,
  EdgeLineStyle,
} from "../types";
import { NODE_COLORS, NODE_SHAPES } from "../types";

// Re-export constants for convenience
export { NODE_COLORS, NODE_SHAPES } from "../types";

/**
 * Calculate node radius based on importance/centrality
 */
export function calculateNodeRadius(
  node: GraphNode,
  edges: Edge[],
  minRadius = 20,
  maxRadius = 50,
): number {
  // Count connections for this node
  const connectionCount = edges.filter(
    (e) => e.sourceId === node.id || e.targetId === node.id,
  ).length;

  // Normalize to radius range
  const normalizedCount = Math.min(connectionCount, 20) / 20;
  return minRadius + normalizedCount * (maxRadius - minRadius);
}

/**
 * Calculate node opacity based on confidence
 */
export function calculateNodeOpacity(confidence: number): number {
  // Map confidence [0, 1] to opacity [0.3, 1]
  return 0.3 + confidence * 0.7;
}

/**
 * Determine edge line style based on verification status
 */
export function getEdgeLineStyle(edge: Edge): EdgeLineStyle {
  if (edge.isVerified) return "solid";
  if (edge.confidence >= 0.7) return "solid";
  if (edge.confidence >= 0.4) return "dashed";
  return "dotted";
}

/**
 * Calculate edge stroke width based on confidence
 */
export function calculateEdgeStrokeWidth(
  confidence: number,
  minWidth = 1,
  maxWidth = 4,
): number {
  return minWidth + confidence * (maxWidth - minWidth);
}

/**
 * Transform core Graph data to D3-compatible format
 */
export function transformGraphToD3(graph: Graph): D3Graph {
  const nodes: D3Node[] = graph.nodes.map((node) => ({
    id: node.id,
    type: node.type,
    label: node.label,
    confidence: node.confidence,
    isVerified: node.isVerified,
    data: node,
    radius: calculateNodeRadius(node, graph.edges),
    color: NODE_COLORS[node.type],
    shape: NODE_SHAPES[node.type],
    opacity: calculateNodeOpacity(node.confidence),
  }));

  const links: D3Link[] = graph.edges.map((edge) => ({
    id: edge.id,
    source: edge.sourceId,
    target: edge.targetId,
    type: edge.type,
    confidence: edge.confidence,
    isVerified: edge.isVerified,
    data: edge,
    strokeWidth: calculateEdgeStrokeWidth(edge.confidence),
    lineStyle: getEdgeLineStyle(edge),
    color: edge.isVerified ? "#475569" : "#94a3b8",
    label: formatEdgeLabel(edge.type),
    opacity: calculateNodeOpacity(edge.confidence),
  }));

  return {
    nodes,
    links,
    metadata: {
      nodeCount: nodes.length,
      edgeCount: links.length,
      lastUpdated: graph.metadata.lastUpdated,
    },
  };
}

/**
 * Format edge type to human-readable label
 */
export function formatEdgeLabel(type: EdgeType): string {
  return type
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/**
 * Format node type to human-readable label
 */
export function formatNodeType(type: NodeType): string {
  return type.charAt(0) + type.slice(1).toLowerCase();
}

/**
 * Filter graph based on filter configuration
 */
export function filterGraph(graph: D3Graph, filters: GraphFilters): D3Graph {
  // Filter nodes
  let filteredNodes = graph.nodes.filter((node) => {
    // Filter by node type
    if (!filters.nodeTypes.includes(node.type)) return false;

    // Filter by confidence
    if (node.confidence < filters.minConfidence) return false;

    // Filter unverified if needed
    if (!filters.showUnverified && !node.isVerified) return false;

    // Filter by search query
    if (filters.searchQuery) {
      const query = filters.searchQuery.toLowerCase();
      const labelMatch = node.label.toLowerCase().includes(query);
      const aliasMatch = node.data.aliases?.some((a) =>
        a.toLowerCase().includes(query),
      );
      if (!labelMatch && !aliasMatch) return false;
    }

    return true;
  });

  const nodeIds = new Set(filteredNodes.map((n) => n.id));

  // Filter links - only keep links where both source and target are visible
  const filteredLinks = graph.links.filter((link) => {
    const sourceId =
      typeof link.source === "string" ? link.source : link.source.id;
    const targetId =
      typeof link.target === "string" ? link.target : link.target.id;

    if (!nodeIds.has(sourceId) || !nodeIds.has(targetId)) return false;

    // Filter by edge type
    if (!filters.edgeTypes.includes(link.type)) return false;

    // Filter by confidence
    if (link.confidence < filters.minConfidence) return false;

    // Filter unverified if needed
    if (!filters.showUnverified && !link.isVerified) return false;

    return true;
  });

  return {
    nodes: filteredNodes,
    links: filteredLinks,
    metadata: {
      nodeCount: filteredNodes.length,
      edgeCount: filteredLinks.length,
      lastUpdated: graph.metadata.lastUpdated,
    },
  };
}

/**
 * Calculate graph statistics
 */
export function calculateGraphStats(graph: D3Graph): GraphStats {
  const nodesByType: Record<NodeType, number> = {
    PERSON: 0,
    ORGANIZATION: 0,
    LOCATION: 0,
    EVENT: 0,
    DOCUMENT: 0,
    CLAIM: 0,
  };

  let totalConfidence = 0;
  let verifiedCount = 0;

  graph.nodes.forEach((node) => {
    nodesByType[node.type]++;
    totalConfidence += node.confidence;
    if (node.isVerified) verifiedCount++;
  });

  // Calculate average degree
  const degreeMap = new Map<string, number>();
  graph.nodes.forEach((n) => degreeMap.set(n.id, 0));

  graph.links.forEach((link) => {
    const sourceId =
      typeof link.source === "string" ? link.source : link.source.id;
    const targetId =
      typeof link.target === "string" ? link.target : link.target.id;
    degreeMap.set(sourceId, (degreeMap.get(sourceId) || 0) + 1);
    degreeMap.set(targetId, (degreeMap.get(targetId) || 0) + 1);
  });

  const avgDegree =
    graph.nodes.length > 0
      ? Array.from(degreeMap.values()).reduce((a, b) => a + b, 0) /
        graph.nodes.length
      : 0;

  // Calculate connected components using DFS
  const connectedComponents = calculateConnectedComponents(graph);

  return {
    totalNodes: graph.nodes.length,
    totalEdges: graph.links.length,
    nodesByType,
    avgConfidence:
      graph.nodes.length > 0 ? totalConfidence / graph.nodes.length : 0,
    verifiedCount,
    unverifiedCount: graph.nodes.length - verifiedCount,
    connectedComponents,
    avgDegree,
  };
}

/**
 * Calculate number of connected components in graph
 */
function calculateConnectedComponents(graph: D3Graph): number {
  if (graph.nodes.length === 0) return 0;

  const visited = new Set<string>();
  let components = 0;

  // Build adjacency list
  const adjacency = new Map<string, Set<string>>();
  graph.nodes.forEach((n) => adjacency.set(n.id, new Set()));

  graph.links.forEach((link) => {
    const sourceId =
      typeof link.source === "string" ? link.source : link.source.id;
    const targetId =
      typeof link.target === "string" ? link.target : link.target.id;
    adjacency.get(sourceId)?.add(targetId);
    adjacency.get(targetId)?.add(sourceId);
  });

  // DFS to count components
  function dfs(nodeId: string) {
    visited.add(nodeId);
    adjacency.get(nodeId)?.forEach((neighbor) => {
      if (!visited.has(neighbor)) {
        dfs(neighbor);
      }
    });
  }

  graph.nodes.forEach((node) => {
    if (!visited.has(node.id)) {
      components++;
      dfs(node.id);
    }
  });

  return components;
}

/**
 * Find all paths between two nodes (BFS with path tracking)
 */
export function findPaths(
  graph: D3Graph,
  fromNodeId: string,
  toNodeId: string,
  maxDepth = 5,
): GraphPath[] {
  const paths: GraphPath[] = [];

  // Build adjacency list with edge info
  const adjacency = new Map<
    string,
    { nodeId: string; edgeId: string; weight: number }[]
  >();
  graph.nodes.forEach((n) => adjacency.set(n.id, []));

  graph.links.forEach((link) => {
    const sourceId =
      typeof link.source === "string" ? link.source : link.source.id;
    const targetId =
      typeof link.target === "string" ? link.target : link.target.id;
    const weight = 1 - link.confidence; // Lower weight for higher confidence

    adjacency
      .get(sourceId)
      ?.push({ nodeId: targetId, edgeId: link.id, weight });
    adjacency
      .get(targetId)
      ?.push({ nodeId: sourceId, edgeId: link.id, weight });
  });

  // BFS with path tracking
  interface PathState {
    currentNode: string;
    nodes: string[];
    edges: string[];
    totalWeight: number;
  }

  const queue: PathState[] = [
    {
      currentNode: fromNodeId,
      nodes: [fromNodeId],
      edges: [],
      totalWeight: 0,
    },
  ];

  while (queue.length > 0 && paths.length < 10) {
    const state = queue.shift()!;

    if (state.nodes.length > maxDepth + 1) continue;

    if (state.currentNode === toNodeId && state.nodes.length > 1) {
      paths.push({
        nodes: state.nodes,
        edges: state.edges,
        totalWeight: state.totalWeight,
        hops: state.nodes.length - 1,
      });
      continue;
    }

    adjacency.get(state.currentNode)?.forEach(({ nodeId, edgeId, weight }) => {
      if (!state.nodes.includes(nodeId)) {
        queue.push({
          currentNode: nodeId,
          nodes: [...state.nodes, nodeId],
          edges: [...state.edges, edgeId],
          totalWeight: state.totalWeight + weight,
        });
      }
    });
  }

  // Sort by total weight (shortest/most confident first)
  return paths.sort((a, b) => a.totalWeight - b.totalWeight);
}

/**
 * Get neighboring nodes for a given node
 */
export function getNeighborIds(graph: D3Graph, nodeId: string): Set<string> {
  const neighbors = new Set<string>();

  graph.links.forEach((link) => {
    const sourceId =
      typeof link.source === "string" ? link.source : link.source.id;
    const targetId =
      typeof link.target === "string" ? link.target : link.target.id;

    if (sourceId === nodeId) neighbors.add(targetId);
    if (targetId === nodeId) neighbors.add(sourceId);
  });

  return neighbors;
}

/**
 * Truncate label for display
 */
export function truncateLabel(label: string, maxLength = 20): string {
  if (label.length <= maxLength) return label;
  return label.substring(0, maxLength - 3) + "...";
}

/**
 * Calculate bounds of all nodes
 */
export function calculateGraphBounds(nodes: D3Node[]): {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  width: number;
  height: number;
  centerX: number;
  centerY: number;
} {
  if (nodes.length === 0) {
    return {
      minX: 0,
      maxX: 0,
      minY: 0,
      maxY: 0,
      width: 0,
      height: 0,
      centerX: 0,
      centerY: 0,
    };
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  nodes.forEach((node) => {
    const x = node.x ?? 0;
    const y = node.y ?? 0;
    const r = node.radius;

    minX = Math.min(minX, x - r);
    maxX = Math.max(maxX, x + r);
    minY = Math.min(minY, y - r);
    maxY = Math.max(maxY, y + r);
  });

  return {
    minX,
    maxX,
    minY,
    maxY,
    width: maxX - minX,
    height: maxY - minY,
    centerX: (minX + maxX) / 2,
    centerY: (minY + maxY) / 2,
  };
}

/**
 * Generate a unique color for an edge type
 */
export function getEdgeTypeColor(type: EdgeType): string {
  const colors: Partial<Record<EdgeType, string>> = {
    KNOWS: "#60a5fa",
    WORKS_FOR: "#a78bfa",
    MEMBER_OF: "#818cf8",
    LOCATED_AT: "#34d399",
    PARTICIPATED_IN: "#fb923c",
    SUPPORTS: "#4ade80",
    CONTRADICTS: "#f87171",
    RELATED_TO: "#94a3b8",
    COMMUNICATED_WITH: "#38bdf8",
    FUNDED_BY: "#fbbf24",
  };
  return colors[type] || "#94a3b8";
}
