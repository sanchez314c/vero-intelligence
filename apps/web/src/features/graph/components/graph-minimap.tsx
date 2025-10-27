/**
 * GraphMinimap Component
 *
 * Overview minimap showing entire graph with viewport indicator
 */

"use client";

import { useCallback, useEffect, useRef } from "react";
import * as d3 from "d3";
import { clsx } from "clsx";
import type { D3Graph, D3Node, MinimapViewport } from "../types";
import { calculateGraphBounds } from "../lib/graph-utils";
import { NODE_COLORS } from "../types";

/**
 * Props for GraphMinimap
 */
interface GraphMinimapProps {
  graph: D3Graph;
  viewport: MinimapViewport;
  canvasWidth: number;
  canvasHeight: number;
  onNavigate: (x: number, y: number) => void;
  className?: string;
}

/**
 * Minimap dimensions
 */
const MINIMAP_WIDTH = 200;
const MINIMAP_HEIGHT = 150;
const MINIMAP_PADDING = 10;

/**
 * Graph minimap component
 */
export function GraphMinimap({
  graph,
  viewport,
  canvasWidth,
  canvasHeight,
  onNavigate,
  className,
}: GraphMinimapProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const graphBoundsRef = useRef(calculateGraphBounds(graph.nodes));

  // Update graph bounds when graph changes
  useEffect(() => {
    graphBoundsRef.current = calculateGraphBounds(graph.nodes);
  }, [graph.nodes]);

  // Render minimap content
  useEffect(() => {
    if (!svgRef.current || !graph) return;

    const svg = d3.select(svgRef.current);
    const bounds = graphBoundsRef.current;

    // Calculate scale to fit graph in minimap
    const scaleX =
      (MINIMAP_WIDTH - MINIMAP_PADDING * 2) / (bounds.width || canvasWidth);
    const scaleY =
      (MINIMAP_HEIGHT - MINIMAP_PADDING * 2) / (bounds.height || canvasHeight);
    const scale = Math.min(scaleX, scaleY, 1);

    // Calculate offset to center graph
    const offsetX =
      MINIMAP_PADDING +
      (MINIMAP_WIDTH -
        MINIMAP_PADDING * 2 -
        (bounds.width || canvasWidth) * scale) /
        2;
    const offsetY =
      MINIMAP_PADDING +
      (MINIMAP_HEIGHT -
        MINIMAP_PADDING * 2 -
        (bounds.height || canvasHeight) * scale) /
        2;

    // Clear previous content
    svg.select(".minimap-content").remove();

    // Create content group
    const content = svg
      .append("g")
      .attr("class", "minimap-content")
      .attr("transform", `translate(${offsetX}, ${offsetY}) scale(${scale})`);

    // Draw edges
    content
      .selectAll("line")
      .data(graph.links)
      .join("line")
      .attr("x1", (d) => {
        const source = d.source as D3Node;
        return (source.x ?? 0) - bounds.minX;
      })
      .attr("y1", (d) => {
        const source = d.source as D3Node;
        return (source.y ?? 0) - bounds.minY;
      })
      .attr("x2", (d) => {
        const target = d.target as D3Node;
        return (target.x ?? 0) - bounds.minX;
      })
      .attr("y2", (d) => {
        const target = d.target as D3Node;
        return (target.y ?? 0) - bounds.minY;
      })
      .attr("stroke", "#94a3b8")
      .attr("stroke-width", 0.5)
      .attr("opacity", 0.5);

    // Draw nodes
    content
      .selectAll("circle")
      .data(graph.nodes)
      .join("circle")
      .attr("cx", (d) => (d.x ?? 0) - bounds.minX)
      .attr("cy", (d) => (d.y ?? 0) - bounds.minY)
      .attr("r", 3)
      .attr("fill", (d) => NODE_COLORS[d.type])
      .attr("opacity", 0.8);
  }, [graph, canvasWidth, canvasHeight]);

  // Handle click to navigate
  const handleClick = useCallback(
    (event: React.MouseEvent<SVGSVGElement>) => {
      const svg = svgRef.current;
      if (!svg) return;

      const rect = svg.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;

      onNavigate(x, y);
    },
    [onNavigate],
  );

  // Calculate viewport rectangle position
  const bounds = graphBoundsRef.current;
  const scaleX =
    (MINIMAP_WIDTH - MINIMAP_PADDING * 2) / (bounds.width || canvasWidth);
  const scaleY =
    (MINIMAP_HEIGHT - MINIMAP_PADDING * 2) / (bounds.height || canvasHeight);
  const scale = Math.min(scaleX, scaleY, 1);
  const offsetX =
    MINIMAP_PADDING +
    (MINIMAP_WIDTH -
      MINIMAP_PADDING * 2 -
      (bounds.width || canvasWidth) * scale) /
      2;
  const offsetY =
    MINIMAP_PADDING +
    (MINIMAP_HEIGHT -
      MINIMAP_PADDING * 2 -
      (bounds.height || canvasHeight) * scale) /
      2;

  return (
    <div
      className={clsx(
        "bg-white dark:bg-slate-800",
        "border border-slate-200 dark:border-slate-700",
        "rounded-lg shadow-sm",
        "overflow-hidden",
        className,
      )}
    >
      <svg
        ref={svgRef}
        width={MINIMAP_WIDTH}
        height={MINIMAP_HEIGHT}
        className="cursor-crosshair"
        onClick={handleClick}
      >
        {/* Background */}
        <rect
          width={MINIMAP_WIDTH}
          height={MINIMAP_HEIGHT}
          fill="#f8fafc"
          className="dark:fill-slate-900"
        />

        {/* Viewport indicator */}
        <rect
          x={offsetX + viewport.x}
          y={offsetY + viewport.y}
          width={Math.max(viewport.width, 10)}
          height={Math.max(viewport.height, 8)}
          fill="rgba(59, 130, 246, 0.1)"
          stroke="#3b82f6"
          strokeWidth={1.5}
          rx={2}
          className="pointer-events-none"
        />

        {/* Border */}
        <rect
          x={0.5}
          y={0.5}
          width={MINIMAP_WIDTH - 1}
          height={MINIMAP_HEIGHT - 1}
          fill="none"
          stroke="#e2e8f0"
          className="dark:stroke-slate-700"
        />
      </svg>

      {/* Label */}
      <div className="px-2 py-1 text-xs text-center text-slate-500 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700">
        Overview
      </div>
    </div>
  );
}
