/**
 * useGraphSelection Hook
 *
 * Manages graph selection state including nodes, edges, and multi-select
 */

"use client";

import { useCallback, useMemo } from "react";
import { create } from "zustand";
import type {
  D3Node,
  D3Link,
  GraphSelection,
  ContextMenuPosition,
} from "../types";
import { INITIAL_GRAPH_SELECTION } from "../types";

/**
 * Selection store state
 */
interface SelectionStore extends GraphSelection {
  // Context menu
  contextMenu: ContextMenuPosition | null;

  // Actions
  selectNode: (nodeId: string | null) => void;
  selectEdge: (edgeId: string | null) => void;
  hoverNode: (nodeId: string | null) => void;
  hoverEdge: (edgeId: string | null) => void;
  toggleMultiSelect: (nodeId: string) => void;
  addToMultiSelect: (nodeId: string) => void;
  removeFromMultiSelect: (nodeId: string) => void;
  clearMultiSelect: () => void;
  selectMultiple: (nodeIds: string[]) => void;
  openContextMenu: (position: ContextMenuPosition) => void;
  closeContextMenu: () => void;
  clearSelection: () => void;
  reset: () => void;
}

/**
 * Zustand store for selection state
 */
const useSelectionStore = create<SelectionStore>((set, get) => ({
  ...INITIAL_GRAPH_SELECTION,
  contextMenu: null,

  selectNode: (nodeId) =>
    set({
      selectedNodeId: nodeId,
      selectedEdgeId: null, // Clear edge selection when selecting node
    }),

  selectEdge: (edgeId) =>
    set({
      selectedEdgeId: edgeId,
      selectedNodeId: null, // Clear node selection when selecting edge
    }),

  hoverNode: (nodeId) => set({ hoveredNodeId: nodeId }),

  hoverEdge: (edgeId) => set({ hoveredEdgeId: edgeId }),

  toggleMultiSelect: (nodeId) => {
    const { multiSelectedNodeIds } = get();
    const newSet = new Set(multiSelectedNodeIds);
    if (newSet.has(nodeId)) {
      newSet.delete(nodeId);
    } else {
      newSet.add(nodeId);
    }
    set({ multiSelectedNodeIds: newSet });
  },

  addToMultiSelect: (nodeId) => {
    const { multiSelectedNodeIds } = get();
    const newSet = new Set(multiSelectedNodeIds);
    newSet.add(nodeId);
    set({ multiSelectedNodeIds: newSet });
  },

  removeFromMultiSelect: (nodeId) => {
    const { multiSelectedNodeIds } = get();
    const newSet = new Set(multiSelectedNodeIds);
    newSet.delete(nodeId);
    set({ multiSelectedNodeIds: newSet });
  },

  clearMultiSelect: () => set({ multiSelectedNodeIds: new Set() }),

  selectMultiple: (nodeIds) => set({ multiSelectedNodeIds: new Set(nodeIds) }),

  openContextMenu: (position) => set({ contextMenu: position }),

  closeContextMenu: () => set({ contextMenu: null }),

  clearSelection: () =>
    set({
      selectedNodeId: null,
      selectedEdgeId: null,
      multiSelectedNodeIds: new Set(),
      contextMenu: null,
    }),

  reset: () =>
    set({
      ...INITIAL_GRAPH_SELECTION,
      contextMenu: null,
    }),
}));

/**
 * Hook return type
 */
interface UseGraphSelectionReturn {
  // Selection state
  selection: GraphSelection;
  contextMenu: ContextMenuPosition | null;

  // Computed values
  hasSelection: boolean;
  hasMultiSelection: boolean;
  selectedCount: number;

  // Node selection
  selectNode: (nodeId: string | null) => void;
  isNodeSelected: (nodeId: string) => boolean;
  onNodeClick: (node: D3Node, event: MouseEvent) => void;
  onNodeDoubleClick: (node: D3Node, event: MouseEvent) => void;

  // Edge selection
  selectEdge: (edgeId: string | null) => void;
  isEdgeSelected: (edgeId: string) => boolean;
  onEdgeClick: (edge: D3Link, event: MouseEvent) => void;

  // Hover
  hoverNode: (nodeId: string | null) => void;
  hoverEdge: (edgeId: string | null) => void;

  // Multi-select
  toggleMultiSelect: (nodeId: string) => void;
  addToMultiSelect: (nodeId: string) => void;
  removeFromMultiSelect: (nodeId: string) => void;
  clearMultiSelect: () => void;
  selectMultiple: (nodeIds: string[]) => void;
  getMultiSelectedIds: () => string[];

  // Context menu
  openContextMenu: (position: ContextMenuPosition) => void;
  closeContextMenu: () => void;
  onContextMenu: (event: MouseEvent, nodeId?: string, edgeId?: string) => void;

  // General
  clearSelection: () => void;
  reset: () => void;
}

/**
 * Hook for managing graph selection
 */
export function useGraphSelection(): UseGraphSelectionReturn {
  const store = useSelectionStore();

  // Extract selection state
  const selection: GraphSelection = useMemo(
    () => ({
      selectedNodeId: store.selectedNodeId,
      selectedEdgeId: store.selectedEdgeId,
      hoveredNodeId: store.hoveredNodeId,
      hoveredEdgeId: store.hoveredEdgeId,
      multiSelectedNodeIds: store.multiSelectedNodeIds,
    }),
    [
      store.selectedNodeId,
      store.selectedEdgeId,
      store.hoveredNodeId,
      store.hoveredEdgeId,
      store.multiSelectedNodeIds,
    ],
  );

  // Computed values
  const hasSelection = useMemo(
    () => !!store.selectedNodeId || !!store.selectedEdgeId,
    [store.selectedNodeId, store.selectedEdgeId],
  );

  const hasMultiSelection = useMemo(
    () => store.multiSelectedNodeIds.size > 0,
    [store.multiSelectedNodeIds],
  );

  const selectedCount = useMemo(() => {
    let count = store.multiSelectedNodeIds.size;
    if (
      store.selectedNodeId &&
      !store.multiSelectedNodeIds.has(store.selectedNodeId)
    ) {
      count++;
    }
    return count;
  }, [store.selectedNodeId, store.multiSelectedNodeIds]);

  // Node click handler
  const onNodeClick = useCallback(
    (node: D3Node, event: MouseEvent) => {
      if (event.ctrlKey || event.metaKey) {
        // Multi-select with Ctrl/Cmd
        store.toggleMultiSelect(node.id);
      } else if (event.shiftKey) {
        // Add to multi-select with Shift
        store.addToMultiSelect(node.id);
      } else {
        // Single select
        store.clearMultiSelect();
        store.selectNode(node.id);
      }
    },
    [store],
  );

  // Node double-click handler
  const onNodeDoubleClick = useCallback((node: D3Node, event: MouseEvent) => {
    // Double-click could trigger node expansion or navigation
    // This is handled in the component that uses this hook
  }, []);

  // Edge click handler
  const onEdgeClick = useCallback(
    (edge: D3Link, event: MouseEvent) => {
      store.clearMultiSelect();
      store.selectEdge(edge.id);
    },
    [store],
  );

  // Check if node is selected
  const isNodeSelected = useCallback(
    (nodeId: string) =>
      store.selectedNodeId === nodeId || store.multiSelectedNodeIds.has(nodeId),
    [store.selectedNodeId, store.multiSelectedNodeIds],
  );

  // Check if edge is selected
  const isEdgeSelected = useCallback(
    (edgeId: string) => store.selectedEdgeId === edgeId,
    [store.selectedEdgeId],
  );

  // Get multi-selected IDs as array
  const getMultiSelectedIds = useCallback(
    () => Array.from(store.multiSelectedNodeIds),
    [store.multiSelectedNodeIds],
  );

  // Context menu handler
  const onContextMenu = useCallback(
    (event: MouseEvent, nodeId?: string, edgeId?: string) => {
      event.preventDefault();
      store.openContextMenu({
        x: event.clientX,
        y: event.clientY,
        nodeId,
        edgeId,
      });
    },
    [store],
  );

  return {
    // Selection state
    selection,
    contextMenu: store.contextMenu,

    // Computed values
    hasSelection,
    hasMultiSelection,
    selectedCount,

    // Node selection
    selectNode: store.selectNode,
    isNodeSelected,
    onNodeClick,
    onNodeDoubleClick,

    // Edge selection
    selectEdge: store.selectEdge,
    isEdgeSelected,
    onEdgeClick,

    // Hover
    hoverNode: store.hoverNode,
    hoverEdge: store.hoverEdge,

    // Multi-select
    toggleMultiSelect: store.toggleMultiSelect,
    addToMultiSelect: store.addToMultiSelect,
    removeFromMultiSelect: store.removeFromMultiSelect,
    clearMultiSelect: store.clearMultiSelect,
    selectMultiple: store.selectMultiple,
    getMultiSelectedIds,

    // Context menu
    openContextMenu: store.openContextMenu,
    closeContextMenu: store.closeContextMenu,
    onContextMenu,

    // General
    clearSelection: store.clearSelection,
    reset: store.reset,
  };
}

/**
 * Selector hook for specific selection state
 */
export function useSelectedNodeId(): string | null {
  return useSelectionStore((state) => state.selectedNodeId);
}

export function useSelectedEdgeId(): string | null {
  return useSelectionStore((state) => state.selectedEdgeId);
}

export function useHoveredNodeId(): string | null {
  return useSelectionStore((state) => state.hoveredNodeId);
}

export function useHoveredEdgeId(): string | null {
  return useSelectionStore((state) => state.hoveredEdgeId);
}
