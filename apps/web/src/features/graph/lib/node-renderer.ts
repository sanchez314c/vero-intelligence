/**
 * Node Renderer
 *
 * D3-based rendering functions for graph nodes with different shapes and styles
 */

import * as d3 from "d3";
import type { Selection, BaseType } from "d3";
import type { D3Node, GraphSelection } from "../types";
import { NODE_ICONS, truncateLabel } from "./graph-utils";

export type NodeSelection = Selection<SVGGElement, D3Node, BaseType, unknown>;

/**
 * Generate SVG path for different node shapes
 */
export function getShapePath(shape: D3Node["shape"], radius: number): string {
  switch (shape) {
    case "circle":
      // Circle is handled separately with <circle> element
      return "";

    case "rect":
      // Rounded rectangle
      const rectSize = radius * 1.6;
      const rectRadius = 4;
      return `M ${-rectSize / 2 + rectRadius} ${-rectSize / 2}
              h ${rectSize - rectRadius * 2}
              a ${rectRadius} ${rectRadius} 0 0 1 ${rectRadius} ${rectRadius}
              v ${rectSize - rectRadius * 2}
              a ${rectRadius} ${rectRadius} 0 0 1 ${-rectRadius} ${rectRadius}
              h ${-(rectSize - rectRadius * 2)}
              a ${rectRadius} ${rectRadius} 0 0 1 ${-rectRadius} ${-rectRadius}
              v ${-(rectSize - rectRadius * 2)}
              a ${rectRadius} ${rectRadius} 0 0 1 ${rectRadius} ${-rectRadius}
              Z`;

    case "diamond":
      // Diamond/rhombus
      const diamondSize = radius * 1.3;
      return `M 0 ${-diamondSize}
              L ${diamondSize} 0
              L 0 ${diamondSize}
              L ${-diamondSize} 0
              Z`;

    case "hexagon":
      // Regular hexagon
      const hexRadius = radius;
      const points: [number, number][] = [];
      for (let i = 0; i < 6; i++) {
        const angle = (Math.PI / 3) * i - Math.PI / 2;
        points.push([hexRadius * Math.cos(angle), hexRadius * Math.sin(angle)]);
      }
      return `M ${points.map((p) => p.join(",")).join(" L ")} Z`;

    case "triangle":
      // Equilateral triangle pointing up
      const triRadius = radius * 1.2;
      const triHeight = triRadius * Math.sqrt(3);
      return `M 0 ${-triRadius}
              L ${triRadius} ${triHeight / 2 - triRadius / 2}
              L ${-triRadius} ${triHeight / 2 - triRadius / 2}
              Z`;

    default:
      return "";
  }
}

/**
 * Create node groups in SVG
 */
export function createNodeGroups(
  container: Selection<SVGGElement, unknown, null, undefined>,
  nodes: D3Node[],
): NodeSelection {
  return container
    .selectAll<SVGGElement, D3Node>("g.node")
    .data(nodes, (d) => d.id)
    .join(
      (enter) => {
        const nodeGroup = enter
          .append("g")
          .attr("class", "node")
          .attr("data-node-id", (d) => d.id)
          .style("cursor", "pointer");

        // Add shape element
        nodeGroup.each(function (d) {
          const group = d3.select(this);

          if (d.shape === "circle") {
            group
              .append("circle")
              .attr("class", "node-shape")
              .attr("r", d.radius);
          } else {
            group
              .append("path")
              .attr("class", "node-shape")
              .attr("d", getShapePath(d.shape, d.radius));
          }
        });

        // Add glow filter effect (initially hidden)
        nodeGroup
          .append("circle")
          .attr("class", "node-glow")
          .attr("r", (d) => d.radius + 8)
          .style("fill", "none")
          .style("stroke", (d) => d.color)
          .style("stroke-width", 4)
          .style("opacity", 0)
          .style("filter", "blur(4px)");

        // Add selection ring (initially hidden)
        nodeGroup
          .append("circle")
          .attr("class", "node-selection-ring")
          .attr("r", (d) => d.radius + 6)
          .style("fill", "none")
          .style("stroke", "#3b82f6")
          .style("stroke-width", 3)
          .style("stroke-dasharray", "6,3")
          .style("opacity", 0);

        // Add icon
        nodeGroup
          .append("text")
          .attr("class", "node-icon")
          .attr("text-anchor", "middle")
          .attr("dominant-baseline", "central")
          .attr("font-family", "system-ui, sans-serif")
          .attr("font-size", (d) => Math.max(12, d.radius * 0.6))
          .style("fill", "white")
          .style("pointer-events", "none")
          .text((d) => getIconCharacter(d.type));

        // Add label below node
        nodeGroup
          .append("text")
          .attr("class", "node-label")
          .attr("text-anchor", "middle")
          .attr("y", (d) => d.radius + 16)
          .attr("font-family", "system-ui, sans-serif")
          .attr("font-size", 12)
          .attr("font-weight", 500)
          .style("fill", "#1e293b")
          .style("pointer-events", "none")
          .text((d) => truncateLabel(d.label));

        // Add confidence indicator (small circle)
        nodeGroup
          .append("circle")
          .attr("class", "node-confidence")
          .attr("cx", (d) => d.radius - 4)
          .attr("cy", (d) => -d.radius + 4)
          .attr("r", 6)
          .style("fill", (d) => getConfidenceColor(d.confidence))
          .style("stroke", "white")
          .style("stroke-width", 2);

        return nodeGroup;
      },
      (update) => update,
      (exit) => exit.remove(),
    );
}

/**
 * Update node appearance based on state
 */
export function updateNodes(
  nodeSelection: NodeSelection,
  selection: GraphSelection,
  highlightedIds?: Set<string>,
): void {
  nodeSelection.each(function (d) {
    const group = d3.select(this);
    const isSelected = selection.selectedNodeId === d.id;
    const isHovered = selection.hoveredNodeId === d.id;
    const isHighlighted = highlightedIds?.has(d.id) ?? true;
    const isMultiSelected = selection.multiSelectedNodeIds.has(d.id);

    // Update shape fill and stroke
    group
      .select(".node-shape")
      .style("fill", d.color)
      .style("fill-opacity", isHighlighted ? d.opacity : d.opacity * 0.3)
      .style(
        "stroke",
        isSelected || isMultiSelected
          ? "#3b82f6"
          : isHovered
            ? "#60a5fa"
            : d.color,
      )
      .style(
        "stroke-width",
        isSelected || isMultiSelected ? 3 : isHovered ? 2 : 1,
      )
      .style("stroke-opacity", 1);

    // Update glow effect
    group
      .select(".node-glow")
      .transition()
      .duration(200)
      .style("opacity", isHovered ? 0.6 : 0);

    // Update selection ring
    group
      .select(".node-selection-ring")
      .transition()
      .duration(200)
      .style("opacity", isSelected || isMultiSelected ? 1 : 0);

    // Update label visibility based on highlight
    group.select(".node-label").style("opacity", isHighlighted ? 1 : 0.3);
  });
}

/**
 * Update node positions from simulation
 */
export function updateNodePositions(nodeSelection: NodeSelection): void {
  nodeSelection.attr("transform", (d) => `translate(${d.x ?? 0}, ${d.y ?? 0})`);
}

/**
 * Get icon character for node type (using emoji as fallback)
 */
function getIconCharacter(type: D3Node["type"]): string {
  const icons: Record<string, string> = {
    PERSON: "\u{1F464}", // Person silhouette
    ORGANIZATION: "\u{1F3E2}", // Building
    LOCATION: "\u{1F4CD}", // Map pin
    EVENT: "\u{1F4C5}", // Calendar
    DOCUMENT: "\u{1F4C4}", // Document
    CLAIM: "\u{26A0}", // Warning
  };
  return icons[type] || "\u{2022}";
}

/**
 * Get color based on confidence level
 */
function getConfidenceColor(confidence: number): string {
  if (confidence >= 0.8) return "#22c55e"; // Green - high confidence
  if (confidence >= 0.5) return "#eab308"; // Yellow - medium confidence
  return "#ef4444"; // Red - low confidence
}

/**
 * Apply drag behavior to nodes
 */
export function applyNodeDrag(
  nodeSelection: NodeSelection,
  simulation: d3.Simulation<D3Node, any>,
  onDragStart?: (node: D3Node) => void,
  onDragEnd?: (node: D3Node) => void,
): void {
  const drag = d3
    .drag<SVGGElement, D3Node>()
    .on("start", function (event, d) {
      if (!event.active) simulation.alphaTarget(0.3).restart();
      d.fx = d.x;
      d.fy = d.y;
      onDragStart?.(d);
    })
    .on("drag", function (event, d) {
      d.fx = event.x;
      d.fy = event.y;
    })
    .on("end", function (event, d) {
      if (!event.active) simulation.alphaTarget(0);
      // Keep node fixed at dropped position
      d.fx = event.x;
      d.fy = event.y;
      onDragEnd?.(d);
    });

  nodeSelection.call(drag);
}

/**
 * Apply hover behavior to nodes
 */
export function applyNodeHover(
  nodeSelection: NodeSelection,
  onHoverStart: (node: D3Node | null) => void,
  onHoverEnd: () => void,
): void {
  nodeSelection
    .on("mouseenter", function (event, d) {
      onHoverStart(d);
    })
    .on("mouseleave", function () {
      onHoverEnd();
    });
}

/**
 * Apply click behavior to nodes
 */
export function applyNodeClick(
  nodeSelection: NodeSelection,
  onClick: (node: D3Node, event: MouseEvent) => void,
  onDoubleClick: (node: D3Node, event: MouseEvent) => void,
): void {
  let clickTimer: ReturnType<typeof setTimeout> | null = null;

  nodeSelection
    .on("click", function (event: MouseEvent, d) {
      event.stopPropagation();

      if (clickTimer) {
        clearTimeout(clickTimer);
        clickTimer = null;
        onDoubleClick(d, event);
      } else {
        clickTimer = setTimeout(() => {
          clickTimer = null;
          onClick(d, event);
        }, 250);
      }
    })
    .on("contextmenu", function (event: MouseEvent, d) {
      event.preventDefault();
      event.stopPropagation();
      // Context menu is handled separately
    });
}

/**
 * Highlight specific nodes
 */
export function highlightNodes(
  nodeSelection: NodeSelection,
  nodeIds: Set<string>,
): void {
  nodeSelection.each(function (d) {
    const group = d3.select(this);
    const isHighlighted = nodeIds.has(d.id);

    group
      .select(".node-shape")
      .transition()
      .duration(200)
      .style("fill-opacity", isHighlighted ? d.opacity : d.opacity * 0.2);

    group
      .select(".node-label")
      .transition()
      .duration(200)
      .style("opacity", isHighlighted ? 1 : 0.2);
  });
}

/**
 * Reset all node highlights
 */
export function resetNodeHighlights(nodeSelection: NodeSelection): void {
  nodeSelection.each(function (d) {
    const group = d3.select(this);

    group
      .select(".node-shape")
      .transition()
      .duration(200)
      .style("fill-opacity", d.opacity);

    group.select(".node-label").transition().duration(200).style("opacity", 1);
  });
}
