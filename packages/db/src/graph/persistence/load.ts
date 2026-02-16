/**
 * Graph Persistence - Load Operations
 * Read and deserialize graph from JSON
 */

import { readFile, access } from "node:fs/promises";
import { join } from "node:path";
import GraphLib from "graphology";
import type { GraphMetadata } from "./save.js";

// Use default export with type assertion for ESM compatibility
const Graph = (GraphLib as any).default || GraphLib;

interface SerializedGraph {
  options: {
    type: string;
    multi: boolean;
    allowSelfLoops: boolean;
  };
  attributes: Record<string, unknown>;
  nodes: Array<{
    key: string;
    attributes: Record<string, unknown>;
  }>;
  edges: Array<{
    key: string;
    source: string;
    target: string;
    attributes: Record<string, unknown>;
  }>;
}

/**
 * Check if a file exists
 */
async function fileExists(filePath: string): Promise<boolean> {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

/**
 * Deserialize JSON data into a graph
 */
export function deserializeGraph(data: SerializedGraph): any {
  const graph = new Graph({
    multi: data.options.multi ?? true,
    allowSelfLoops: data.options.allowSelfLoops ?? true,
  });

  if (data.attributes) {
    graph.replaceAttributes(data.attributes);
  }

  for (const node of data.nodes) {
    graph.addNode(node.key, node.attributes);
  }

  for (const edge of data.edges) {
    graph.addEdgeWithKey(edge.key, edge.source, edge.target, edge.attributes);
  }

  return graph;
}

/**
 * Load graph from JSON file
 * Returns empty graph if file doesn't exist
 */
export async function loadGraph(graphPath: string): Promise<any> {
  const graphFile = join(graphPath, "graph.json");

  if (!(await fileExists(graphFile))) {
    return new Graph({ multi: true, allowSelfLoops: true });
  }

  try {
    const content = await readFile(graphFile, "utf-8");
    const data = JSON.parse(content) as SerializedGraph;
    return deserializeGraph(data);
  } catch (error) {
    console.error("Failed to load graph, returning empty graph:", error);
    return new Graph({ multi: true, allowSelfLoops: true });
  }
}

/**
 * Load graph metadata
 * Returns null if metadata file doesn't exist
 */
export async function loadGraphMetadata(
  graphPath: string,
): Promise<GraphMetadata | null> {
  const metadataFile = join(graphPath, "metadata.json");

  if (!(await fileExists(metadataFile))) {
    return null;
  }

  try {
    const content = await readFile(metadataFile, "utf-8");
    return JSON.parse(content) as GraphMetadata;
  } catch (error) {
    console.error("Failed to load graph metadata:", error);
    return null;
  }
}

/**
 * Validate graph structure after loading
 */
export function validateLoadedGraph(graph: any): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  graph.forEachNode((key, attrs) => {
    if (typeof (attrs as { nodeType?: unknown }).nodeType !== "string") {
      errors.push(`Node ${key} missing nodeType attribute`);
    }
    if (typeof (attrs as { id?: unknown }).id !== "string") {
      errors.push(`Node ${key} missing id attribute`);
    }
  });

  graph.forEachEdge((key, attrs, source, target) => {
    if (!graph.hasNode(source)) {
      errors.push(`Edge ${key} references non-existent source node: ${source}`);
    }
    if (!graph.hasNode(target)) {
      errors.push(`Edge ${key} references non-existent target node: ${target}`);
    }
    if (
      typeof (attrs as { relationshipType?: unknown }).relationshipType !==
      "string"
    ) {
      errors.push(`Edge ${key} missing relationshipType attribute`);
    }
  });

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Load and validate graph
 */
export async function loadAndValidateGraph(graphPath: string): Promise<{
  graph: any;
  metadata: GraphMetadata | null;
  validation: { valid: boolean; errors: string[] };
}> {
  const [graph, metadata] = await Promise.all([
    loadGraph(graphPath),
    loadGraphMetadata(graphPath),
  ]);

  const validation = validateLoadedGraph(graph);

  return { graph, metadata, validation };
}
