/**
 * Graph Persistence - Save Operations
 * Serialize and write graph to JSON
 */

import { writeFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
// Graph type import removed due to ESM compatibility issues

export interface GraphMetadata {
  version: string;
  savedAt: string;
  nodeCount: number;
  edgeCount: number;
  nodeTypes: Record<string, number>;
  edgeTypes: Record<string, number>;
}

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

let saveTimeout: ReturnType<typeof setTimeout> | null = null;
let pendingSave: Promise<void> | null = null;

/**
 * Serialize graph to JSON-compatible object
 */
export function serializeGraph(graph: any): SerializedGraph {
  const nodes: SerializedGraph["nodes"] = [];
  const edges: SerializedGraph["edges"] = [];

  graph.forEachNode((key, attributes) => {
    nodes.push({ key, attributes: attributes as Record<string, unknown> });
  });

  graph.forEachEdge((key, attributes, source, target) => {
    edges.push({
      key,
      source,
      target,
      attributes: attributes as Record<string, unknown>,
    });
  });

  return {
    options: {
      type: graph.type,
      multi: graph.multi,
      allowSelfLoops: graph.allowSelfLoops,
    },
    attributes: graph.getAttributes() as Record<string, unknown>,
    nodes,
    edges,
  };
}

/**
 * Generate graph metadata
 */
export function generateMetadata(graph: any): GraphMetadata {
  const nodeTypes: Record<string, number> = {};
  const edgeTypes: Record<string, number> = {};

  graph.forEachNode((_, attrs) => {
    const nodeType = (attrs as { nodeType?: string }).nodeType ?? "unknown";
    nodeTypes[nodeType] = (nodeTypes[nodeType] ?? 0) + 1;
  });

  graph.forEachEdge((_, attrs) => {
    const edgeType =
      (attrs as { relationshipType?: string }).relationshipType ?? "unknown";
    edgeTypes[edgeType] = (edgeTypes[edgeType] ?? 0) + 1;
  });

  return {
    version: "1.0.0",
    savedAt: new Date().toISOString(),
    nodeCount: graph.order,
    edgeCount: graph.size,
    nodeTypes,
    edgeTypes,
  };
}

/**
 * Save graph to JSON file
 */
export async function saveGraph(graph: any, graphPath: string): Promise<void> {
  const graphFile = join(graphPath, "graph.json");
  const metadataFile = join(graphPath, "metadata.json");

  await mkdir(graphPath, { recursive: true });
  await mkdir(dirname(graphFile), { recursive: true });

  const serialized = serializeGraph(graph);
  const metadata = generateMetadata(graph);

  await Promise.all([
    writeFile(graphFile, JSON.stringify(serialized, null, 2), "utf-8"),
    writeFile(metadataFile, JSON.stringify(metadata, null, 2), "utf-8"),
  ]);
}

/**
 * Schedule a debounced save operation
 */
export function scheduleSave(
  graph: any,
  graphPath: string,
  debounceMs: number,
): void {
  if (saveTimeout) {
    clearTimeout(saveTimeout);
  }

  saveTimeout = setTimeout(async () => {
    if (pendingSave) {
      await pendingSave;
    }

    pendingSave = saveGraph(graph, graphPath)
      .catch((error) => {
        console.error("Failed to save graph:", error);
      })
      .finally(() => {
        pendingSave = null;
      });
  }, debounceMs);
}

/**
 * Force immediate save, bypassing debounce
 */
export async function forceSave(graph: any, graphPath: string): Promise<void> {
  if (saveTimeout) {
    clearTimeout(saveTimeout);
    saveTimeout = null;
  }

  if (pendingSave) {
    await pendingSave;
  }

  await saveGraph(graph, graphPath);
}

/**
 * Cancel any pending save operations
 */
export function cancelPendingSave(): void {
  if (saveTimeout) {
    clearTimeout(saveTimeout);
    saveTimeout = null;
  }
}

/**
 * Wait for any pending save to complete
 */
export async function waitForPendingSave(): Promise<void> {
  if (pendingSave) {
    await pendingSave;
  }
}
