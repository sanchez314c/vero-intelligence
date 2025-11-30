/**
 * Knowledge Graph Visualization Types
 *
 * Extended types for D3.js force-directed graph rendering
 */

import type { SimulationNodeDatum, SimulationLinkDatum } from "d3";
import type { NodeType, EdgeType, GraphNode, Edge, Graph } from "@vero/core";

/**
 * Node type color mapping for visualization
 */
export const NODE_COLORS: Record<NodeType, string> = {
  PERSON: "#3b82f6",
  ORGANIZATION: "#8b5cf6",
  LOCATION: "#22c55e",
  EVENT: "#f97316",
  DOCUMENT: "#6b7280",
  CLAIM: "#ef4444",
} as const;

/**
 * Node type shape mapping for visualization
 */
export const NODE_SHAPES: Record<
  NodeType,
  "circle" | "rect" | "diamond" | "hexagon" | "triangle"
> = {
  PERSON: "circle",
  ORGANIZATION: "rect",
  LOCATION: "diamond",
  EVENT: "hexagon",
  DOCUMENT: "rect",
  CLAIM: "triangle",
} as const;

/**
 * Node type icon identifiers
 */
export const NODE_ICONS: Record<NodeType, string> = {
  PERSON: "user",
  ORGANIZATION: "building",
  LOCATION: "map-pin",
  EVENT: "calendar",
  DOCUMENT: "file-text",
  CLAIM: "alert-triangle",
} as const;

/**
 * Edge line style based on verification status
 */
export type EdgeLineStyle = "solid" | "dashed" | "dotted";

/**
 * Graph layout algorithm types
 */
export type LayoutAlgorithm = "force" | "hierarchical" | "circular" | "radial";

/**
 * D3 simulation node with position data
 */
export interface D3Node extends SimulationNodeDatum {
  id: string;
  type: NodeType;
  label: string;
  confidence: number;
  isVerified: boolean;
  data: GraphNode;
  // Computed visualization properties
  radius: number;
  color: string;
  shape: "circle" | "rect" | "diamond" | "hexagon" | "triangle";
  opacity: number;
  // D3 simulation properties (optional, added by simulation)
  x?: number;
  y?: number;
  vx?: number;
  vy?: number;
  fx?: number | null;
  fy?: number | null;
  index?: number;
}

/**
 * D3 simulation link with source/target references
 */
export interface D3Link extends SimulationLinkDatum<D3Node> {
  id: string;
  source: string | D3Node;
  target: string | D3Node;
  type: EdgeType;
  confidence: number;
  isVerified: boolean;
  data: Edge;
  // Computed visualization properties
  strokeWidth: number;
  lineStyle: EdgeLineStyle;
  color: string;
  label: string;
  opacity: number;
}

/**
 * Processed graph data ready for D3 rendering
 */
export interface D3Graph {
  nodes: D3Node[];
  links: D3Link[];
  metadata: {
    nodeCount: number;
    edgeCount: number;
    lastUpdated: Date;
  };
}

/**
 * Graph viewport dimensions
 */
export interface GraphViewport {
  width: number;
  height: number;
  x: number;
  y: number;
  scale: number;
}

/**
 * Graph filter options
 */
export interface GraphFilters {
  nodeTypes: NodeType[];
  edgeTypes: EdgeType[];
  minConfidence: number;
  showUnverified: boolean;
  searchQuery: string;
}

/**
 * Default filter configuration
 */
export const DEFAULT_GRAPH_FILTERS: GraphFilters = {
  nodeTypes: [
    "PERSON",
    "ORGANIZATION",
    "LOCATION",
    "EVENT",
    "DOCUMENT",
    "CLAIM",
  ],
  edgeTypes: [
    "KNOWS",
    "WORKS_FOR",
    "MEMBER_OF",
    "LOCATED_AT",
    "PARTICIPATED_IN",
    "AUTHORED",
    "MENTIONED_IN",
    "SUPPORTS",
    "CONTRADICTS",
    "RELATED_TO",
    "PARENT_OF",
    "CHILD_OF",
    "SIBLING_OF",
    "SPOUSE_OF",
    "OWNS",
    "CONTROLS",
    "FUNDED_BY",
    "COMMUNICATED_WITH",
    "TRAVELED_TO",
    "PRECEDED_BY",
    "FOLLOWED_BY",
  ],
  minConfidence: 0,
  showUnverified: true,
  searchQuery: "",
};

/**
 * Graph selection state
 */
export interface GraphSelection {
  selectedNodeId: string | null;
  selectedEdgeId: string | null;
  hoveredNodeId: string | null;
  hoveredEdgeId: string | null;
  multiSelectedNodeIds: Set<string>;
}

/**
 * Initial selection state
 */
export const INITIAL_GRAPH_SELECTION: GraphSelection = {
  selectedNodeId: null,
  selectedEdgeId: null,
  hoveredNodeId: null,
  hoveredEdgeId: null,
  multiSelectedNodeIds: new Set(),
};

/**
 * Force simulation configuration
 */
export interface ForceConfig {
  linkDistance: number;
  linkStrength: number;
  chargeStrength: number;
  collisionRadius: number;
  centerStrength: number;
  alphaDecay: number;
  velocityDecay: number;
}

/**
 * Default force simulation configuration
 */
export const DEFAULT_FORCE_CONFIG: ForceConfig = {
  linkDistance: 120,
  linkStrength: 0.5,
  chargeStrength: -400,
  collisionRadius: 40,
  centerStrength: 0.1,
  alphaDecay: 0.02,
  velocityDecay: 0.3,
};

/**
 * Graph context menu action
 */
export interface GraphContextAction {
  id: string;
  label: string;
  icon: string;
  action: (nodeId?: string, edgeId?: string) => void;
  disabled?: boolean;
  divider?: boolean;
}

/**
 * Context menu position
 */
export interface ContextMenuPosition {
  x: number;
  y: number;
  nodeId?: string;
  edgeId?: string;
}

/**
 * Path finding result between two nodes
 */
export interface GraphPath {
  nodes: string[];
  edges: string[];
  totalWeight: number;
  hops: number;
}

/**
 * Graph statistics for display
 */
export interface GraphStats {
  totalNodes: number;
  totalEdges: number;
  nodesByType: Record<NodeType, number>;
  avgConfidence: number;
  verifiedCount: number;
  unverifiedCount: number;
  connectedComponents: number;
  avgDegree: number;
}

/**
 * Minimap viewport rectangle
 */
export interface MinimapViewport {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Graph render options
 */
export interface GraphRenderOptions {
  showLabels: boolean;
  showEdgeLabels: boolean;
  showConfidence: boolean;
  animateTransitions: boolean;
  enablePhysics: boolean;
  highlightNeighbors: boolean;
}

/**
 * Default render options
 */
export const DEFAULT_RENDER_OPTIONS: GraphRenderOptions = {
  showLabels: true,
  showEdgeLabels: false,
  showConfidence: true,
  animateTransitions: true,
  enablePhysics: true,
  highlightNeighbors: true,
};

/**
 * API response types
 */
export interface GraphApiResponse {
  data: Graph;
  success: boolean;
  error?: string;
}

export interface NodeDetailResponse {
  data: GraphNode & {
    incomingEdges: Edge[];
    outgoingEdges: Edge[];
    neighborNodes: GraphNode[];
  };
  success: boolean;
  error?: string;
}

export interface PathsResponse {
  data: {
    paths: GraphPath[];
    shortestPath: GraphPath | null;
  };
  success: boolean;
  error?: string;
}

/**
 * Re-export core types for convenience
 */
export type { NodeType, EdgeType, GraphNode, Edge, Graph } from "@vero/core";
