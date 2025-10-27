/**
 * GraphToolbar Component
 *
 * Top toolbar with actions and controls for the graph view
 */

"use client";

import { clsx } from "clsx";
import type { GraphStats } from "../types";

/**
 * Props for GraphToolbar
 */
interface GraphToolbarProps {
  title: string;
  stats: GraphStats | null;
  onRefresh: () => void;
  onExport: () => void;
  onAddNode: () => void;
  onAddEdge: () => void;
  onToggleFullscreen: () => void;
  isFullscreen: boolean;
  isLoading: boolean;
  className?: string;
}

/**
 * Graph toolbar component
 */
export function GraphToolbar({
  title,
  stats,
  onRefresh,
  onExport,
  onAddNode,
  onAddEdge,
  onToggleFullscreen,
  isFullscreen,
  isLoading,
  className,
}: GraphToolbarProps) {
  return (
    <div
      className={clsx(
        "flex items-center justify-between gap-4 px-4 py-3",
        "bg-white dark:bg-slate-800",
        "border-b border-slate-200 dark:border-slate-700",
        className,
      )}
    >
      {/* Left side - Title and stats */}
      <div className="flex items-center gap-4">
        <h1 className="text-lg font-semibold text-slate-900 dark:text-white">
          {title}
        </h1>

        {stats && (
          <div className="flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1">
              <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                <path
                  fillRule="evenodd"
                  d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z"
                  clipRule="evenodd"
                />
              </svg>
              {stats.totalNodes} nodes
            </span>
            <span className="text-slate-300 dark:text-slate-600">|</span>
            <span className="flex items-center gap-1">
              <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                <path d="M12.586 4.586a2 2 0 112.828 2.828l-3 3a2 2 0 01-2.828 0 1 1 0 00-1.414 1.414 4 4 0 005.656 0l3-3a4 4 0 00-5.656-5.656l-1.5 1.5a1 1 0 101.414 1.414l1.5-1.5zm-5 5a2 2 0 012.828 0 1 1 0 101.414-1.414 4 4 0 00-5.656 0l-3 3a4 4 0 105.656 5.656l1.5-1.5a1 1 0 10-1.414-1.414l-1.5 1.5a2 2 0 11-2.828-2.828l3-3z" />
              </svg>
              {stats.totalEdges} edges
            </span>
            <span className="text-slate-300 dark:text-slate-600">|</span>
            <span
              className={clsx(
                "flex items-center gap-1",
                stats.avgConfidence >= 0.8
                  ? "text-green-600 dark:text-green-400"
                  : stats.avgConfidence >= 0.5
                    ? "text-amber-600 dark:text-amber-400"
                    : "text-red-600 dark:text-red-400",
              )}
            >
              {Math.round(stats.avgConfidence * 100)}% avg confidence
            </span>
          </div>
        )}

        {isLoading && (
          <div className="flex items-center gap-2 text-sm text-blue-500">
            <div className="animate-spin h-4 w-4 border-2 border-blue-500 border-t-transparent rounded-full" />
            Loading...
          </div>
        )}
      </div>

      {/* Right side - Actions */}
      <div className="flex items-center gap-2">
        {/* Add node button */}
        <button
          onClick={onAddNode}
          className={clsx(
            "inline-flex items-center gap-1.5 px-3 py-1.5 rounded",
            "bg-blue-500 hover:bg-blue-600",
            "text-white text-sm font-medium",
            "transition-colors",
          )}
        >
          <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
            <path
              fillRule="evenodd"
              d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z"
              clipRule="evenodd"
            />
          </svg>
          Add Node
        </button>

        {/* Add edge button */}
        <button
          onClick={onAddEdge}
          className={clsx(
            "inline-flex items-center gap-1.5 px-3 py-1.5 rounded",
            "bg-slate-100 dark:bg-slate-700",
            "hover:bg-slate-200 dark:hover:bg-slate-600",
            "text-slate-700 dark:text-slate-300 text-sm font-medium",
            "transition-colors",
          )}
        >
          <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
            <path d="M12.586 4.586a2 2 0 112.828 2.828l-3 3a2 2 0 01-2.828 0 1 1 0 00-1.414 1.414 4 4 0 005.656 0l3-3a4 4 0 00-5.656-5.656l-1.5 1.5a1 1 0 101.414 1.414l1.5-1.5zm-5 5a2 2 0 012.828 0 1 1 0 101.414-1.414 4 4 0 00-5.656 0l-3 3a4 4 0 105.656 5.656l1.5-1.5a1 1 0 10-1.414-1.414l-1.5 1.5a2 2 0 11-2.828-2.828l3-3z" />
          </svg>
          Add Edge
        </button>

        <div className="w-px h-6 bg-slate-200 dark:bg-slate-700 mx-1" />

        {/* Refresh button */}
        <button
          onClick={onRefresh}
          disabled={isLoading}
          className={clsx(
            "p-2 rounded",
            "bg-slate-100 dark:bg-slate-700",
            "hover:bg-slate-200 dark:hover:bg-slate-600",
            "text-slate-600 dark:text-slate-400",
            "transition-colors",
            "disabled:opacity-50 disabled:cursor-not-allowed",
          )}
          title="Refresh graph"
        >
          <svg
            className={clsx("w-4 h-4", isLoading && "animate-spin")}
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z"
              clipRule="evenodd"
            />
          </svg>
        </button>

        {/* Export button */}
        <button
          onClick={onExport}
          className={clsx(
            "p-2 rounded",
            "bg-slate-100 dark:bg-slate-700",
            "hover:bg-slate-200 dark:hover:bg-slate-600",
            "text-slate-600 dark:text-slate-400",
            "transition-colors",
          )}
          title="Export graph"
        >
          <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
            <path
              fillRule="evenodd"
              d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z"
              clipRule="evenodd"
            />
          </svg>
        </button>

        {/* Fullscreen toggle */}
        <button
          onClick={onToggleFullscreen}
          className={clsx(
            "p-2 rounded",
            "bg-slate-100 dark:bg-slate-700",
            "hover:bg-slate-200 dark:hover:bg-slate-600",
            "text-slate-600 dark:text-slate-400",
            "transition-colors",
          )}
          title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
        >
          {isFullscreen ? (
            <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
              <path
                fillRule="evenodd"
                d="M5 4a1 1 0 00-2 0v2a1 1 0 001 1h2a1 1 0 000-2H5V4zm10 0a1 1 0 10-2 0v1h-1a1 1 0 100 2h2a1 1 0 001-1V4zM4 13a1 1 0 011-1h1a1 1 0 110 2H5v1a1 1 0 11-2 0v-2zm11-1a1 1 0 100 2v1a1 1 0 102 0v-2a1 1 0 00-1-1h-1z"
                clipRule="evenodd"
              />
            </svg>
          ) : (
            <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
              <path
                fillRule="evenodd"
                d="M3 4a1 1 0 011-1h4a1 1 0 010 2H6.414l2.293 2.293a1 1 0 01-1.414 1.414L5 6.414V8a1 1 0 01-2 0V4zm9 1a1 1 0 110-2h4a1 1 0 011 1v4a1 1 0 11-2 0V6.414l-2.293 2.293a1 1 0 11-1.414-1.414L13.586 5H12zm-9 7a1 1 0 112 0v1.586l2.293-2.293a1 1 0 011.414 1.414L6.414 15H8a1 1 0 110 2H4a1 1 0 01-1-1v-4zm13-1a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 110-2h1.586l-2.293-2.293a1 1 0 011.414-1.414L15 13.586V12a1 1 0 011-1z"
                clipRule="evenodd"
              />
            </svg>
          )}
        </button>
      </div>
    </div>
  );
}
