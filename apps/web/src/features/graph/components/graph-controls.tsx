/**
 * GraphControls Component
 *
 * Zoom, filter, and layout controls for the graph visualization
 */

"use client";

import { useCallback } from "react";
import { clsx } from "clsx";
import type {
  NodeType,
  LayoutAlgorithm,
  GraphFilters,
  GraphRenderOptions,
} from "../types";
import { NODE_COLORS } from "../types";

/**
 * Props for GraphControls
 */
interface GraphControlsProps {
  // Layout
  layout: LayoutAlgorithm;
  onLayoutChange: (layout: LayoutAlgorithm) => void;

  // Filters
  filters: GraphFilters;
  onFiltersChange: (filters: Partial<GraphFilters>) => void;
  onResetFilters: () => void;

  // Render options
  renderOptions: GraphRenderOptions;
  onRenderOptionsChange: (options: Partial<GraphRenderOptions>) => void;

  // Zoom controls
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFitToScreen: () => void;
  onResetZoom: () => void;

  // Simulation controls
  isSimulationRunning: boolean;
  onToggleSimulation: () => void;
  onRestartSimulation: () => void;

  className?: string;
}

/**
 * Layout options configuration
 */
const LAYOUT_OPTIONS: {
  value: LayoutAlgorithm;
  label: string;
  icon: string;
}[] = [
  { value: "force", label: "Force", icon: "\u{1F300}" },
  { value: "hierarchical", label: "Hierarchy", icon: "\u{1F4CA}" },
  { value: "circular", label: "Circular", icon: "\u{2B55}" },
  { value: "radial", label: "Radial", icon: "\u{1F4CD}" },
];

/**
 * Node type options for filtering
 */
const NODE_TYPE_OPTIONS: { value: NodeType; label: string }[] = [
  { value: "PERSON", label: "Person" },
  { value: "ORGANIZATION", label: "Organization" },
  { value: "LOCATION", label: "Location" },
  { value: "EVENT", label: "Event" },
  { value: "DOCUMENT", label: "Document" },
  { value: "CLAIM", label: "Claim" },
];

/**
 * Graph controls panel component
 */
export function GraphControls({
  layout,
  onLayoutChange,
  filters,
  onFiltersChange,
  onResetFilters,
  renderOptions,
  onRenderOptionsChange,
  onZoomIn,
  onZoomOut,
  onFitToScreen,
  onResetZoom,
  isSimulationRunning,
  onToggleSimulation,
  onRestartSimulation,
  className,
}: GraphControlsProps) {
  // Toggle node type filter
  const handleToggleNodeType = useCallback(
    (type: NodeType) => {
      const currentTypes = filters.nodeTypes;
      const newTypes = currentTypes.includes(type)
        ? currentTypes.filter((t) => t !== type)
        : [...currentTypes, type];
      onFiltersChange({ nodeTypes: newTypes });
    },
    [filters.nodeTypes, onFiltersChange],
  );

  // Handle confidence threshold change
  const handleConfidenceChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onFiltersChange({ minConfidence: parseFloat(e.target.value) });
    },
    [onFiltersChange],
  );

  return (
    <div
      className={clsx(
        "flex flex-col gap-4 p-4",
        "bg-surface",
        "border border-border",
        "rounded-lg shadow-sm",
        "text-sm",
        className,
      )}
    >
      {/* Zoom Controls */}
      <div className="flex flex-col gap-2">
        <h4 className="font-semibold text-text-secondary">
          Zoom
        </h4>
        <div className="flex gap-1">
          <button
            onClick={onZoomIn}
            className={clsx(
              "flex-1 px-3 py-2 rounded",
              "bg-surface-hover",
              "hover:bg-surface-secondary",
              "text-text-secondary",
              "transition-colors",
            )}
            title="Zoom In"
          >
            +
          </button>
          <button
            onClick={onZoomOut}
            className={clsx(
              "flex-1 px-3 py-2 rounded",
              "bg-surface-hover",
              "hover:bg-surface-secondary",
              "text-text-secondary",
              "transition-colors",
            )}
            title="Zoom Out"
          >
            -
          </button>
          <button
            onClick={onFitToScreen}
            className={clsx(
              "flex-1 px-3 py-2 rounded",
              "bg-surface-hover",
              "hover:bg-surface-secondary",
              "text-text-secondary",
              "transition-colors",
            )}
            title="Fit to Screen"
          >
            Fit
          </button>
          <button
            onClick={onResetZoom}
            className={clsx(
              "flex-1 px-3 py-2 rounded",
              "bg-surface-hover",
              "hover:bg-surface-secondary",
              "text-text-secondary",
              "transition-colors",
            )}
            title="Reset Zoom"
          >
            1:1
          </button>
        </div>
      </div>

      {/* Layout Selection */}
      <div className="flex flex-col gap-2">
        <h4 className="font-semibold text-text-secondary">
          Layout
        </h4>
        <div className="grid grid-cols-2 gap-1">
          {LAYOUT_OPTIONS.map((option) => (
            <button
              key={option.value}
              onClick={() => onLayoutChange(option.value)}
              className={clsx(
                "px-3 py-2 rounded text-xs",
                "transition-colors",
                layout === option.value
                  ? "bg-blue-500 text-white"
                  : "bg-surface-hover text-text-secondary hover:bg-surface-secondary",
              )}
            >
              <span className="mr-1">{option.icon}</span>
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* Simulation Controls (Force layout only) */}
      {layout === "force" && (
        <div className="flex flex-col gap-2">
          <h4 className="font-semibold text-text-secondary">
            Physics
          </h4>
          <div className="flex gap-1">
            <button
              onClick={onToggleSimulation}
              className={clsx(
                "flex-1 px-3 py-2 rounded",
                "transition-colors",
                isSimulationRunning
                  ? "bg-amber-500 text-white"
                  : "bg-green-500 text-white",
              )}
            >
              {isSimulationRunning ? "Pause" : "Play"}
            </button>
            <button
              onClick={onRestartSimulation}
              className={clsx(
                "flex-1 px-3 py-2 rounded",
                "bg-surface-hover",
                "hover:bg-surface-secondary",
                "text-text-secondary",
                "transition-colors",
              )}
            >
              Restart
            </button>
          </div>
        </div>
      )}

      {/* Node Type Filters */}
      <div className="flex flex-col gap-2">
        <h4 className="font-semibold text-text-secondary">
          Node Types
        </h4>
        <div className="flex flex-col gap-1">
          {NODE_TYPE_OPTIONS.map((option) => {
            const isActive = filters.nodeTypes.includes(option.value);
            const color = NODE_COLORS[option.value];

            return (
              <label
                key={option.value}
                className={clsx(
                  "flex items-center gap-2 px-2 py-1 rounded cursor-pointer",
                  "hover:bg-surface-hover",
                  "transition-colors",
                )}
              >
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={() => handleToggleNodeType(option.value)}
                  className="sr-only"
                />
                <span
                  className={clsx(
                    "w-4 h-4 rounded-sm border-2 flex items-center justify-center",
                    "transition-colors",
                  )}
                  style={{
                    borderColor: color,
                    backgroundColor: isActive ? color : "transparent",
                  }}
                >
                  {isActive && (
                    <svg
                      className="w-3 h-3 text-white"
                      viewBox="0 0 12 12"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M2 6l3 3 5-5" />
                    </svg>
                  )}
                </span>
                <span
                  className={clsx(
                    "text-xs",
                    isActive
                      ? "text-text-secondary"
                      : "text-text-muted",
                  )}
                >
                  {option.label}
                </span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Confidence Threshold */}
      <div className="flex flex-col gap-2">
        <h4 className="font-semibold text-text-secondary">
          Min Confidence: {Math.round(filters.minConfidence * 100)}%
        </h4>
        <input
          type="range"
          min="0"
          max="1"
          step="0.05"
          value={filters.minConfidence}
          onChange={handleConfidenceChange}
          className="w-full accent-blue-500"
        />
      </div>

      {/* Show Unverified */}
      <label className="flex items-center gap-2 cursor-pointer">
        <input
          type="checkbox"
          checked={filters.showUnverified}
          onChange={(e) =>
            onFiltersChange({ showUnverified: e.target.checked })
          }
          className="rounded border-border-hover text-blue-500 focus:ring-primary"
        />
        <span className="text-xs text-text-secondary">
          Show unverified
        </span>
      </label>

      {/* Display Options */}
      <div className="flex flex-col gap-2">
        <h4 className="font-semibold text-text-secondary">
          Display
        </h4>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={renderOptions.showLabels}
            onChange={(e) =>
              onRenderOptionsChange({ showLabels: e.target.checked })
            }
            className="rounded border-border-hover text-blue-500 focus:ring-primary"
          />
          <span className="text-xs text-text-secondary">
            Show labels
          </span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={renderOptions.showEdgeLabels}
            onChange={(e) =>
              onRenderOptionsChange({ showEdgeLabels: e.target.checked })
            }
            className="rounded border-border-hover text-blue-500 focus:ring-primary"
          />
          <span className="text-xs text-text-secondary">
            Show edge labels
          </span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={renderOptions.highlightNeighbors}
            onChange={(e) =>
              onRenderOptionsChange({ highlightNeighbors: e.target.checked })
            }
            className="rounded border-border-hover text-blue-500 focus:ring-primary"
          />
          <span className="text-xs text-text-secondary">
            Highlight neighbors
          </span>
        </label>
      </div>

      {/* Reset Button */}
      <button
        onClick={onResetFilters}
        className={clsx(
          "w-full px-3 py-2 rounded",
          "bg-surface-hover",
          "hover:bg-surface-secondary",
          "text-text-secondary",
          "text-xs font-medium",
          "transition-colors",
        )}
      >
        Reset All Filters
      </button>
    </div>
  );
}
