/**
 * Zoom Handler
 *
 * D3 zoom and pan behavior management for the graph canvas
 */

import * as d3 from "d3";
import type { Selection, ZoomBehavior, ZoomTransform } from "d3";
import type { D3Node, GraphViewport, MinimapViewport } from "../types";
import { calculateGraphBounds } from "./graph-utils";

/**
 * Zoom configuration options
 */
export interface ZoomConfig {
  minScale: number;
  maxScale: number;
  translateExtent?: [[number, number], [number, number]];
  scaleExtent?: [number, number];
  duration: number;
}

/**
 * Default zoom configuration
 */
export const DEFAULT_ZOOM_CONFIG: ZoomConfig = {
  minScale: 0.1,
  maxScale: 4,
  duration: 300,
};

/**
 * Create zoom behavior for SVG canvas
 */
export function createZoomBehavior(
  config: ZoomConfig = DEFAULT_ZOOM_CONFIG,
): ZoomBehavior<SVGSVGElement, unknown> {
  return d3
    .zoom<SVGSVGElement, unknown>()
    .scaleExtent([config.minScale, config.maxScale])
    .filter((event) => {
      // Allow zoom on wheel and double-click
      // Prevent zoom on drag (that's for node dragging)
      if (event.type === "wheel") return true;
      if (event.type === "dblclick") return false; // Let double-click be for node expansion
      if (event.type === "mousedown" || event.type === "touchstart") {
        // Only pan with button 0 (left click) on empty space
        return event.button === 0;
      }
      return true;
    });
}

/**
 * Apply zoom behavior to SVG element
 */
export function applyZoom(
  svg: Selection<SVGSVGElement, unknown, null, undefined>,
  container: Selection<SVGGElement, unknown, null, undefined>,
  zoom: ZoomBehavior<SVGSVGElement, unknown>,
  onZoom?: (transform: ZoomTransform) => void,
): void {
  zoom.on("zoom", (event) => {
    container.attr("transform", event.transform.toString());
    onZoom?.(event.transform);
  });

  svg.call(zoom);

  // Disable double-click zoom (we use it for node expansion)
  svg.on("dblclick.zoom", null);
}

/**
 * Get current zoom transform
 */
export function getCurrentTransform(
  svg: Selection<SVGSVGElement, unknown, null, undefined>,
): ZoomTransform {
  return d3.zoomTransform(svg.node()!);
}

/**
 * Set zoom transform with animation
 */
export function setTransform(
  svg: Selection<SVGSVGElement, unknown, null, undefined>,
  zoom: ZoomBehavior<SVGSVGElement, unknown>,
  transform: ZoomTransform,
  duration = 300,
): void {
  svg.transition().duration(duration).call(zoom.transform, transform);
}

/**
 * Zoom to specific scale
 */
export function zoomTo(
  svg: Selection<SVGSVGElement, unknown, null, undefined>,
  zoom: ZoomBehavior<SVGSVGElement, unknown>,
  scale: number,
  duration = 300,
): void {
  svg.transition().duration(duration).call(zoom.scaleTo, scale);
}

/**
 * Zoom in by a factor
 */
export function zoomIn(
  svg: Selection<SVGSVGElement, unknown, null, undefined>,
  zoom: ZoomBehavior<SVGSVGElement, unknown>,
  factor = 1.3,
  duration = 200,
): void {
  svg.transition().duration(duration).call(zoom.scaleBy, factor);
}

/**
 * Zoom out by a factor
 */
export function zoomOut(
  svg: Selection<SVGSVGElement, unknown, null, undefined>,
  zoom: ZoomBehavior<SVGSVGElement, unknown>,
  factor = 1.3,
  duration = 200,
): void {
  svg
    .transition()
    .duration(duration)
    .call(zoom.scaleBy, 1 / factor);
}

/**
 * Reset zoom to identity (1:1 scale, no translation)
 */
export function resetZoom(
  svg: Selection<SVGSVGElement, unknown, null, undefined>,
  zoom: ZoomBehavior<SVGSVGElement, unknown>,
  duration = 300,
): void {
  svg.transition().duration(duration).call(zoom.transform, d3.zoomIdentity);
}

/**
 * Fit graph to viewport with padding
 */
export function fitToScreen(
  svg: Selection<SVGSVGElement, unknown, null, undefined>,
  zoom: ZoomBehavior<SVGSVGElement, unknown>,
  nodes: D3Node[],
  width: number,
  height: number,
  padding = 50,
  duration = 500,
): void {
  if (nodes.length === 0) {
    resetZoom(svg, zoom, duration);
    return;
  }

  const bounds = calculateGraphBounds(nodes);

  if (bounds.width === 0 || bounds.height === 0) {
    // Single node or all nodes at same position
    const centerX = width / 2 - (bounds.centerX || 0);
    const centerY = height / 2 - (bounds.centerY || 0);
    const transform = d3.zoomIdentity.translate(centerX, centerY);
    svg.transition().duration(duration).call(zoom.transform, transform);
    return;
  }

  // Calculate scale to fit
  const scaleX = (width - padding * 2) / bounds.width;
  const scaleY = (height - padding * 2) / bounds.height;
  const scale = Math.min(scaleX, scaleY, 2); // Don't zoom in too much

  // Calculate translation to center
  const translateX = width / 2 - bounds.centerX * scale;
  const translateY = height / 2 - bounds.centerY * scale;

  const transform = d3.zoomIdentity
    .translate(translateX, translateY)
    .scale(scale);
  svg.transition().duration(duration).call(zoom.transform, transform);
}

/**
 * Center view on specific node
 */
export function centerOnNode(
  svg: Selection<SVGSVGElement, unknown, null, undefined>,
  zoom: ZoomBehavior<SVGSVGElement, unknown>,
  node: D3Node,
  width: number,
  height: number,
  scale?: number,
  duration = 500,
): void {
  const nodeX = node.x ?? 0;
  const nodeY = node.y ?? 0;

  const currentTransform = getCurrentTransform(svg);
  const targetScale = scale ?? currentTransform.k;

  const translateX = width / 2 - nodeX * targetScale;
  const translateY = height / 2 - nodeY * targetScale;

  const transform = d3.zoomIdentity
    .translate(translateX, translateY)
    .scale(targetScale);
  svg.transition().duration(duration).call(zoom.transform, transform);
}

/**
 * Center view on multiple nodes
 */
export function centerOnNodes(
  svg: Selection<SVGSVGElement, unknown, null, undefined>,
  zoom: ZoomBehavior<SVGSVGElement, unknown>,
  nodes: D3Node[],
  width: number,
  height: number,
  padding = 50,
  duration = 500,
): void {
  if (nodes.length === 0) return;
  if (nodes.length === 1) {
    centerOnNode(svg, zoom, nodes[0], width, height, undefined, duration);
    return;
  }

  // Calculate bounding box of selected nodes
  let minX = Infinity,
    maxX = -Infinity;
  let minY = Infinity,
    maxY = -Infinity;

  nodes.forEach((node) => {
    const x = node.x ?? 0;
    const y = node.y ?? 0;
    const r = node.radius;

    minX = Math.min(minX, x - r);
    maxX = Math.max(maxX, x + r);
    minY = Math.min(minY, y - r);
    maxY = Math.max(maxY, y + r);
  });

  const boundsWidth = maxX - minX;
  const boundsHeight = maxY - minY;
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;

  // Calculate scale
  const scaleX = (width - padding * 2) / boundsWidth;
  const scaleY = (height - padding * 2) / boundsHeight;
  const scale = Math.min(scaleX, scaleY, 2);

  const translateX = width / 2 - centerX * scale;
  const translateY = height / 2 - centerY * scale;

  const transform = d3.zoomIdentity
    .translate(translateX, translateY)
    .scale(scale);
  svg.transition().duration(duration).call(zoom.transform, transform);
}

/**
 * Calculate viewport for current zoom state
 */
export function calculateViewport(
  transform: ZoomTransform,
  width: number,
  height: number,
): GraphViewport {
  return {
    width: width / transform.k,
    height: height / transform.k,
    x: -transform.x / transform.k,
    y: -transform.y / transform.k,
    scale: transform.k,
  };
}

/**
 * Calculate minimap viewport rectangle
 */
export function calculateMinimapViewport(
  transform: ZoomTransform,
  canvasWidth: number,
  canvasHeight: number,
  minimapWidth: number,
  minimapHeight: number,
  graphBounds: ReturnType<typeof calculateGraphBounds>,
): MinimapViewport {
  // Calculate visible area in graph coordinates
  const visibleX = -transform.x / transform.k;
  const visibleY = -transform.y / transform.k;
  const visibleWidth = canvasWidth / transform.k;
  const visibleHeight = canvasHeight / transform.k;

  // Scale to minimap coordinates
  const scaleX = minimapWidth / (graphBounds.width || canvasWidth);
  const scaleY = minimapHeight / (graphBounds.height || canvasHeight);
  const scale = Math.min(scaleX, scaleY);

  const offsetX =
    (minimapWidth - (graphBounds.width || canvasWidth) * scale) / 2;
  const offsetY =
    (minimapHeight - (graphBounds.height || canvasHeight) * scale) / 2;

  return {
    x: offsetX + (visibleX - graphBounds.minX) * scale,
    y: offsetY + (visibleY - graphBounds.minY) * scale,
    width: visibleWidth * scale,
    height: visibleHeight * scale,
  };
}

/**
 * Handle minimap click to navigate
 */
export function navigateFromMinimap(
  svg: Selection<SVGSVGElement, unknown, null, undefined>,
  zoom: ZoomBehavior<SVGSVGElement, unknown>,
  clickX: number,
  clickY: number,
  canvasWidth: number,
  canvasHeight: number,
  minimapWidth: number,
  minimapHeight: number,
  graphBounds: ReturnType<typeof calculateGraphBounds>,
  duration = 200,
): void {
  // Convert minimap coordinates to graph coordinates
  const scaleX = minimapWidth / (graphBounds.width || canvasWidth);
  const scaleY = minimapHeight / (graphBounds.height || canvasHeight);
  const scale = Math.min(scaleX, scaleY);

  const offsetX =
    (minimapWidth - (graphBounds.width || canvasWidth) * scale) / 2;
  const offsetY =
    (minimapHeight - (graphBounds.height || canvasHeight) * scale) / 2;

  const graphX = graphBounds.minX + (clickX - offsetX) / scale;
  const graphY = graphBounds.minY + (clickY - offsetY) / scale;

  // Get current scale
  const currentTransform = getCurrentTransform(svg);

  // Calculate new translation to center on clicked point
  const translateX = canvasWidth / 2 - graphX * currentTransform.k;
  const translateY = canvasHeight / 2 - graphY * currentTransform.k;

  const transform = d3.zoomIdentity
    .translate(translateX, translateY)
    .scale(currentTransform.k);

  svg.transition().duration(duration).call(zoom.transform, transform);
}
