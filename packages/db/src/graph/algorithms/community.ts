/**
 * Community Detection Algorithms
 * Identify clusters and communities in the investigation graph
 */

import louvainLib from "graphology-communities-louvain";
import { getGraph } from "../connection.js";

// Handle ESM default exports
const louvain = (louvainLib as any).default || louvainLib;
import { parseNodeKey, type NodeType } from "../models/index.js";

export interface CommunityNode {
  nodeKey: string;
  nodeType: NodeType;
  id: string;
  name: string;
}

export interface Community {
  id: number;
  nodes: CommunityNode[];
  size: number;
  nodeTypes: Record<string, number>;
  density: number;
}

export interface CommunityDetectionResult {
  communities: Community[];
  modularity: number;
  nodeCount: number;
  communityCount: number;
  nodeToCommunity: Map<string, number>;
}

export interface CommunityOptions {
  resolution?: number;
  randomWalk?: boolean;
  weighted?: boolean;
}

/**
 * Detect communities using the Louvain algorithm
 */
export function detectCommunities(
  options: CommunityOptions = {},
): CommunityDetectionResult {
  const graph = getGraph();

  if (graph.order === 0) {
    return emptyResult();
  }

  const communities = louvain(graph, {
    resolution: options.resolution ?? 1,
    randomWalk: options.randomWalk ?? true,
  });

  return buildCommunityResult(communities);
}

/**
 * Detect communities with weighted edges
 */
export function detectWeightedCommunities(
  weightAttribute: string = "confidence",
): CommunityDetectionResult {
  const graph = getGraph();

  if (graph.order === 0) {
    return emptyResult();
  }

  const communities = louvain(graph, {
    resolution: 1,
    getEdgeWeight: (_, attrs) => {
      return (attrs as Record<string, number>)[weightAttribute] ?? 1;
    },
  });

  return buildCommunityResult(communities);
}

/**
 * Get the community for a specific node
 */
export function getNodeCommunity(nodeKey: string): number | null {
  const graph = getGraph();

  if (!graph.hasNode(nodeKey)) {
    return null;
  }

  const result = detectCommunities();
  return result.nodeToCommunity.get(nodeKey) ?? null;
}

/**
 * Get all nodes in the same community as a given node
 */
export function getCommunityMembers(nodeKey: string): CommunityNode[] {
  const result = detectCommunities();
  const communityId = result.nodeToCommunity.get(nodeKey);

  if (communityId === undefined) {
    return [];
  }

  const community = result.communities.find((c) => c.id === communityId);
  return community?.nodes ?? [];
}

/**
 * Find the most connected community
 */
export function getLargestCommunity(): Community | null {
  const result = detectCommunities();

  if (result.communities.length === 0) {
    return null;
  }

  return result.communities.reduce((largest, current) =>
    current.size > largest.size ? current : largest,
  );
}

/**
 * Find isolated nodes (communities of size 1)
 */
export function getIsolatedNodes(): CommunityNode[] {
  const result = detectCommunities();
  const isolated: CommunityNode[] = [];

  for (const community of result.communities) {
    if (community.size === 1) {
      isolated.push(...community.nodes);
    }
  }

  return isolated;
}

/**
 * Calculate inter-community connections
 */
export function interCommunityEdges(): Array<{
  sourceCommunity: number;
  targetCommunity: number;
  edgeCount: number;
  edgeKeys: string[];
}> {
  const graph = getGraph();
  const result = detectCommunities();
  const connections = new Map<string, { count: number; keys: string[] }>();

  graph.forEachEdge((edgeKey, _, source, target) => {
    const sourceCommunity = result.nodeToCommunity.get(source);
    const targetCommunity = result.nodeToCommunity.get(target);

    if (
      sourceCommunity !== undefined &&
      targetCommunity !== undefined &&
      sourceCommunity !== targetCommunity
    ) {
      const key =
        sourceCommunity < targetCommunity
          ? `${sourceCommunity}-${targetCommunity}`
          : `${targetCommunity}-${sourceCommunity}`;

      const existing = connections.get(key) ?? { count: 0, keys: [] };
      existing.count++;
      existing.keys.push(edgeKey);
      connections.set(key, existing);
    }
  });

  return Array.from(connections.entries()).map(([key, value]) => {
    const [source, target] = key.split("-").map(Number);
    return {
      sourceCommunity: source,
      targetCommunity: target,
      edgeCount: value.count,
      edgeKeys: value.keys,
    };
  });
}

/**
 * Find bridge nodes that connect communities
 */
export function findBridgeNodes(): Array<{
  node: CommunityNode;
  connectedCommunities: number[];
}> {
  const graph = getGraph();
  const result = detectCommunities();
  const bridges: Array<{
    node: CommunityNode;
    connectedCommunities: number[];
  }> = [];

  graph.forEachNode((nodeKey) => {
    const nodeCommunity = result.nodeToCommunity.get(nodeKey);
    if (nodeCommunity === undefined) return;

    const connectedCommunities = new Set<number>();
    connectedCommunities.add(nodeCommunity);

    graph.forEachNeighbor(nodeKey, (neighborKey) => {
      const neighborCommunity = result.nodeToCommunity.get(neighborKey);
      if (neighborCommunity !== undefined) {
        connectedCommunities.add(neighborCommunity);
      }
    });

    if (connectedCommunities.size > 1) {
      const attrs = graph.getNodeAttributes(nodeKey);
      const { nodeType, id } = parseNodeKey(nodeKey);

      bridges.push({
        node: {
          nodeKey,
          nodeType,
          id,
          name: (attrs as { name?: string }).name ?? id,
        },
        connectedCommunities: Array.from(connectedCommunities).sort(
          (a, b) => a - b,
        ),
      });
    }
  });

  return bridges.sort(
    (a, b) => b.connectedCommunities.length - a.connectedCommunities.length,
  );
}

/**
 * Get communities filtered by node type
 */
export function getCommunitiesByNodeType(nodeType: NodeType): Community[] {
  const result = detectCommunities();

  return result.communities.filter(
    (community) => (community.nodeTypes[nodeType] ?? 0) > 0,
  );
}

/**
 * Calculate community quality metrics
 */
export function communityQuality(): {
  modularity: number;
  coverage: number;
  avgCommunitySize: number;
  singletonRatio: number;
} {
  const graph = getGraph();
  const result = detectCommunities();

  if (result.communityCount === 0) {
    return {
      modularity: 0,
      coverage: 0,
      avgCommunitySize: 0,
      singletonRatio: 0,
    };
  }

  const singletons = result.communities.filter((c) => c.size === 1).length;

  let intraEdges = 0;
  let totalEdges = 0;

  graph.forEachEdge((_, __, source, target) => {
    totalEdges++;
    const sourceCommunity = result.nodeToCommunity.get(source);
    const targetCommunity = result.nodeToCommunity.get(target);
    if (sourceCommunity === targetCommunity) {
      intraEdges++;
    }
  });

  return {
    modularity: result.modularity,
    coverage: totalEdges > 0 ? intraEdges / totalEdges : 0,
    avgCommunitySize: result.nodeCount / result.communityCount,
    singletonRatio: singletons / result.communityCount,
  };
}

/**
 * Build community result from raw assignments
 */
function buildCommunityResult(
  assignments: Record<string, number>,
): CommunityDetectionResult {
  const graph = getGraph();
  const nodeToCommunity = new Map<string, number>();
  const communityNodes = new Map<number, CommunityNode[]>();

  for (const [nodeKey, communityId] of Object.entries(assignments)) {
    nodeToCommunity.set(nodeKey, communityId);

    const attrs = graph.getNodeAttributes(nodeKey);
    const { nodeType, id } = parseNodeKey(nodeKey);

    const node: CommunityNode = {
      nodeKey,
      nodeType,
      id,
      name: (attrs as { name?: string }).name ?? id,
    };

    const existing = communityNodes.get(communityId) ?? [];
    existing.push(node);
    communityNodes.set(communityId, existing);
  }

  const communities: Community[] = [];

  for (const [communityId, nodes] of communityNodes) {
    const nodeTypes: Record<string, number> = {};
    for (const node of nodes) {
      nodeTypes[node.nodeType] = (nodeTypes[node.nodeType] ?? 0) + 1;
    }

    const density = calculateCommunityDensity(nodes.map((n) => n.nodeKey));

    communities.push({
      id: communityId,
      nodes,
      size: nodes.length,
      nodeTypes,
      density,
    });
  }

  communities.sort((a, b) => b.size - a.size);

  // Access modularity from the library - handle both ESM and CJS exports
  const modularityFn =
    (louvainLib as any).modularity || (louvain as any).modularity;
  const modularity = modularityFn ? modularityFn(graph, assignments) : 0;

  return {
    communities,
    modularity,
    nodeCount: Object.keys(assignments).length,
    communityCount: communities.length,
    nodeToCommunity,
  };
}

/**
 * Calculate density of a community subgraph
 */
function calculateCommunityDensity(nodeKeys: string[]): number {
  if (nodeKeys.length <= 1) {
    return 0;
  }

  const graph = getGraph();
  const nodeSet = new Set(nodeKeys);
  let edgeCount = 0;

  graph.forEachEdge((_, __, source, target) => {
    if (nodeSet.has(source) && nodeSet.has(target)) {
      edgeCount++;
    }
  });

  const n = nodeKeys.length;
  const maxEdges = (n * (n - 1)) / 2;

  return maxEdges > 0 ? edgeCount / maxEdges : 0;
}

/**
 * Return empty result for empty graphs
 */
function emptyResult(): CommunityDetectionResult {
  return {
    communities: [],
    modularity: 0,
    nodeCount: 0,
    communityCount: 0,
    nodeToCommunity: new Map(),
  };
}
