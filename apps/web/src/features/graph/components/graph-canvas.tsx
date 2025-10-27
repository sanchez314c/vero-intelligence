/**
 * GraphCanvas Component
 *
 * Main D3 force-directed graph visualization canvas
 */

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import type { ZoomBehavior, ZoomTransform } from "d3";
import { clsx } from "clsx";
import type {
  D3Graph,
  D3Node,
  D3Link,
  GraphSelection,
  GraphRenderOptions,
} from "../types";
import {
  createNodeGroups,
  updateNodes,
  updateNodePositions,
  applyNodeDrag,
  applyNodeHover,
  applyNodeClick,
} from "../lib/node-renderer";
import {
  createEdgeGroups,
  updateEdges,
  updateEdgePositions,
  applyEdgeHover,
  applyEdgeClick,
} from "../lib/edge-renderer";
import {
  createZoomBehavior,
  applyZoom,
  fitToScreen,
  centerOnNode,
  zoomIn,
  zoomOut,
  resetZoom,
} from "../lib/zoom-handler";

/**
 * Props for GraphCanvas
 */
interface GraphCanvasProps {
  graph: D3Graph;
  width: number;
  height: number;
  selection: GraphSelection;
  renderOptions: GraphRenderOptions;
  highlightedNodeIds?: Set<string>;
  simulation: d3.Simulation<D3Node, D3Link> | null;
  onNodeClick: (node: D3Node, event: MouseEvent) => void;
  onNodeDoubleClick: (node: D3Node, event: MouseEvent) => void;
  onNodeHover: (nodeId: string | null) => void;
  onEdgeClick: (edge: D3Link, event: MouseEvent) => void;
  onEdgeHover: (edgeId: string | null) => void;
  onCanvasClick: () => void;
  onContextMenu: (event: MouseEvent, nodeId?: string, edgeId?: string) => void;
  onZoomChange?: (transform: ZoomTransform) => void;
  className?: string;
}

/**
 * Main graph canvas component using D3.js
 */
export function GraphCanvas({
  graph,
  width,
  height,
  selection,
  renderOptions,
  highlightedNodeIds,
  simulation,
  onNodeClick,
  onNodeDoubleClick,
  onNodeHover,
  onEdgeClick,
  onEdgeHover,
  onCanvasClick,
  onContextMenu,
  onZoomChange,
  className,
}: GraphCanvasProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<SVGGElement>(null);
  const zoomRef = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null);

  // Initialize SVG and zoom
  useEffect(() => {
    if (!svgRef.current || !containerRef.current) return;

    const svg = d3.select(svgRef.current);
    const container = d3.select(containerRef.current);

    // Create zoom behavior
    const zoom = createZoomBehavior();
    zoomRef.current = zoom;

    // Apply zoom to SVG
    applyZoom(svg, container, zoom, onZoomChange);

    // Canvas click handler (clear selection)
    svg.on("click", (event: MouseEvent) => {
      if (event.target === svgRef.current) {
        onCanvasClick();
      }
    });

    // Context menu on canvas
    svg.on("contextmenu", (event: MouseEvent) => {
      if (event.target === svgRef.current) {
        event.preventDefault();
        onContextMenu(event);
      }
    });

    return () => {
      svg.on("click", null);
      svg.on("contextmenu", null);
      svg.on(".zoom", null);
    };
  }, [onCanvasClick, onContextMenu, onZoomChange]);

  // Render graph elements
  useEffect(() => {
    if (!containerRef.current || !graph) return;

    const container = d3.select(containerRef.current);

    // Clear previous content
    container.selectAll("*").remove();

    // Create layers
    const edgeLayer = container.append("g").attr("class", "edges-layer");
    const nodeLayer = container.append("g").attr("class", "nodes-layer");

    // Create edges
    const edgeSelection = createEdgeGroups(edgeLayer, graph.links);

    // Create nodes
    const nodeSelection = createNodeGroups(nodeLayer, graph.nodes);

    // Apply interactions to edges
    applyEdgeHover(
      edgeSelection,
      (edge) => onEdgeHover(edge?.id || null),
      () => onEdgeHover(null),
    );
    applyEdgeClick(edgeSelection, onEdgeClick);

    // Apply interactions to nodes
    if (simulation) {
      applyNodeDrag(nodeSelection, simulation);
    }
    applyNodeHover(
      nodeSelection,
      (node) => onNodeHover(node?.id || null),
      () => onNodeHover(null),
    );
    applyNodeClick(nodeSelection, onNodeClick, onNodeDoubleClick);

    // Node context menu
    nodeSelection.on("contextmenu", (event: MouseEvent, d) => {
      event.preventDefault();
      event.stopPropagation();
      onContextMenu(event, d.id);
    });

    // Edge context menu
    edgeSelection.on("contextmenu", (event: MouseEvent, d) => {
      event.preventDefault();
      event.stopPropagation();
      onContextMenu(event, undefined, d.id);
    });
  }, [
    graph,
    simulation,
    onNodeClick,
    onNodeDoubleClick,
    onNodeHover,
    onEdgeClick,
    onEdgeHover,
    onContextMenu,
  ]);

  // Update positions on simulation tick
  useEffect(() => {
    if (!containerRef.current || !simulation || !graph) return;

    const container = d3.select(containerRef.current);

    const tickHandler = () => {
      const nodeSelection = container.selectAll<SVGGElement, D3Node>("g.node");
      const edgeSelection = container.selectAll<SVGGElement, D3Link>("g.edge");

      updateNodePositions(nodeSelection);
      updateEdgePositions(edgeSelection);
    };

    simulation.on("tick", tickHandler);

    return () => {
      simulation.on("tick", null);
    };
  }, [simulation, graph]);

  // Update visual state when selection/options change
  useEffect(() => {
    if (!containerRef.current) return;

    const container = d3.select(containerRef.current);
    const nodeSelection = container.selectAll<SVGGElement, D3Node>("g.node");
    const edgeSelection = container.selectAll<SVGGElement, D3Link>("g.edge");

    updateNodes(nodeSelection, selection, highlightedNodeIds);
    updateEdges(
      edgeSelection,
      selection,
      renderOptions.showEdgeLabels,
      highlightedNodeIds,
    );
  }, [selection, renderOptions, highlightedNodeIds]);

  // Public methods via imperative handle
  const handleFitToScreen = useCallback(() => {
    if (!svgRef.current || !zoomRef.current || !graph) return;
    fitToScreen(
      d3.select(svgRef.current),
      zoomRef.current,
      graph.nodes,
      width,
      height,
    );
  }, [graph, width, height]);

  const handleCenterOnNode = useCallback(
    (nodeId: string) => {
      if (!svgRef.current || !zoomRef.current || !graph) return;
      const node = graph.nodes.find((n) => n.id === nodeId);
      if (node) {
        centerOnNode(
          d3.select(svgRef.current),
          zoomRef.current,
          node,
          width,
          height,
        );
      }
    },
    [graph, width, height],
  );

  const handleZoomIn = useCallback(() => {
    if (!svgRef.current || !zoomRef.current) return;
    zoomIn(d3.select(svgRef.current), zoomRef.current);
  }, []);

  const handleZoomOut = useCallback(() => {
    if (!svgRef.current || !zoomRef.current) return;
    zoomOut(d3.select(svgRef.current), zoomRef.current);
  }, []);

  const handleResetZoom = useCallback(() => {
    if (!svgRef.current || !zoomRef.current) return;
    resetZoom(d3.select(svgRef.current), zoomRef.current);
  }, []);

  // Expose methods to parent via data attribute
  useEffect(() => {
    if (!svgRef.current) return;

    // Store methods on the SVG element for parent access
    (svgRef.current as any).__graphMethods = {
      fitToScreen: handleFitToScreen,
      centerOnNode: handleCenterOnNode,
      zoomIn: handleZoomIn,
      zoomOut: handleZoomOut,
      resetZoom: handleResetZoom,
    };
  }, [
    handleFitToScreen,
    handleCenterOnNode,
    handleZoomIn,
    handleZoomOut,
    handleResetZoom,
  ]);

  return (
    <svg
      ref={svgRef}
      width={width}
      height={height}
      className={clsx(
        "bg-slate-50 dark:bg-slate-900",
        "select-none",
        className,
      )}
      style={{ cursor: "grab" }}
    >
      {/* Definitions for filters and markers */}
      <defs>
        {/* Drop shadow filter */}
        <filter id="drop-shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="2" stdDeviation="3" floodOpacity="0.15" />
        </filter>

        {/* Glow filter */}
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        {/* Arrow marker */}
        <marker
          id="arrow"
          viewBox="0 -5 10 10"
          refX="8"
          refY="0"
          markerWidth="6"
          markerHeight="6"
          orient="auto"
        >
          <path d="M0,-5L10,0L0,5" fill="#64748b" />
        </marker>
      </defs>

      {/* Main container for graph elements (transformed by zoom) */}
      <g ref={containerRef} className="graph-container" />

      {/* Watermark */}
      <text
        x={width - 10}
        y={height - 10}
        textAnchor="end"
        fontSize={10}
        fill="#94a3b8"
        opacity={0.5}
        pointerEvents="none"
      >
        VERO Knowledge Graph
      </text>
    </svg>
  );
}

/**
 * Get graph methods from canvas ref
 */
export function getGraphMethods(svgElement: SVGSVGElement | null) {
  return (svgElement as any)?.__graphMethods || null;
}
