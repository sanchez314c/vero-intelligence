/**
 * Analysis Service
 * Graph analysis algorithms and metrics
 */

import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import {
  getGraph,
  buildNodeKey,
  parseNodeKey,
  type NodeType as DbNodeType,
  // Path algorithms
  shortestPath,
  allPaths,
  weightedShortestPath,
  reachableNodes,
  getNeighborhood,
  pathsThrough,
  // Centrality algorithms
  betweenness,
  pagerankScores,
  degree,
  closeness,
  mostCentral,
  centralityByNodeType,
  compositeCentrality,
  bridgeNodes,
  // Community algorithms
  detectCommunities,
  detectWeightedCommunities,
  getNodeCommunity,
  getCommunityMembers,
  getLargestCommunity,
  getIsolatedNodes,
  interCommunityEdges,
  findBridgeNodes,
  communityQuality,
  type PathResult as DbPathResult,
  type CentralityResult as DbCentralityResult,
  type CommunityDetectionResult as DbCommunityResult,
} from "@vero/db/graph";
import { NodeType } from "../dto/create-node.dto";
import {
  PathSearchDto,
  NeighborhoodQueryDto,
  CentralityQueryDto,
  CommunityQueryDto,
} from "../dto/graph-query.dto";
import {
  PathResult,
  PathsResult,
  CentralityResult,
  CentralityScore,
  CommunityDetectionResult,
  Community,
  CommunityMember,
  BridgeNode,
  NeighborhoodResult,
  GraphNode,
  GraphRelationship,
} from "../dto/analysis-result.dto";
import { RelationshipType } from "../dto/create-relationship.dto";

@Injectable()
export class AnalysisService {
  private readonly logger = new Logger(AnalysisService.name);

  /**
   * Find shortest path between two nodes
   */
  findShortestPath(query: PathSearchDto): PathResult | null {
    const sourceKey = this.resolveNodeKey(query.sourceId);
    const targetKey = this.resolveNodeKey(query.targetId);

    if (!sourceKey || !targetKey) {
      throw new NotFoundException("Source or target node not found");
    }

    const result = query.weighted
      ? weightedShortestPath(sourceKey, targetKey)
      : shortestPath(sourceKey, targetKey);

    if (!result) return null;

    return this.formatPathResult(result);
  }

  /**
   * Find all paths between two nodes
   */
  findAllPaths(query: PathSearchDto): PathsResult {
    const sourceKey = this.resolveNodeKey(query.sourceId);
    const targetKey = this.resolveNodeKey(query.targetId);

    if (!sourceKey || !targetKey) {
      throw new NotFoundException("Source or target node not found");
    }

    const results = allPaths(sourceKey, targetKey, {
      maxDepth: query.maxDepth,
      allowedNodeTypes: query.allowedNodeTypes as DbNodeType[] | undefined,
      allowedRelationshipTypes: query.allowedRelationshipTypes,
      excludeNodes: query.excludeNodeIds,
    });

    const paths = results.map((result) => this.formatPathResult(result));

    return {
      paths,
      totalPaths: paths.length,
    };
  }

  /**
   * Find paths through specific nodes
   */
  findPathsThrough(
    sourceId: string,
    targetId: string,
    throughIds: string[],
    maxDepth: number = 10,
  ): PathsResult {
    const sourceKey = this.resolveNodeKey(sourceId);
    const targetKey = this.resolveNodeKey(targetId);
    const throughKeys = throughIds
      .map((id) => this.resolveNodeKey(id))
      .filter((key): key is string => key !== null);

    if (!sourceKey || !targetKey) {
      throw new NotFoundException("Source or target node not found");
    }

    const results = pathsThrough(sourceKey, targetKey, throughKeys, maxDepth);
    const paths = results.map((result) => this.formatPathResult(result));

    return {
      paths,
      totalPaths: paths.length,
    };
  }

  /**
   * Get neighborhood of a node
   */
  getNeighborhood(query: NeighborhoodQueryDto): NeighborhoodResult | null {
    const graph = getGraph();
    const nodeKey = this.resolveNodeKey(query.nodeId);

    if (!nodeKey) {
      throw new NotFoundException("Node not found");
    }

    const neighborhood = getNeighborhood(nodeKey, query.depth);
    const centerAttrs = graph.getNodeAttributes(nodeKey);

    const nodes: GraphNode[] = neighborhood.nodes.map((key) => {
      const attrs = graph.getNodeAttributes(key);
      return this.formatGraphNode(key, attrs);
    });

    const edges: GraphRelationship[] = neighborhood.edges.map((edge) => {
      const attrs = graph.getEdgeAttributes(edge.key);
      return this.formatGraphRelationship(
        edge.key,
        attrs,
        edge.source,
        edge.target,
      );
    });

    // Filter by node types if specified
    let filteredNodes = nodes;
    if (query.filterNodeTypes && query.filterNodeTypes.length > 0) {
      filteredNodes = nodes.filter((n) =>
        query.filterNodeTypes!.includes(n.type as NodeType),
      );
    }

    // Filter edges by relationship types if specified
    let filteredEdges = edges;
    if (
      query.filterRelationshipTypes &&
      query.filterRelationshipTypes.length > 0
    ) {
      filteredEdges = edges.filter((e) =>
        query.filterRelationshipTypes!.includes(e.type as RelationshipType),
      );
    }

    return {
      centerNode: this.formatGraphNode(nodeKey, centerAttrs),
      nodes: filteredNodes,
      edges: filteredEdges,
      depth: query.depth ?? 1,
    };
  }

  /**
   * Get reachable nodes from a source
   */
  getReachableNodes(nodeId: string, maxDepth: number = 3): Map<string, number> {
    const nodeKey = this.resolveNodeKey(nodeId);
    if (!nodeKey) {
      throw new NotFoundException("Node not found");
    }
    return reachableNodes(nodeKey, maxDepth);
  }

  /**
   * Calculate centrality metrics
   */
  calculateCentrality(query: CentralityQueryDto): CentralityResult {
    const metric = query.metric ?? "betweenness";
    let result: DbCentralityResult;

    switch (metric) {
      case "pagerank":
        result = pagerankScores();
        break;
      case "degree":
        result = degree();
        break;
      case "closeness":
        result = closeness();
        break;
      case "betweenness":
      default:
        result = betweenness();
        break;
    }

    let scores = this.formatCentralityScores(result.ranked);

    // Filter by node type if specified
    if (query.nodeType) {
      scores = scores.filter((s) => s.nodeType === query.nodeType);
    }

    // Apply limit
    const limit = query.limit ?? 10;
    scores = scores.slice(0, limit);

    // Add ranks
    scores.forEach((score, index) => {
      score.rank = index + 1;
    });

    return {
      scores,
      min: result.min,
      max: result.max,
      mean: result.mean,
      metric,
      nodeCount: result.ranked.length,
    };
  }

  /**
   * Get most central nodes
   */
  getMostCentral(
    metric: "betweenness" | "pagerank" | "degree" | "closeness" = "betweenness",
    limit: number = 10,
    nodeType?: NodeType,
  ): CentralityScore[] {
    let scores = nodeType
      ? centralityByNodeType(metric, nodeType as DbNodeType)
      : mostCentral(metric, limit);

    return this.formatCentralityScores(scores).slice(0, limit);
  }

  /**
   * Calculate composite centrality
   */
  calculateCompositeCentrality(weights?: {
    betweenness?: number;
    pagerank?: number;
    degree?: number;
    closeness?: number;
  }): CentralityResult {
    const result = compositeCentrality(weights);
    const scores = this.formatCentralityScores(result.ranked);

    scores.forEach((score, index) => {
      score.rank = index + 1;
    });

    return {
      scores,
      min: result.min,
      max: result.max,
      mean: result.mean,
      metric: "composite",
      nodeCount: result.ranked.length,
    };
  }

  /**
   * Find bridge nodes by betweenness
   */
  findBridgeNodesByCentrality(threshold: number = 0.5): CentralityScore[] {
    const bridges = bridgeNodes(threshold);
    return this.formatCentralityScores(bridges);
  }

  /**
   * Detect communities
   */
  detectCommunities(query: CommunityQueryDto): CommunityDetectionResult {
    const result =
      query.weighted && query.weightAttribute
        ? detectWeightedCommunities(query.weightAttribute)
        : detectCommunities({ resolution: query.resolution });

    return this.formatCommunityResult(result);
  }

  /**
   * Get community for a specific node
   */
  getNodeCommunity(nodeId: string): number | null {
    const nodeKey = this.resolveNodeKey(nodeId);
    if (!nodeKey) {
      throw new NotFoundException("Node not found");
    }
    return getNodeCommunity(nodeKey);
  }

  /**
   * Get all members of a node's community
   */
  getCommunityMembers(nodeId: string): CommunityMember[] {
    const nodeKey = this.resolveNodeKey(nodeId);
    if (!nodeKey) {
      throw new NotFoundException("Node not found");
    }

    const members = getCommunityMembers(nodeKey);
    return members.map((m) => ({
      nodeKey: m.nodeKey,
      nodeType: m.nodeType as NodeType,
      nodeId: m.id,
      name: m.name,
    }));
  }

  /**
   * Get the largest community
   */
  getLargestCommunity(): Community | null {
    const community = getLargestCommunity();
    if (!community) return null;

    return {
      id: community.id,
      members: community.nodes.map((n) => ({
        nodeKey: n.nodeKey,
        nodeType: n.nodeType as NodeType,
        nodeId: n.id,
        name: n.name,
      })),
      size: community.size,
      nodeTypeDistribution: community.nodeTypes,
      density: community.density,
    };
  }

  /**
   * Get isolated nodes
   */
  getIsolatedNodes(): CommunityMember[] {
    const isolated = getIsolatedNodes();
    return isolated.map((n) => ({
      nodeKey: n.nodeKey,
      nodeType: n.nodeType as NodeType,
      nodeId: n.id,
      name: n.name,
    }));
  }

  /**
   * Find bridge nodes between communities
   */
  findCommunityBridges(): BridgeNode[] {
    const bridges = findBridgeNodes();
    return bridges.map((b) => ({
      node: {
        nodeKey: b.node.nodeKey,
        nodeType: b.node.nodeType as NodeType,
        nodeId: b.node.id,
        name: b.node.name,
      },
      connectedCommunities: b.connectedCommunities,
      bridgeCount: b.connectedCommunities.length,
    }));
  }

  /**
   * Get inter-community edges
   */
  getInterCommunityEdges(): Array<{
    sourceCommunity: number;
    targetCommunity: number;
    edgeCount: number;
  }> {
    const edges = interCommunityEdges();
    return edges.map((e) => ({
      sourceCommunity: e.sourceCommunity,
      targetCommunity: e.targetCommunity,
      edgeCount: e.edgeCount,
    }));
  }

  /**
   * Get community quality metrics
   */
  getCommunityQuality(): {
    modularity: number;
    coverage: number;
    avgCommunitySize: number;
    singletonRatio: number;
  } {
    return communityQuality();
  }

  /**
   * Resolve node key from ID or key
   */
  private resolveNodeKey(idOrKey: string): string | null {
    const graph = getGraph();

    if (graph.hasNode(idOrKey)) {
      return idOrKey;
    }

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
   * Format path result
   */
  private formatPathResult(result: DbPathResult): PathResult {
    const graph = getGraph();

    const nodes: GraphNode[] = result.nodes.map((n) => {
      const attrs = graph.getNodeAttributes(n.key);
      return this.formatGraphNode(n.key, attrs);
    });

    const edges: GraphRelationship[] = result.edges.map((e) => {
      const attrs = graph.getEdgeAttributes(e.key);
      return this.formatGraphRelationship(e.key, attrs, e.source, e.target);
    });

    return {
      nodes,
      edges,
      length: result.length,
      path: result.path,
    };
  }

  /**
   * Format centrality scores
   */
  private formatCentralityScores(
    scores: Array<{
      nodeKey: string;
      nodeType: DbNodeType;
      id: string;
      name: string;
      score: number;
    }>,
  ): CentralityScore[] {
    return scores.map((s) => ({
      nodeKey: s.nodeKey,
      nodeType: s.nodeType as NodeType,
      nodeId: s.id,
      name: s.name,
      score: s.score,
    }));
  }

  /**
   * Format community detection result
   */
  private formatCommunityResult(
    result: DbCommunityResult,
  ): CommunityDetectionResult {
    const communities: Community[] = result.communities.map((c) => ({
      id: c.id,
      members: c.nodes.map((n) => ({
        nodeKey: n.nodeKey,
        nodeType: n.nodeType as NodeType,
        nodeId: n.id,
        name: n.name,
      })),
      size: c.size,
      nodeTypeDistribution: c.nodeTypes,
      density: c.density,
    }));

    return {
      communities,
      modularity: result.modularity,
      nodeCount: result.nodeCount,
      communityCount: result.communityCount,
    };
  }

  /**
   * Format graph node
   */
  private formatGraphNode(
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
      id,
      key: nodeKey,
      type: nodeType as NodeType,
      label: name,
      description,
      confidence,
      properties: rest,
      createdAt,
      updatedAt,
    };
  }

  /**
   * Format graph relationship
   */
  private formatGraphRelationship(
    edgeKey: string,
    attributes: Record<string, unknown>,
    sourceKey: string,
    targetKey: string,
  ): GraphRelationship {
    const { relationshipType, id, confidence, createdAt, updatedAt, ...rest } =
      attributes as {
        relationshipType: string;
        id: string;
        confidence: number;
        createdAt: string;
        updatedAt: string;
        [key: string]: unknown;
      };

    return {
      id,
      key: edgeKey,
      type: relationshipType as RelationshipType,
      sourceId: sourceKey,
      targetId: targetKey,
      confidence,
      properties: rest,
      createdAt,
      updatedAt,
    };
  }
}
