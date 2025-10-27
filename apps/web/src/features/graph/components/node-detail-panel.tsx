/**
 * NodeDetailPanel Component
 *
 * Side panel showing details of selected node
 */

"use client";

import { useMemo } from "react";
import { clsx } from "clsx";
import { format } from "date-fns";
import type { D3Node, D3Link } from "../types";
import { NODE_COLORS, formatNodeType } from "../lib/graph-utils";

/**
 * Props for NodeDetailPanel
 */
interface NodeDetailPanelProps {
  node: D3Node | null;
  connectedEdges?: D3Link[];
  onClose: () => void;
  onNavigateToNode?: (nodeId: string) => void;
  onFindPaths?: (nodeId: string) => void;
  isLoading?: boolean;
  className?: string;
}

/**
 * Node detail panel component
 */
export function NodeDetailPanel({
  node,
  connectedEdges = [],
  onClose,
  onNavigateToNode,
  onFindPaths,
  isLoading,
  className,
}: NodeDetailPanelProps) {
  // Group edges by direction
  const { incomingEdges, outgoingEdges } = useMemo(() => {
    if (!node) return { incomingEdges: [], outgoingEdges: [] };

    const incoming: D3Link[] = [];
    const outgoing: D3Link[] = [];

    connectedEdges.forEach((edge) => {
      const targetId =
        typeof edge.target === "string" ? edge.target : edge.target.id;
      if (targetId === node.id) {
        incoming.push(edge);
      } else {
        outgoing.push(edge);
      }
    });

    return { incomingEdges: incoming, outgoingEdges: outgoing };
  }, [node, connectedEdges]);

  if (!node) return null;

  const nodeColor = NODE_COLORS[node.type];
  const confidencePercent = Math.round(node.confidence * 100);

  return (
    <div
      className={clsx(
        "flex flex-col",
        "bg-white dark:bg-slate-800",
        "border border-slate-200 dark:border-slate-700",
        "rounded-lg shadow-lg",
        "w-80 max-h-[calc(100vh-120px)]",
        "overflow-hidden",
        className,
      )}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-700"
        style={{ borderTopColor: nodeColor, borderTopWidth: 4 }}
      >
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-lg flex items-center justify-center text-white text-xl"
            style={{ backgroundColor: nodeColor }}
          >
            {getNodeIcon(node.type)}
          </div>
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-white truncate max-w-[180px]">
              {node.label}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {formatNodeType(node.type)}
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500"
          aria-label="Close panel"
        >
          <svg className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor">
            <path
              fillRule="evenodd"
              d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
              clipRule="evenodd"
            />
          </svg>
        </button>
      </div>

      {/* Loading state */}
      {isLoading && (
        <div className="flex items-center justify-center p-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" />
        </div>
      )}

      {/* Content */}
      {!isLoading && (
        <div className="flex-1 overflow-y-auto">
          {/* Confidence & Verification */}
          <div className="p-4 border-b border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-slate-600 dark:text-slate-400">
                Confidence
              </span>
              <span
                className={clsx(
                  "text-sm font-medium",
                  confidencePercent >= 80
                    ? "text-green-600"
                    : confidencePercent >= 50
                      ? "text-amber-600"
                      : "text-red-600",
                )}
              >
                {confidencePercent}%
              </span>
            </div>
            <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
              <div
                className={clsx(
                  "h-2 rounded-full transition-all",
                  confidencePercent >= 80
                    ? "bg-green-500"
                    : confidencePercent >= 50
                      ? "bg-amber-500"
                      : "bg-red-500",
                )}
                style={{ width: `${confidencePercent}%` }}
              />
            </div>
            <div className="flex items-center gap-2 mt-3">
              <span
                className={clsx(
                  "inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium",
                  node.isVerified
                    ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                    : "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400",
                )}
              >
                {node.isVerified ? (
                  <>
                    <svg
                      className="w-3 h-3"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                    >
                      <path
                        fillRule="evenodd"
                        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                    Verified
                  </>
                ) : (
                  "Unverified"
                )}
              </span>
            </div>
          </div>

          {/* Aliases */}
          {node.data.aliases && node.data.aliases.length > 0 && (
            <div className="p-4 border-b border-slate-200 dark:border-slate-700">
              <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase mb-2">
                Also Known As
              </h4>
              <div className="flex flex-wrap gap-1">
                {node.data.aliases.map((alias, i) => (
                  <span
                    key={i}
                    className="px-2 py-0.5 bg-slate-100 dark:bg-slate-700 rounded text-xs text-slate-700 dark:text-slate-300"
                  >
                    {alias}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Notes */}
          {node.data.notes && (
            <div className="p-4 border-b border-slate-200 dark:border-slate-700">
              <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase mb-2">
                Notes
              </h4>
              <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                {node.data.notes}
              </p>
            </div>
          )}

          {/* Connections */}
          <div className="p-4">
            <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase mb-3">
              Connections ({connectedEdges.length})
            </h4>

            {/* Incoming edges */}
            {incomingEdges.length > 0 && (
              <div className="mb-3">
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                  Incoming ({incomingEdges.length})
                </p>
                <div className="space-y-1">
                  {incomingEdges.slice(0, 5).map((edge) => {
                    const source = edge.source as D3Node;
                    return (
                      <button
                        key={edge.id}
                        onClick={() => onNavigateToNode?.(source.id)}
                        className="w-full flex items-center gap-2 p-2 rounded hover:bg-slate-50 dark:hover:bg-slate-700/50 text-left"
                      >
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: NODE_COLORS[source.type] }}
                        />
                        <span className="flex-1 text-sm text-slate-700 dark:text-slate-300 truncate">
                          {source.label}
                        </span>
                        <span className="text-xs text-slate-500">
                          {edge.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Outgoing edges */}
            {outgoingEdges.length > 0 && (
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                  Outgoing ({outgoingEdges.length})
                </p>
                <div className="space-y-1">
                  {outgoingEdges.slice(0, 5).map((edge) => {
                    const target = edge.target as D3Node;
                    return (
                      <button
                        key={edge.id}
                        onClick={() => onNavigateToNode?.(target.id)}
                        className="w-full flex items-center gap-2 p-2 rounded hover:bg-slate-50 dark:hover:bg-slate-700/50 text-left"
                      >
                        <span className="text-xs text-slate-500">
                          {edge.label}
                        </span>
                        <span className="flex-1 text-sm text-slate-700 dark:text-slate-300 truncate text-right">
                          {target.label}
                        </span>
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: NODE_COLORS[target.type] }}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {connectedEdges.length === 0 && (
              <p className="text-sm text-slate-500 dark:text-slate-400 italic">
                No connections
              </p>
            )}
          </div>

          {/* Metadata */}
          <div className="p-4 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50">
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-slate-500 dark:text-slate-400">
                  Created
                </span>
                <p className="text-slate-700 dark:text-slate-300">
                  {format(new Date(node.data.createdAt), "MMM d, yyyy")}
                </p>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400">
                  Updated
                </span>
                <p className="text-slate-700 dark:text-slate-300">
                  {format(new Date(node.data.updatedAt), "MMM d, yyyy")}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-700 flex gap-2">
        <button
          onClick={() => onFindPaths?.(node.id)}
          className={clsx(
            "flex-1 px-3 py-2 rounded",
            "bg-blue-500 hover:bg-blue-600",
            "text-white text-sm font-medium",
            "transition-colors",
          )}
        >
          Find Paths
        </button>
        <button
          className={clsx(
            "px-3 py-2 rounded",
            "bg-slate-100 dark:bg-slate-700",
            "hover:bg-slate-200 dark:hover:bg-slate-600",
            "text-slate-700 dark:text-slate-300",
            "text-sm",
            "transition-colors",
          )}
        >
          Edit
        </button>
      </div>
    </div>
  );
}

/**
 * Get icon character for node type
 */
function getNodeIcon(type: D3Node["type"]): string {
  const icons: Record<string, string> = {
    PERSON: "\u{1F464}",
    ORGANIZATION: "\u{1F3E2}",
    LOCATION: "\u{1F4CD}",
    EVENT: "\u{1F4C5}",
    DOCUMENT: "\u{1F4C4}",
    CLAIM: "\u{26A0}",
  };
  return icons[type] || "\u{2022}";
}
