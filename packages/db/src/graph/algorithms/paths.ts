/**
 * Path Finding Algorithms
 * Find paths between nodes in the investigation graph
 */

import { bidirectional } from "graphology-shortest-path";
import { allSimplePaths } from "graphology-simple-path";
import { getGraph } from "../connection.js";
import { parseNodeKey, type NodeType } from "../models/index.js";

export interface PathResult {
  path: string[];
  nodes: Array<{
    key: string;
    nodeType: NodeType;
    id: string;
    name: string;
  }>;
  edges: Array<{
    key: string;
    source: string;
    target: string;
    relationshipType: string;
  }>;
  length: number;
}

export interface PathSearchOptions {
  maxDepth?: number;
  allowedNodeTypes?: NodeType[];
  allowedRelationshipTypes?: string[];
  excludeNodes?: string[];
}

/**
 * Find shortest path between two nodes
 */
export function shortestPath(
  sourceKey: string,
  targetKey: string,
): PathResult | null {
  const graph = getGraph();

  if (!graph.hasNode(sourceKey) || !graph.hasNode(targetKey)) {
    return null;
  }

  const path = bidirectional(graph, sourceKey, targetKey);

  if (!path) {
    return null;
  }

  return buildPathResult(path);
}

/**
 * Find all paths between two nodes up to a maximum depth
 */
export function allPaths(
  sourceKey: string,
  targetKey: string,
  options: PathSearchOptions = {},
): PathResult[] {
  const graph = getGraph();
  const maxDepth = options.maxDepth ?? 5;

  if (!graph.hasNode(sourceKey) || !graph.hasNode(targetKey)) {
    return [];
  }

  const paths = (allSimplePaths as any)(graph, sourceKey, targetKey, {
    maxDepth,
  });
  let results = paths.map(buildPathResult);

  if (options.allowedNodeTypes) {
    results = results.filter((result) =>
      result.nodes.every((node) =>
        options.allowedNodeTypes!.includes(node.nodeType),
      ),
    );
  }

  if (options.allowedRelationshipTypes) {
    results = results.filter((result) =>
      result.edges.every((edge) =>
        options.allowedRelationshipTypes!.includes(edge.relationshipType),
      ),
    );
  }

  if (options.excludeNodes) {
    results = results.filter((result) =>
      result.nodes.every((node) => !options.excludeNodes!.includes(node.key)),
    );
  }

  return results.sort((a, b) => a.length - b.length);
}

/**
 * Find all nodes reachable from a source within a given depth
 */
export function reachableNodes(
  sourceKey: string,
  maxDepth: number = 3,
): Map<string, number> {
  const graph = getGraph();
  const visited = new Map<string, number>();
  const queue: Array<{ key: string; depth: number }> = [
    { key: sourceKey, depth: 0 },
  ];

  if (!graph.hasNode(sourceKey)) {
    return visited;
  }

  while (queue.length > 0) {
    const current = queue.shift()!;

    if (visited.has(current.key)) {
      continue;
    }

    visited.set(current.key, current.depth);

    if (current.depth < maxDepth) {
      graph.forEachNeighbor(current.key, (neighborKey) => {
        if (!visited.has(neighborKey)) {
          queue.push({ key: neighborKey, depth: current.depth + 1 });
        }
      });
    }
  }

  return visited;
}

/**
 * Find the neighborhood subgraph around a node
 */
export function getNeighborhood(
  sourceKey: string,
  depth: number = 1,
): {
  nodes: string[];
  edges: Array<{ source: string; target: string; key: string }>;
} {
  const reachable = reachableNodes(sourceKey, depth);
  const graph = getGraph();
  const nodeKeys = Array.from(reachable.keys());
  const edges: Array<{ source: string; target: string; key: string }> = [];

  graph.forEachEdge((edgeKey, _, source, target) => {
    if (reachable.has(source) && reachable.has(target)) {
      edges.push({ source, target, key: edgeKey });
    }
  });

  return { nodes: nodeKeys, edges };
}

/**
 * Find paths that pass through specific nodes
 */
export function pathsThrough(
  sourceKey: string,
  targetKey: string,
  throughKeys: string[],
  maxDepth: number = 10,
): PathResult[] {
  const graph = getGraph();

  if (!graph.hasNode(sourceKey) || !graph.hasNode(targetKey)) {
    return [];
  }

  for (const key of throughKeys) {
    if (!graph.hasNode(key)) {
      return [];
    }
  }

  const allPathResults = allPaths(sourceKey, targetKey, { maxDepth });

  return allPathResults.filter((result) =>
    throughKeys.every((key) => result.path.includes(key)),
  );
}

/**
 * Calculate path weight based on edge confidence
 */
export function weightedShortestPath(
  sourceKey: string,
  targetKey: string,
): PathResult | null {
  const graph = getGraph();

  if (!graph.hasNode(sourceKey) || !graph.hasNode(targetKey)) {
    return null;
  }

  const weightedPath = (bidirectional as any)(
    graph,
    sourceKey,
    targetKey,
    (_, attrs) => {
      const confidence = (attrs as { confidence?: number }).confidence ?? 50;
      return 100 - confidence;
    },
  );

  if (!weightedPath) {
    return null;
  }

  return buildPathResult(weightedPath);
}

/**
 * Build a PathResult from a path array
 */
function buildPathResult(path: string[]): PathResult {
  const graph = getGraph();
  const nodes: PathResult["nodes"] = [];
  const edges: PathResult["edges"] = [];

  for (const nodeKey of path) {
    const attrs = graph.getNodeAttributes(nodeKey);
    const { nodeType, id } = parseNodeKey(nodeKey);
    nodes.push({
      key: nodeKey,
      nodeType,
      id,
      name: (attrs as { name?: string }).name ?? id,
    });
  }

  for (let i = 0; i < path.length - 1; i++) {
    const source = path[i];
    const target = path[i + 1];

    graph.forEachEdge(source, (edgeKey, attrs, s, t) => {
      if ((s === source && t === target) || (s === target && t === source)) {
        edges.push({
          key: edgeKey,
          source: s,
          target: t,
          relationshipType:
            (attrs as { relationshipType?: string }).relationshipType ??
            "unknown",
        });
      }
    });
  }

  return {
    path,
    nodes,
    edges,
    length: path.length - 1,
  };
}

/**
 * Find all paths of a specific length between two node types
 */
export function pathsBetweenTypes(
  sourceType: NodeType,
  targetType: NodeType,
  exactLength: number,
): PathResult[] {
  const graph = getGraph();
  const results: PathResult[] = [];

  const sourceNodes: string[] = [];
  const targetNodes: string[] = [];

  graph.forEachNode((key, attrs) => {
    const nodeType = (attrs as { nodeType?: string }).nodeType;
    if (nodeType === sourceType) {
      sourceNodes.push(key);
    }
    if (nodeType === targetType) {
      targetNodes.push(key);
    }
  });

  for (const source of sourceNodes) {
    for (const target of targetNodes) {
      if (source === target) continue;

      const paths = allPaths(source, target, { maxDepth: exactLength });
      const exactPaths = paths.filter((p) => p.length === exactLength);
      results.push(...exactPaths);
    }
  }

  return results;
}
