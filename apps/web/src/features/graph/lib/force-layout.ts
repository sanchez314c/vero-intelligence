/**
 * D3 Force Simulation Setup
 *
 * Configures and manages the force-directed graph layout
 */

import * as d3 from "d3";
import type { Simulation, ForceLink } from "d3";
import type { D3Node, D3Link, ForceConfig, LayoutAlgorithm } from "../types";
import { DEFAULT_FORCE_CONFIG } from "../types";

/**
 * Create and configure a D3 force simulation
 */
export function createForceSimulation(
  nodes: D3Node[],
  links: D3Link[],
  width: number,
  height: number,
  config: ForceConfig = DEFAULT_FORCE_CONFIG,
): Simulation<D3Node, D3Link> {
  const simulation = d3
    .forceSimulation<D3Node>(nodes)
    .force(
      "link",
      d3
        .forceLink<D3Node, D3Link>(links)
        .id((d) => d.id)
        .distance(config.linkDistance)
        .strength(config.linkStrength),
    )
    .force(
      "charge",
      d3
        .forceManyBody<D3Node>()
        .strength(config.chargeStrength)
        .distanceMax(400),
    )
    .force(
      "collision",
      d3
        .forceCollide<D3Node>()
        .radius((d) => d.radius + config.collisionRadius)
        .strength(0.8),
    )
    .force(
      "center",
      d3.forceCenter(width / 2, height / 2).strength(config.centerStrength),
    )
    .force("x", d3.forceX(width / 2).strength(0.05))
    .force("y", d3.forceY(height / 2).strength(0.05))
    .alphaDecay(config.alphaDecay)
    .velocityDecay(config.velocityDecay);

  return simulation;
}

/**
 * Update simulation with new nodes and links
 */
export function updateSimulation(
  simulation: Simulation<D3Node, D3Link>,
  nodes: D3Node[],
  links: D3Link[],
  config: ForceConfig = DEFAULT_FORCE_CONFIG,
): void {
  // Update nodes
  simulation.nodes(nodes);

  // Update links
  const linkForce = simulation.force<ForceLink<D3Node, D3Link>>("link");
  if (linkForce) {
    linkForce
      .links(links)
      .distance(config.linkDistance)
      .strength(config.linkStrength);
  }

  // Restart simulation
  simulation.alpha(0.3).restart();
}

/**
 * Apply hierarchical layout to nodes
 */
export function applyHierarchicalLayout(
  nodes: D3Node[],
  links: D3Link[],
  width: number,
  height: number,
): D3Node[] {
  // Find root nodes (nodes with no incoming edges)
  const hasIncoming = new Set<string>();
  links.forEach((link) => {
    const targetId =
      typeof link.target === "string" ? link.target : link.target.id;
    hasIncoming.add(targetId);
  });

  const roots = nodes.filter((n) => !hasIncoming.has(n.id));
  if (roots.length === 0 && nodes.length > 0) {
    // If no clear roots, use the first node
    roots.push(nodes[0]);
  }

  // Build adjacency for BFS
  const children = new Map<string, string[]>();
  nodes.forEach((n) => children.set(n.id, []));

  links.forEach((link) => {
    const sourceId =
      typeof link.source === "string" ? link.source : link.source.id;
    const targetId =
      typeof link.target === "string" ? link.target : link.target.id;
    children.get(sourceId)?.push(targetId);
  });

  // BFS to assign levels
  const levels = new Map<string, number>();
  const visited = new Set<string>();
  let queue = roots.map((r) => ({ id: r.id, level: 0 }));

  while (queue.length > 0) {
    const { id, level } = queue.shift()!;
    if (visited.has(id)) continue;
    visited.add(id);
    levels.set(id, level);

    children.get(id)?.forEach((childId) => {
      if (!visited.has(childId)) {
        queue.push({ id: childId, level: level + 1 });
      }
    });
  }

  // Assign any unvisited nodes to level 0
  nodes.forEach((n) => {
    if (!levels.has(n.id)) {
      levels.set(n.id, 0);
    }
  });

  // Calculate positions
  const maxLevel = Math.max(...Array.from(levels.values()), 0);
  const levelHeight = height / (maxLevel + 2);
  const levelCounts = new Map<number, number>();
  const levelIndices = new Map<string, number>();

  // Count nodes per level
  nodes.forEach((n) => {
    const level = levels.get(n.id) || 0;
    levelCounts.set(level, (levelCounts.get(level) || 0) + 1);
  });

  // Assign x positions within each level
  const currentIndex = new Map<number, number>();
  nodes.forEach((n) => {
    const level = levels.get(n.id) || 0;
    const index = currentIndex.get(level) || 0;
    currentIndex.set(level, index + 1);
    levelIndices.set(n.id, index);
  });

  // Apply positions
  return nodes.map((node) => {
    const level = levels.get(node.id) || 0;
    const index = levelIndices.get(node.id) || 0;
    const count = levelCounts.get(level) || 1;
    const levelWidth = width / (count + 1);

    return {
      ...node,
      x: levelWidth * (index + 1),
      y: levelHeight * (level + 1),
      fx: levelWidth * (index + 1),
      fy: levelHeight * (level + 1),
    };
  });
}

/**
 * Apply circular layout to nodes
 */
export function applyCircularLayout(
  nodes: D3Node[],
  width: number,
  height: number,
): D3Node[] {
  const centerX = width / 2;
  const centerY = height / 2;
  const radius = Math.min(width, height) / 2 - 100;
  const angleStep = (2 * Math.PI) / nodes.length;

  return nodes.map((node, index) => {
    const angle = index * angleStep - Math.PI / 2;
    const x = centerX + radius * Math.cos(angle);
    const y = centerY + radius * Math.sin(angle);

    return {
      ...node,
      x,
      y,
      fx: x,
      fy: y,
    };
  });
}

/**
 * Apply radial layout centered on a specific node
 */
export function applyRadialLayout(
  nodes: D3Node[],
  links: D3Link[],
  centerNodeId: string,
  width: number,
  height: number,
): D3Node[] {
  const centerX = width / 2;
  const centerY = height / 2;

  // Build adjacency for BFS
  const neighbors = new Map<string, Set<string>>();
  nodes.forEach((n) => neighbors.set(n.id, new Set()));

  links.forEach((link) => {
    const sourceId =
      typeof link.source === "string" ? link.source : link.source.id;
    const targetId =
      typeof link.target === "string" ? link.target : link.target.id;
    neighbors.get(sourceId)?.add(targetId);
    neighbors.get(targetId)?.add(sourceId);
  });

  // BFS to calculate distances from center
  const distances = new Map<string, number>();
  const visited = new Set<string>();
  const queue = [{ id: centerNodeId, distance: 0 }];

  while (queue.length > 0) {
    const { id, distance } = queue.shift()!;
    if (visited.has(id)) continue;
    visited.add(id);
    distances.set(id, distance);

    neighbors.get(id)?.forEach((neighborId) => {
      if (!visited.has(neighborId)) {
        queue.push({ id: neighborId, distance: distance + 1 });
      }
    });
  }

  // Assign unvisited nodes to max distance
  const maxDistance = Math.max(...Array.from(distances.values()), 1);
  nodes.forEach((n) => {
    if (!distances.has(n.id)) {
      distances.set(n.id, maxDistance + 1);
    }
  });

  // Group nodes by distance
  const rings = new Map<number, D3Node[]>();
  nodes.forEach((node) => {
    const distance = distances.get(node.id) || 0;
    if (!rings.has(distance)) {
      rings.set(distance, []);
    }
    rings.get(distance)!.push(node);
  });

  // Calculate positions
  const maxRing = Math.max(...Array.from(rings.keys()));
  const ringRadius = Math.min(width, height) / (2 * (maxRing + 2));

  return nodes.map((node) => {
    const distance = distances.get(node.id) || 0;

    if (distance === 0) {
      // Center node
      return {
        ...node,
        x: centerX,
        y: centerY,
        fx: centerX,
        fy: centerY,
      };
    }

    const ring = rings.get(distance) || [];
    const indexInRing = ring.indexOf(node);
    const angleStep = (2 * Math.PI) / ring.length;
    const angle = indexInRing * angleStep - Math.PI / 2;
    const r = distance * ringRadius;

    const x = centerX + r * Math.cos(angle);
    const y = centerY + r * Math.sin(angle);

    return {
      ...node,
      x,
      y,
      fx: x,
      fy: y,
    };
  });
}

/**
 * Apply selected layout algorithm
 */
export function applyLayout(
  nodes: D3Node[],
  links: D3Link[],
  layout: LayoutAlgorithm,
  width: number,
  height: number,
  centerNodeId?: string,
): D3Node[] {
  switch (layout) {
    case "hierarchical":
      return applyHierarchicalLayout(nodes, links, width, height);
    case "circular":
      return applyCircularLayout(nodes, width, height);
    case "radial":
      if (centerNodeId) {
        return applyRadialLayout(nodes, links, centerNodeId, width, height);
      }
      // Fall back to circular if no center node
      return applyCircularLayout(nodes, width, height);
    case "force":
    default:
      // Clear fixed positions for force layout
      return nodes.map((node) => ({
        ...node,
        fx: null,
        fy: null,
      }));
  }
}

/**
 * Stop simulation and fix all node positions
 */
export function freezeSimulation(
  simulation: Simulation<D3Node, D3Link>,
  nodes: D3Node[],
): void {
  simulation.stop();
  nodes.forEach((node) => {
    node.fx = node.x;
    node.fy = node.y;
  });
}

/**
 * Unfreeze simulation and release node positions
 */
export function unfreezeSimulation(
  simulation: Simulation<D3Node, D3Link>,
  nodes: D3Node[],
): void {
  nodes.forEach((node) => {
    node.fx = null;
    node.fy = null;
  });
  simulation.alpha(0.3).restart();
}

/**
 * Pin a specific node at its current position
 */
export function pinNode(node: D3Node): void {
  node.fx = node.x;
  node.fy = node.y;
}

/**
 * Unpin a specific node
 */
export function unpinNode(node: D3Node): void {
  node.fx = null;
  node.fy = null;
}

/**
 * Move a node to specific coordinates
 */
export function moveNode(node: D3Node, x: number, y: number): void {
  node.x = x;
  node.y = y;
  node.fx = x;
  node.fy = y;
}
