/**
 * Graphology Graph Connection
 * Singleton graph instance with auto-persistence
 */

import GraphLib from "graphology";
import { loadGraph } from "./persistence/load.js";
import { saveGraph, scheduleSave } from "./persistence/save.js";

// Use default export with type assertion for ESM compatibility
const Graph = (GraphLib as any).default || GraphLib;

export interface GraphConfig {
  graphPath: string;
  autoSave: boolean;
  autoSaveDebounceMs: number;
}

const DEFAULT_CONFIG: GraphConfig = {
  graphPath: process.env["GRAPH_PATH"] ?? "./data/graph",
  autoSave: true,
  autoSaveDebounceMs: 1000,
};

let graphInstance: any = null;
let currentConfig: GraphConfig = DEFAULT_CONFIG;
let initialized = false;

/**
 * Initialize the graph with configuration
 */
export async function initializeGraph(
  config: Partial<GraphConfig> = {},
): Promise<any> {
  currentConfig = { ...DEFAULT_CONFIG, ...config };

  graphInstance = await loadGraph(currentConfig.graphPath);
  initialized = true;

  if (currentConfig.autoSave) {
    setupAutoSave();
  }

  return graphInstance;
}

/**
 * Get the graph instance, initializing if needed
 */
export function getGraph(): any {
  if (!graphInstance) {
    graphInstance = new Graph({ multi: true, allowSelfLoops: true });
  }
  return graphInstance;
}

/**
 * Get the graph instance, ensuring it's initialized
 */
export async function getGraphAsync(): Promise<any> {
  if (!initialized) {
    return initializeGraph();
  }
  return getGraph();
}

/**
 * Reset the graph to an empty state
 */
export function resetGraph(): any {
  graphInstance = new Graph({ multi: true, allowSelfLoops: true });
  initialized = true;
  return graphInstance;
}

/**
 * Check if graph is initialized
 */
export function isGraphInitialized(): boolean {
  return initialized;
}

/**
 * Get current graph configuration
 */
export function getGraphConfig(): GraphConfig {
  return { ...currentConfig };
}

/**
 * Manually trigger a save
 */
export async function persistGraph(): Promise<void> {
  if (graphInstance) {
    await saveGraph(graphInstance, currentConfig.graphPath);
  }
}

/**
 * Setup auto-save on modifications
 */
function setupAutoSave(): void {
  if (!graphInstance) return;

  const triggerSave = () => {
    if (graphInstance) {
      scheduleSave(
        graphInstance,
        currentConfig.graphPath,
        currentConfig.autoSaveDebounceMs,
      );
    }
  };

  graphInstance.on("nodeAdded", triggerSave);
  graphInstance.on("nodeDropped", triggerSave);
  graphInstance.on("edgeAdded", triggerSave);
  graphInstance.on("edgeDropped", triggerSave);
  graphInstance.on("nodeAttributesUpdated", triggerSave);
  graphInstance.on("edgeAttributesUpdated", triggerSave);
  graphInstance.on("cleared", triggerSave);
}

/**
 * Close the graph and perform cleanup
 */
export async function closeGraph(): Promise<void> {
  if (graphInstance && currentConfig.autoSave) {
    await persistGraph();
  }
  graphInstance = null;
  initialized = false;
}

/**
 * Graph statistics
 */
export interface GraphStats {
  nodeCount: number;
  edgeCount: number;
  nodeTypes: Record<string, number>;
  edgeTypes: Record<string, number>;
}

/**
 * Get graph statistics
 */
export function getGraphStats(): GraphStats {
  const graph = getGraph();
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
    nodeCount: graph.order,
    edgeCount: graph.size,
    nodeTypes,
    edgeTypes,
  };
}
