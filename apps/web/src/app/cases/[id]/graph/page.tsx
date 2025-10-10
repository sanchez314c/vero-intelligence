/**
 * Case Knowledge Graph Page
 *
 * Interactive D3 force-directed graph visualization for case entities
 */

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { clsx } from "clsx";

// Graph components
import {
  GraphCanvas,
  GraphControls,
  GraphMinimap,
  NodeDetailPanel,
  EdgeDetailPanel,
  GraphLegend,
  GraphSearch,
  GraphToolbar,
  getGraphMethods,
} from "@/features/graph/components";

// Graph hooks
import {
  useGraph,
  useGraphMock,
  useGraphSelection,
  useGraphLayout,
} from "@/features/graph/hooks";

// Graph utilities
import { calculateGraphBounds } from "@/features/graph/lib/graph-utils";
import { calculateMinimapViewport } from "@/features/graph/lib/zoom-handler";

// Types
import type { D3Node, D3Link, MinimapViewport } from "@/features/graph/types";

/**
 * Use mock data in development
 */
const USE_MOCK = process.env.NODE_ENV === "development";

/**
 * Case Graph Page Component
 */
export default function CaseGraphPage() {
  const params = useParams();
  const caseId = params.id as string;

  // Refs
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<SVGSVGElement>(null);

  // State
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [minimapViewport, setMinimapViewport] = useState<MinimapViewport>({
    x: 0,
    y: 0,
    width: 100,
    height: 75,
  });

  // Fetch graph data
  const graphData = USE_MOCK
    ? useGraphMock(caseId)
    : useGraph({ caseId, enabled: true });

  const { graph, isLoading, isError, error, refetch } = graphData;

  // Selection management
  const {
    selection,
    contextMenu,
    onNodeClick,
    onNodeDoubleClick,
    onEdgeClick,
    hoverNode,
    hoverEdge,
    clearSelection,
    closeContextMenu,
    onContextMenu,
  } = useGraphSelection();

  // Layout management
  const layoutManager = useGraphLayout({
    graph,
    width: dimensions.width,
    height: dimensions.height,
    selectedNodeId: selection.selectedNodeId,
    onTick: () => {
      // Force re-render on simulation tick
      if (canvasRef.current) {
        canvasRef.current.dispatchEvent(new Event("tick"));
      }
    },
  });

  const {
    layout,
    setLayout,
    filters,
    setFilters,
    resetFilters,
    renderOptions,
    setRenderOptions,
    filteredGraph,
    highlightedNodeIds,
    stats,
    simulation,
    isSimulationRunning,
    startSimulation,
    stopSimulation,
    restartSimulation,
    initializeSimulation,
  } = layoutManager;

  // Initialize simulation when graph loads
  useEffect(() => {
    if (filteredGraph && dimensions.width > 0 && dimensions.height > 0) {
      initializeSimulation(
        filteredGraph.nodes,
        filteredGraph.links,
        dimensions.width,
        dimensions.height,
      );
    }
  }, [filteredGraph, dimensions, initializeSimulation]);

  // Update dimensions on resize
  useEffect(() => {
    const updateDimensions = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        setDimensions({
          width: rect.width,
          height: rect.height,
        });
      }
    };

    updateDimensions();
    window.addEventListener("resize", updateDimensions);

    return () => window.removeEventListener("resize", updateDimensions);
  }, [isFullscreen]);

  // Handle zoom changes for minimap
  const handleZoomChange = useCallback(
    (transform: d3.ZoomTransform) => {
      if (!filteredGraph) return;

      const bounds = calculateGraphBounds(filteredGraph.nodes);
      const viewport = calculateMinimapViewport(
        transform,
        dimensions.width,
        dimensions.height,
        200,
        150,
        bounds,
      );
      setMinimapViewport(viewport);
    },
    [filteredGraph, dimensions],
  );

  // Handle minimap navigation
  const handleMinimapNavigate = useCallback(
    (x: number, y: number) => {
      const methods = getGraphMethods(canvasRef.current);
      if (methods && filteredGraph) {
        // This would need more complex conversion - simplified for now
        methods.fitToScreen();
      }
    },
    [filteredGraph],
  );

  // Get selected node/edge data
  const selectedNode = selection.selectedNodeId
    ? filteredGraph?.nodes.find((n) => n.id === selection.selectedNodeId) ||
      null
    : null;

  const selectedEdge = selection.selectedEdgeId
    ? filteredGraph?.links.find((e) => e.id === selection.selectedEdgeId) ||
      null
    : null;

  // Get connected edges for selected node
  const connectedEdges = selectedNode
    ? filteredGraph?.links.filter((e) => {
        const sourceId = typeof e.source === "string" ? e.source : e.source.id;
        const targetId = typeof e.target === "string" ? e.target : e.target.id;
        return sourceId === selectedNode.id || targetId === selectedNode.id;
      }) || []
    : [];

  // Canvas methods
  const handleFitToScreen = useCallback(() => {
    const methods = getGraphMethods(canvasRef.current);
    methods?.fitToScreen();
  }, []);

  const handleZoomIn = useCallback(() => {
    const methods = getGraphMethods(canvasRef.current);
    methods?.zoomIn();
  }, []);

  const handleZoomOut = useCallback(() => {
    const methods = getGraphMethods(canvasRef.current);
    methods?.zoomOut();
  }, []);

  const handleResetZoom = useCallback(() => {
    const methods = getGraphMethods(canvasRef.current);
    methods?.resetZoom();
  }, []);

  const handleCenterOnNode = useCallback((nodeId: string) => {
    const methods = getGraphMethods(canvasRef.current);
    methods?.centerOnNode(nodeId);
  }, []);

  // Toolbar actions
  const handleToggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      document.exitFullscreen();
      setIsFullscreen(false);
    } else {
      containerRef.current?.requestFullscreen();
      setIsFullscreen(true);
    }
  }, []);

  const handleExport = useCallback(() => {
    // Export graph as JSON
    if (filteredGraph) {
      const dataStr = JSON.stringify(filteredGraph, null, 2);
      const blob = new Blob([dataStr], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `case-${caseId}-graph.json`;
      a.click();
      URL.revokeObjectURL(url);
    }
  }, [filteredGraph, caseId]);

  // Error state
  if (isError) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center p-8">
          <div className="text-red-500 text-lg font-medium mb-2">
            Failed to load graph
          </div>
          <p className="text-slate-500 mb-4">{error?.message}</p>
          <button
            onClick={() => refetch()}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={clsx(
        "flex flex-col h-full",
        "bg-slate-100 dark:bg-slate-900",
        isFullscreen && "fixed inset-0 z-50",
      )}
    >
      {/* Toolbar */}
      <GraphToolbar
        title="Knowledge Graph"
        stats={stats}
        onRefresh={refetch}
        onExport={handleExport}
        onAddNode={() => {
          /* TODO: Open add node modal */
        }}
        onAddEdge={() => {
          /* TODO: Open add edge modal */
        }}
        onToggleFullscreen={handleToggleFullscreen}
        isFullscreen={isFullscreen}
        isLoading={isLoading}
      />

      {/* Main content area */}
      <div className="flex-1 flex relative overflow-hidden">
        {/* Left sidebar - Controls */}
        <aside className="w-64 flex-shrink-0 p-4 overflow-y-auto border-r border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
          {/* Search */}
          {filteredGraph && (
            <div className="mb-4">
              <GraphSearch
                graph={filteredGraph}
                onSelectNode={(nodeId) => {
                  clearSelection();
                  onNodeClick(
                    filteredGraph.nodes.find((n) => n.id === nodeId)!,
                    {} as MouseEvent,
                  );
                }}
                onCenterOnNode={handleCenterOnNode}
              />
            </div>
          )}

          {/* Controls */}
          <GraphControls
            layout={layout}
            onLayoutChange={setLayout}
            filters={filters}
            onFiltersChange={setFilters}
            onResetFilters={resetFilters}
            renderOptions={renderOptions}
            onRenderOptionsChange={setRenderOptions}
            onZoomIn={handleZoomIn}
            onZoomOut={handleZoomOut}
            onFitToScreen={handleFitToScreen}
            onResetZoom={handleResetZoom}
            isSimulationRunning={isSimulationRunning}
            onToggleSimulation={() =>
              isSimulationRunning ? stopSimulation() : startSimulation()
            }
            onRestartSimulation={restartSimulation}
          />

          {/* Legend */}
          <div className="mt-4">
            <GraphLegend
              activeTypes={filters.nodeTypes}
              onToggleType={(type) => {
                const currentTypes = filters.nodeTypes;
                const newTypes = currentTypes.includes(type)
                  ? currentTypes.filter((t) => t !== type)
                  : [...currentTypes, type];
                setFilters({ nodeTypes: newTypes });
              }}
            />
          </div>
        </aside>

        {/* Canvas area */}
        <main className="flex-1 relative">
          {/* Loading overlay */}
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/50 dark:bg-slate-900/50 z-10">
              <div className="flex flex-col items-center gap-4">
                <div className="animate-spin h-12 w-12 border-4 border-blue-500 border-t-transparent rounded-full" />
                <span className="text-slate-600 dark:text-slate-400">
                  Loading knowledge graph...
                </span>
              </div>
            </div>
          )}

          {/* Graph canvas */}
          {filteredGraph && (
            <GraphCanvas
              graph={filteredGraph}
              width={dimensions.width - 320} // Account for sidebar
              height={dimensions.height - 60} // Account for toolbar
              selection={selection}
              renderOptions={renderOptions}
              highlightedNodeIds={
                selection.selectedNodeId ? highlightedNodeIds : undefined
              }
              simulation={simulation}
              onNodeClick={(node, event) => onNodeClick(node, event)}
              onNodeDoubleClick={(node, event) => {
                onNodeDoubleClick(node, event);
                handleCenterOnNode(node.id);
              }}
              onNodeHover={(nodeId) => hoverNode(nodeId)}
              onEdgeClick={(edge, event) => onEdgeClick(edge, event)}
              onEdgeHover={(edgeId) => hoverEdge(edgeId)}
              onCanvasClick={clearSelection}
              onContextMenu={(event, nodeId, edgeId) =>
                onContextMenu(event, nodeId, edgeId)
              }
              onZoomChange={handleZoomChange}
            />
          )}

          {/* Minimap */}
          {filteredGraph && (
            <div className="absolute bottom-4 right-4">
              <GraphMinimap
                graph={filteredGraph}
                viewport={minimapViewport}
                canvasWidth={dimensions.width - 320}
                canvasHeight={dimensions.height - 60}
                onNavigate={handleMinimapNavigate}
              />
            </div>
          )}
        </main>

        {/* Right sidebar - Detail panels */}
        {(selectedNode || selectedEdge) && (
          <aside className="absolute right-0 top-0 bottom-0 z-20 p-4">
            {selectedNode && (
              <NodeDetailPanel
                node={selectedNode}
                connectedEdges={connectedEdges}
                onClose={clearSelection}
                onNavigateToNode={(nodeId) => {
                  const node = filteredGraph?.nodes.find(
                    (n) => n.id === nodeId,
                  );
                  if (node) {
                    clearSelection();
                    onNodeClick(node, {} as MouseEvent);
                    handleCenterOnNode(nodeId);
                  }
                }}
                onFindPaths={(nodeId) => {
                  /* TODO: Implement path finding UI */
                }}
              />
            )}

            {selectedEdge && !selectedNode && (
              <EdgeDetailPanel
                edge={selectedEdge}
                onClose={clearSelection}
                onNavigateToNode={(nodeId) => {
                  const node = filteredGraph?.nodes.find(
                    (n) => n.id === nodeId,
                  );
                  if (node) {
                    clearSelection();
                    onNodeClick(node, {} as MouseEvent);
                    handleCenterOnNode(nodeId);
                  }
                }}
              />
            )}
          </aside>
        )}
      </div>

      {/* Context menu */}
      {contextMenu && (
        <div
          className={clsx(
            "fixed z-50",
            "bg-white dark:bg-slate-800",
            "border border-slate-200 dark:border-slate-700",
            "rounded-lg shadow-lg",
            "py-1 min-w-[160px]",
          )}
          style={{ left: contextMenu.x, top: contextMenu.y }}
        >
          {contextMenu.nodeId && (
            <>
              <button
                onClick={() => {
                  handleCenterOnNode(contextMenu.nodeId!);
                  closeContextMenu();
                }}
                className="w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                Center on Node
              </button>
              <button
                onClick={() => {
                  /* TODO: Expand neighbors */
                  closeContextMenu();
                }}
                className="w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                Expand Neighbors
              </button>
              <button
                onClick={() => {
                  /* TODO: Hide node */
                  closeContextMenu();
                }}
                className="w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                Hide Node
              </button>
              <div className="border-t border-slate-200 dark:border-slate-700 my-1" />
            </>
          )}
          <button
            onClick={() => {
              handleFitToScreen();
              closeContextMenu();
            }}
            className="w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            Fit to Screen
          </button>
          <button
            onClick={() => {
              handleResetZoom();
              closeContextMenu();
            }}
            className="w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            Reset View
          </button>
        </div>
      )}

      {/* Click outside to close context menu */}
      {contextMenu && (
        <div
          className="fixed inset-0 z-40"
          onClick={closeContextMenu}
          onContextMenu={(e) => {
            e.preventDefault();
            closeContextMenu();
          }}
        />
      )}
    </div>
  );
}
