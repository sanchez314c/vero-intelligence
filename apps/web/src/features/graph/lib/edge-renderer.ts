/**
 * Edge Renderer
 *
 * D3-based rendering functions for graph edges/links with labels and styles
 */

import * as d3 from "d3";
import type { Selection, BaseType } from "d3";
import type { D3Link, D3Node, GraphSelection } from "../types";
import { getEdgeTypeColor } from "./graph-utils";

export type EdgeSelection = Selection<SVGGElement, D3Link, BaseType, unknown>;

/**
 * Generate curved path between two points
 */
export function generateEdgePath(
  source: { x?: number; y?: number },
  target: { x?: number; y?: number },
  curvature = 0.2,
): string {
  const sx = source.x ?? 0;
  const sy = source.y ?? 0;
  const tx = target.x ?? 0;
  const ty = target.y ?? 0;

  const dx = tx - sx;
  const dy = ty - sy;

  // Calculate control point for quadratic curve
  const cx = (sx + tx) / 2 - dy * curvature;
  const cy = (sy + ty) / 2 + dx * curvature;

  return `M ${sx},${sy} Q ${cx},${cy} ${tx},${ty}`;
}

/**
 * Generate straight path between two points
 */
export function generateStraightPath(
  source: { x?: number; y?: number },
  target: { x?: number; y?: number },
): string {
  const sx = source.x ?? 0;
  const sy = source.y ?? 0;
  const tx = target.x ?? 0;
  const ty = target.y ?? 0;

  return `M ${sx},${sy} L ${tx},${ty}`;
}

/**
 * Get dash array for edge line style
 */
export function getDashArray(lineStyle: D3Link["lineStyle"]): string {
  switch (lineStyle) {
    case "solid":
      return "";
    case "dashed":
      return "8,4";
    case "dotted":
      return "2,4";
    default:
      return "";
  }
}

/**
 * Create edge groups in SVG
 */
export function createEdgeGroups(
  container: Selection<SVGGElement, unknown, null, undefined>,
  links: D3Link[],
): EdgeSelection {
  return container
    .selectAll<SVGGElement, D3Link>("g.edge")
    .data(links, (d) => d.id)
    .join(
      (enter) => {
        const edgeGroup = enter
          .append("g")
          .attr("class", "edge")
          .attr("data-edge-id", (d) => d.id)
          .style("cursor", "pointer");

        // Add invisible wider path for easier interaction
        edgeGroup
          .append("path")
          .attr("class", "edge-hitarea")
          .style("fill", "none")
          .style("stroke", "transparent")
          .style("stroke-width", 20)
          .style("pointer-events", "stroke");

        // Add main edge path
        edgeGroup
          .append("path")
          .attr("class", "edge-path")
          .style("fill", "none")
          .style("stroke-linecap", "round");

        // Add arrow marker
        edgeGroup
          .append("path")
          .attr("class", "edge-arrow")
          .attr("d", "M -6,-4 L 0,0 L -6,4")
          .style("fill", "none")
          .style("stroke-linecap", "round")
          .style("stroke-linejoin", "round");

        // Add label (hidden by default)
        edgeGroup
          .append("text")
          .attr("class", "edge-label")
          .attr("text-anchor", "middle")
          .attr("dominant-baseline", "central")
          .attr("font-family", "system-ui, sans-serif")
          .attr("font-size", 10)
          .style("fill", "#475569")
          .style("pointer-events", "none")
          .style("opacity", 0)
          .text((d) => d.label);

        // Add hover background for label
        edgeGroup
          .insert("rect", ".edge-label")
          .attr("class", "edge-label-bg")
          .attr("rx", 3)
          .attr("ry", 3)
          .style("fill", "white")
          .style("opacity", 0);

        return edgeGroup;
      },
      (update) => update,
      (exit) => exit.remove(),
    );
}

/**
 * Update edge appearance based on state
 */
export function updateEdges(
  edgeSelection: EdgeSelection,
  selection: GraphSelection,
  showLabels: boolean,
  highlightedIds?: Set<string>,
): void {
  edgeSelection.each(function (d) {
    const group = d3.select(this);
    const isSelected = selection.selectedEdgeId === d.id;
    const isHovered = selection.hoveredEdgeId === d.id;

    // Check if this edge connects highlighted nodes
    const sourceId = typeof d.source === "string" ? d.source : d.source.id;
    const targetId = typeof d.target === "string" ? d.target : d.target.id;
    const isHighlighted = highlightedIds
      ? highlightedIds.has(sourceId) && highlightedIds.has(targetId)
      : true;

    const color = getEdgeTypeColor(d.type);

    // Update path style
    group
      .select(".edge-path")
      .style("stroke", isSelected ? "#3b82f6" : isHovered ? "#60a5fa" : color)
      .style(
        "stroke-width",
        isSelected || isHovered ? d.strokeWidth + 1 : d.strokeWidth,
      )
      .style("stroke-dasharray", getDashArray(d.lineStyle))
      .style("opacity", isHighlighted ? d.opacity : d.opacity * 0.2);

    // Update arrow style
    group
      .select(".edge-arrow")
      .style("stroke", isSelected ? "#3b82f6" : isHovered ? "#60a5fa" : color)
      .style("stroke-width", Math.max(1.5, d.strokeWidth))
      .style("opacity", isHighlighted ? d.opacity : d.opacity * 0.2);

    // Update label visibility
    const shouldShowLabel = showLabels || isHovered || isSelected;
    group
      .select(".edge-label")
      .transition()
      .duration(150)
      .style("opacity", shouldShowLabel ? 1 : 0);

    group
      .select(".edge-label-bg")
      .transition()
      .duration(150)
      .style("opacity", shouldShowLabel ? 0.9 : 0);
  });
}

/**
 * Update edge positions from simulation
 */
export function updateEdgePositions(edgeSelection: EdgeSelection): void {
  edgeSelection.each(function (d) {
    const group = d3.select(this);
    const source = d.source as D3Node;
    const target = d.target as D3Node;

    if (!source || !target) return;

    const sx = source.x ?? 0;
    const sy = source.y ?? 0;
    const tx = target.x ?? 0;
    const ty = target.y ?? 0;

    // Calculate path
    const path = generateEdgePath({ x: sx, y: sy }, { x: tx, y: ty }, 0.15);

    // Update paths
    group.select(".edge-hitarea").attr("d", path);
    group.select(".edge-path").attr("d", path);

    // Calculate arrow position and rotation
    const angle = Math.atan2(ty - sy, tx - sx);
    const arrowDistance = (target.radius || 20) + 8;
    const arrowX = tx - Math.cos(angle) * arrowDistance;
    const arrowY = ty - Math.sin(angle) * arrowDistance;
    const arrowRotation = (angle * 180) / Math.PI;

    group
      .select(".edge-arrow")
      .attr(
        "transform",
        `translate(${arrowX}, ${arrowY}) rotate(${arrowRotation})`,
      );

    // Update label position (midpoint of curve)
    const midX = (sx + tx) / 2;
    const midY = (sy + ty) / 2;
    // Offset label perpendicular to edge
    const offset = 12;
    const labelX = midX - (ty - sy) * 0.1;
    const labelY = midY + (tx - sx) * 0.1;

    group.select(".edge-label").attr("x", labelX).attr("y", labelY);

    // Update label background
    const labelNode = group.select(".edge-label").node() as SVGTextElement;
    if (labelNode) {
      const bbox = labelNode.getBBox();
      group
        .select(".edge-label-bg")
        .attr("x", bbox.x - 4)
        .attr("y", bbox.y - 2)
        .attr("width", bbox.width + 8)
        .attr("height", bbox.height + 4);
    }
  });
}

/**
 * Apply hover behavior to edges
 */
export function applyEdgeHover(
  edgeSelection: EdgeSelection,
  onHoverStart: (edge: D3Link | null) => void,
  onHoverEnd: () => void,
): void {
  edgeSelection
    .on("mouseenter", function (event, d) {
      onHoverStart(d);
    })
    .on("mouseleave", function () {
      onHoverEnd();
    });
}

/**
 * Apply click behavior to edges
 */
export function applyEdgeClick(
  edgeSelection: EdgeSelection,
  onClick: (edge: D3Link, event: MouseEvent) => void,
): void {
  edgeSelection.on("click", function (event: MouseEvent, d) {
    event.stopPropagation();
    onClick(d, event);
  });
}

/**
 * Highlight specific edges
 */
export function highlightEdges(
  edgeSelection: EdgeSelection,
  edgeIds: Set<string>,
): void {
  edgeSelection.each(function (d) {
    const group = d3.select(this);
    const isHighlighted = edgeIds.has(d.id);

    group
      .select(".edge-path")
      .transition()
      .duration(200)
      .style("opacity", isHighlighted ? d.opacity : d.opacity * 0.15);

    group
      .select(".edge-arrow")
      .transition()
      .duration(200)
      .style("opacity", isHighlighted ? d.opacity : d.opacity * 0.15);
  });
}

/**
 * Reset all edge highlights
 */
export function resetEdgeHighlights(edgeSelection: EdgeSelection): void {
  edgeSelection.each(function (d) {
    const group = d3.select(this);

    group
      .select(".edge-path")
      .transition()
      .duration(200)
      .style("opacity", d.opacity);

    group
      .select(".edge-arrow")
      .transition()
      .duration(200)
      .style("opacity", d.opacity);
  });
}

/**
 * Get edges connected to a specific node
 */
export function getConnectedEdgeIds(
  links: D3Link[],
  nodeId: string,
): Set<string> {
  const connectedIds = new Set<string>();

  links.forEach((link) => {
    const sourceId =
      typeof link.source === "string" ? link.source : link.source.id;
    const targetId =
      typeof link.target === "string" ? link.target : link.target.id;

    if (sourceId === nodeId || targetId === nodeId) {
      connectedIds.add(link.id);
    }
  });

  return connectedIds;
}
