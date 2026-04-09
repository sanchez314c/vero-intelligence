/**
 * Graph Service
 * Core graph operations and management
 */

import {
  Injectable,
  Logger,
  OnModuleInit,
  OnModuleDestroy,
} from "@nestjs/common";
import {
  getGraph,
  initializeGraph,
  closeGraph,
  getGraphStats as getDbGraphStats,
  isGraphInitialized,
  persistGraph,
  type GraphStats as DbGraphStats,
} from "@vero/db/graph";
import { GraphStats } from "../dto/analysis-result.dto";

@Injectable()
export class GraphService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(GraphService.name);

  async onModuleInit(): Promise<void> {
    this.logger.log("Initializing graph connection...");
    await this.initialize();
    this.logger.log("Graph connection initialized");
  }

  async onModuleDestroy(): Promise<void> {
    this.logger.log("Closing graph connection...");
    await this.close();
    this.logger.log("Graph connection closed");
  }

  /**
   * Initialize the graph with optional configuration
   */
  async initialize(config?: {
    graphPath?: string;
    autoSave?: boolean;
    autoSaveDebounceMs?: number;
  }): Promise<any> {
    return initializeGraph(config);
  }

  /**
   * Get the graph instance
   */
  getGraph(): any {
    return getGraph();
  }

  /**
   * Check if graph is initialized
   */
  isInitialized(): boolean {
    return isGraphInitialized();
  }

  /**
   * Persist graph to storage
   */
  async persist(): Promise<void> {
    await persistGraph();
  }

  /**
   * Close graph connection
   */
  async close(): Promise<void> {
    await closeGraph();
  }

  /**
   * Get comprehensive graph statistics
   */
  getStatistics(): GraphStats {
    const graph = this.getGraph();
    const dbStats: DbGraphStats = getDbGraphStats();

    const totalDegree = this.calculateTotalDegree();
    const averageDegree =
      dbStats.nodeCount > 0 ? totalDegree / dbStats.nodeCount : 0;
    const maxPossibleEdges = (dbStats.nodeCount * (dbStats.nodeCount - 1)) / 2;
    const density =
      maxPossibleEdges > 0 ? dbStats.edgeCount / maxPossibleEdges : 0;

    return {
      nodeCount: dbStats.nodeCount,
      edgeCount: dbStats.edgeCount,
      nodeTypeDistribution: dbStats.nodeTypes,
      edgeTypeDistribution: dbStats.edgeTypes,
      averageDegree,
      density,
    };
  }

  /**
   * Calculate total degree of all nodes
   */
  private calculateTotalDegree(): number {
    const graph = this.getGraph();
    let total = 0;
    graph.forEachNode((node) => {
      total += graph.degree(node);
    });
    return total;
  }

  /**
   * Check if a node exists
   */
  hasNode(nodeKey: string): boolean {
    return this.getGraph().hasNode(nodeKey);
  }

  /**
   * Check if an edge exists
   */
  hasEdge(edgeKey: string): boolean {
    return this.getGraph().hasEdge(edgeKey);
  }

  /**
   * Get node count
   */
  getNodeCount(): number {
    return this.getGraph().order;
  }

  /**
   * Get edge count
   */
  getEdgeCount(): number {
    return this.getGraph().size;
  }

  /**
   * Clear the entire graph
   */
  clear(): void {
    this.getGraph().clear();
    this.logger.warn("Graph cleared");
  }

  /**
   * Export graph to JSON
   */
  exportToJson(): {
    nodes: Array<{ key: string; attributes: Record<string, unknown> }>;
    edges: Array<{
      key: string;
      source: string;
      target: string;
      attributes: Record<string, unknown>;
    }>;
  } {
    const graph = this.getGraph();
    const nodes: Array<{ key: string; attributes: Record<string, unknown> }> =
      [];
    const edges: Array<{
      key: string;
      source: string;
      target: string;
      attributes: Record<string, unknown>;
    }> = [];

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

    return { nodes, edges };
  }

  /**
   * Import graph from JSON
   */
  importFromJson(data: {
    nodes: Array<{ key: string; attributes: Record<string, unknown> }>;
    edges: Array<{
      key: string;
      source: string;
      target: string;
      attributes: Record<string, unknown>;
    }>;
  }): { nodesImported: number; edgesImported: number } {
    const graph = this.getGraph();
    let nodesImported = 0;
    let edgesImported = 0;

    for (const node of data.nodes) {
      if (!graph.hasNode(node.key)) {
        graph.addNode(node.key, node.attributes);
        nodesImported++;
      }
    }

    for (const edge of data.edges) {
      if (graph.hasNode(edge.source) && graph.hasNode(edge.target)) {
        graph.addEdge(edge.source, edge.target, edge.attributes);
        edgesImported++;
      }
    }

    this.logger.log(
      `Imported ${nodesImported} nodes and ${edgesImported} edges`,
    );
    return { nodesImported, edgesImported };
  }

  /**
   * Get graph density
   */
  getDensity(): number {
    const graph = this.getGraph();
    const n = graph.order;
    const m = graph.size;

    if (n <= 1) return 0;

    const maxEdges = (n * (n - 1)) / 2;
    return m / maxEdges;
  }

  /**
   * Check graph connectivity
   */
  isConnected(): boolean {
    const graph = this.getGraph();
    if (graph.order === 0) return true;

    const visited = new Set<string>();
    const queue: string[] = [];

    const firstNode = graph.nodes()[0];
    queue.push(firstNode);
    visited.add(firstNode);

    while (queue.length > 0) {
      const current = queue.shift()!;
      graph.forEachNeighbor(current, (neighbor) => {
        if (!visited.has(neighbor)) {
          visited.add(neighbor);
          queue.push(neighbor);
        }
      });
    }

    return visited.size === graph.order;
  }

  /**
   * Get connected components
   */
  getConnectedComponents(): string[][] {
    const graph = this.getGraph();
    const visited = new Set<string>();
    const components: string[][] = [];

    graph.forEachNode((node) => {
      if (!visited.has(node)) {
        const component: string[] = [];
        const queue: string[] = [node];

        while (queue.length > 0) {
          const current = queue.shift()!;
          if (!visited.has(current)) {
            visited.add(current);
            component.push(current);
            graph.forEachNeighbor(current, (neighbor) => {
              if (!visited.has(neighbor)) {
                queue.push(neighbor);
              }
            });
          }
        }

        components.push(component);
      }
    });

    return components.sort((a, b) => b.length - a.length);
  }
}
