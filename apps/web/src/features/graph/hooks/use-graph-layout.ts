/**
 * useGraphLayout Hook
 *
 * Manages graph layout algorithm and configuration
 */

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { create } from "zustand";
import * as d3 from "d3";
import type { Simulation, ZoomBehavior, ZoomTransform } from "d3";
import type {
  D3Node,
  D3Link,
  D3Graph,
  LayoutAlgorithm,
  ForceConfig,
  GraphFilters,
  GraphRenderOptions,
  GraphViewport,
} from "../types";
import {
  DEFAULT_FORCE_CONFIG,
  DEFAULT_GRAPH_FILTERS,
  DEFAULT_RENDER_OPTIONS,
} from "../types";
import {
  createForceSimulation,
  updateSimulation,
  applyLayout,
  freezeSimulation,
  unfreezeSimulation,
} from "../lib/force-layout";
import {
  filterGraph,
  calculateGraphStats,
  getNeighborIds,
} from "../lib/graph-utils";

/**
 * Layout store state
 */
interface LayoutStore {
  // Layout algorithm
  layout: LayoutAlgorithm;
  setLayout: (layout: LayoutAlgorithm) => void;

  // Force configuration
  forceConfig: ForceConfig;
  setForceConfig: (config: Partial<ForceConfig>) => void;
  resetForceConfig: () => void;

  // Filters
  filters: GraphFilters;
  setFilters: (filters: Partial<GraphFilters>) => void;
  resetFilters: () => void;

  // Render options
  renderOptions: GraphRenderOptions;
  setRenderOptions: (options: Partial<GraphRenderOptions>) => void;

  // Simulation state
  isSimulationRunning: boolean;
  setSimulationRunning: (running: boolean) => void;
}

/**
 * Zustand store for layout state
 */
const useLayoutStore = create<LayoutStore>((set) => ({
  // Layout
  layout: "force",
  setLayout: (layout) => set({ layout }),

  // Force config
  forceConfig: DEFAULT_FORCE_CONFIG,
  setForceConfig: (config) =>
    set((state) => ({
      forceConfig: { ...state.forceConfig, ...config },
    })),
  resetForceConfig: () => set({ forceConfig: DEFAULT_FORCE_CONFIG }),

  // Filters
  filters: DEFAULT_GRAPH_FILTERS,
  setFilters: (filters) =>
    set((state) => ({
      filters: { ...state.filters, ...filters },
    })),
  resetFilters: () => set({ filters: DEFAULT_GRAPH_FILTERS }),

  // Render options
  renderOptions: DEFAULT_RENDER_OPTIONS,
  setRenderOptions: (options) =>
    set((state) => ({
      renderOptions: { ...state.renderOptions, ...options },
    })),

  // Simulation state
  isSimulationRunning: false,
  setSimulationRunning: (running) => set({ isSimulationRunning: running }),
}));

/**
 * Hook return type
 */
interface UseGraphLayoutReturn {
  // Layout
  layout: LayoutAlgorithm;
  setLayout: (layout: LayoutAlgorithm) => void;

  // Force configuration
  forceConfig: ForceConfig;
  setForceConfig: (config: Partial<ForceConfig>) => void;
  resetForceConfig: () => void;

  // Filters
  filters: GraphFilters;
  setFilters: (filters: Partial<GraphFilters>) => void;
  resetFilters: () => void;
  toggleNodeType: (type: D3Node["type"]) => void;

  // Render options
  renderOptions: GraphRenderOptions;
  setRenderOptions: (options: Partial<GraphRenderOptions>) => void;
  toggleLabels: () => void;
  toggleEdgeLabels: () => void;
  togglePhysics: () => void;

  // Simulation
  simulation: Simulation<D3Node, D3Link> | null;
  isSimulationRunning: boolean;
  startSimulation: () => void;
  stopSimulation: () => void;
  restartSimulation: () => void;
  reheatSimulation: () => void;

  // Filtered data
  filteredGraph: D3Graph | null;
  highlightedNodeIds: Set<string>;

  // Viewport
  viewport: GraphViewport;
  setViewport: (viewport: GraphViewport) => void;

  // Stats
  stats: ReturnType<typeof calculateGraphStats> | null;

  // Initialize
  initializeSimulation: (
    nodes: D3Node[],
    links: D3Link[],
    width: number,
    height: number,
  ) => Simulation<D3Node, D3Link>;
}

/**
 * Props for the layout hook
 */
interface UseGraphLayoutProps {
  graph: D3Graph | undefined;
  width: number;
  height: number;
  selectedNodeId?: string | null;
  onTick?: () => void;
}

/**
 * Main layout hook
 */
export function useGraphLayout({
  graph,
  width,
  height,
  selectedNodeId,
  onTick,
}: UseGraphLayoutProps): UseGraphLayoutReturn {
  const store = useLayoutStore();
  const simulationRef = useRef<Simulation<D3Node, D3Link> | null>(null);

  // Viewport state
  const [viewport, setViewport] = useState<GraphViewport>({
    width,
    height,
    x: 0,
    y: 0,
    scale: 1,
  });

  // Filtered graph based on current filters
  const [filteredGraph, setFilteredGraph] = useState<D3Graph | null>(null);

  // Highlighted nodes (neighbors of selected node)
  const [highlightedNodeIds, setHighlightedNodeIds] = useState<Set<string>>(
    new Set(),
  );

  // Apply filters when graph or filters change
  useEffect(() => {
    if (!graph) {
      setFilteredGraph(null);
      return;
    }

    const filtered = filterGraph(graph, store.filters);
    setFilteredGraph(filtered);
  }, [graph, store.filters]);

  // Update highlighted nodes when selection changes
  useEffect(() => {
    if (!filteredGraph || !selectedNodeId) {
      setHighlightedNodeIds(new Set());
      return;
    }

    if (store.renderOptions.highlightNeighbors) {
      const neighbors = getNeighborIds(filteredGraph, selectedNodeId);
      neighbors.add(selectedNodeId);
      setHighlightedNodeIds(neighbors);
    } else {
      setHighlightedNodeIds(new Set([selectedNodeId]));
    }
  }, [filteredGraph, selectedNodeId, store.renderOptions.highlightNeighbors]);

  // Initialize force simulation
  const initializeSimulation = useCallback(
    (
      nodes: D3Node[],
      links: D3Link[],
      w: number,
      h: number,
    ): Simulation<D3Node, D3Link> => {
      // Stop existing simulation
      if (simulationRef.current) {
        simulationRef.current.stop();
      }

      // Create new simulation
      const simulation = createForceSimulation(
        nodes,
        links,
        w,
        h,
        store.forceConfig,
      );

      // Set up tick handler
      simulation.on("tick", () => {
        onTick?.();
      });

      simulation.on("end", () => {
        store.setSimulationRunning(false);
      });

      simulationRef.current = simulation;
      store.setSimulationRunning(true);

      return simulation;
    },
    [store.forceConfig, onTick],
  );

  // Apply layout when layout type changes
  useEffect(() => {
    if (!filteredGraph || !simulationRef.current) return;

    if (store.layout === "force") {
      // For force layout, clear fixed positions and restart
      unfreezeSimulation(simulationRef.current, filteredGraph.nodes);
    } else {
      // Apply static layout
      const layoutedNodes = applyLayout(
        filteredGraph.nodes,
        filteredGraph.links,
        store.layout,
        width,
        height,
        selectedNodeId || undefined,
      );

      // Update nodes with new positions
      layoutedNodes.forEach((node, i) => {
        filteredGraph.nodes[i].x = node.x;
        filteredGraph.nodes[i].y = node.y;
        filteredGraph.nodes[i].fx = node.fx;
        filteredGraph.nodes[i].fy = node.fy;
      });

      // Stop simulation for static layouts
      freezeSimulation(simulationRef.current, filteredGraph.nodes);
      onTick?.();
    }
  }, [store.layout, filteredGraph, width, height, selectedNodeId]);

  // Update simulation when force config changes
  useEffect(() => {
    if (!simulationRef.current || !filteredGraph || store.layout !== "force")
      return;

    updateSimulation(
      simulationRef.current,
      filteredGraph.nodes,
      filteredGraph.links,
      store.forceConfig,
    );
  }, [store.forceConfig, filteredGraph, store.layout]);

  // Simulation controls
  const startSimulation = useCallback(() => {
    if (simulationRef.current) {
      simulationRef.current.alpha(0.3).restart();
      store.setSimulationRunning(true);
    }
  }, [store]);

  const stopSimulation = useCallback(() => {
    if (simulationRef.current) {
      simulationRef.current.stop();
      store.setSimulationRunning(false);
    }
  }, [store]);

  const restartSimulation = useCallback(() => {
    if (simulationRef.current) {
      simulationRef.current.alpha(1).restart();
      store.setSimulationRunning(true);
    }
  }, [store]);

  const reheatSimulation = useCallback(() => {
    if (simulationRef.current) {
      simulationRef.current.alpha(0.5).restart();
      store.setSimulationRunning(true);
    }
  }, [store]);

  // Toggle node type in filters
  const toggleNodeType = useCallback(
    (type: D3Node["type"]) => {
      const currentTypes = store.filters.nodeTypes;
      const newTypes = currentTypes.includes(type)
        ? currentTypes.filter((t) => t !== type)
        : [...currentTypes, type];
      store.setFilters({ nodeTypes: newTypes });
    },
    [store],
  );

  // Toggle render options
  const toggleLabels = useCallback(() => {
    store.setRenderOptions({ showLabels: !store.renderOptions.showLabels });
  }, [store]);

  const toggleEdgeLabels = useCallback(() => {
    store.setRenderOptions({
      showEdgeLabels: !store.renderOptions.showEdgeLabels,
    });
  }, [store]);

  const togglePhysics = useCallback(() => {
    const newValue = !store.renderOptions.enablePhysics;
    store.setRenderOptions({ enablePhysics: newValue });

    if (simulationRef.current && filteredGraph) {
      if (newValue) {
        unfreezeSimulation(simulationRef.current, filteredGraph.nodes);
      } else {
        freezeSimulation(simulationRef.current, filteredGraph.nodes);
      }
    }
  }, [store, filteredGraph]);

  // Calculate stats
  const stats = filteredGraph ? calculateGraphStats(filteredGraph) : null;

  // Clean up simulation on unmount
  useEffect(() => {
    return () => {
      if (simulationRef.current) {
        simulationRef.current.stop();
      }
    };
  }, []);

  return {
    // Layout
    layout: store.layout,
    setLayout: store.setLayout,

    // Force configuration
    forceConfig: store.forceConfig,
    setForceConfig: store.setForceConfig,
    resetForceConfig: store.resetForceConfig,

    // Filters
    filters: store.filters,
    setFilters: store.setFilters,
    resetFilters: store.resetFilters,
    toggleNodeType,

    // Render options
    renderOptions: store.renderOptions,
    setRenderOptions: store.setRenderOptions,
    toggleLabels,
    toggleEdgeLabels,
    togglePhysics,

    // Simulation
    simulation: simulationRef.current,
    isSimulationRunning: store.isSimulationRunning,
    startSimulation,
    stopSimulation,
    restartSimulation,
    reheatSimulation,

    // Filtered data
    filteredGraph,
    highlightedNodeIds,

    // Viewport
    viewport,
    setViewport,

    // Stats
    stats,

    // Initialize
    initializeSimulation,
  };
}

/**
 * Selector hooks for specific layout state
 */
export function useLayout(): LayoutAlgorithm {
  return useLayoutStore((state) => state.layout);
}

export function useFilters(): GraphFilters {
  return useLayoutStore((state) => state.filters);
}

export function useRenderOptions(): GraphRenderOptions {
  return useLayoutStore((state) => state.renderOptions);
}
