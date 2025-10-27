/**
 * EdgeDetailPanel Component
 *
 * Side panel showing details of selected edge/relationship
 */

"use client";

import { clsx } from "clsx";
import { format } from "date-fns";
import type { D3Link, D3Node } from "../types";
import {
  NODE_COLORS,
  formatEdgeLabel,
  getEdgeTypeColor,
} from "../lib/graph-utils";

/**
 * Props for EdgeDetailPanel
 */
interface EdgeDetailPanelProps {
  edge: D3Link | null;
  onClose: () => void;
  onNavigateToNode?: (nodeId: string) => void;
  isLoading?: boolean;
  className?: string;
}

/**
 * Edge detail panel component
 */
export function EdgeDetailPanel({
  edge,
  onClose,
  onNavigateToNode,
  isLoading,
  className,
}: EdgeDetailPanelProps) {
  if (!edge) return null;

  const source = edge.source as D3Node;
  const target = edge.target as D3Node;
  const edgeColor = getEdgeTypeColor(edge.type);
  const confidencePercent = Math.round(edge.confidence * 100);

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
        style={{ borderTopColor: edgeColor, borderTopWidth: 4 }}
      >
        <div>
          <h3 className="font-semibold text-slate-900 dark:text-white">
            {formatEdgeLabel(edge.type)}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Relationship
          </p>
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
          {/* Connection Visualization */}
          <div className="p-4 border-b border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between gap-2">
              {/* Source node */}
              <button
                onClick={() => onNavigateToNode?.(source.id)}
                className="flex-1 p-3 rounded-lg bg-slate-50 dark:bg-slate-700/50 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors text-center"
              >
                <div
                  className="w-8 h-8 mx-auto mb-2 rounded-full flex items-center justify-center text-white"
                  style={{ backgroundColor: NODE_COLORS[source.type] }}
                >
                  {getNodeIcon(source.type)}
                </div>
                <p className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate">
                  {source.label}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {source.type.toLowerCase()}
                </p>
              </button>

              {/* Arrow */}
              <div className="flex flex-col items-center px-2">
                <svg
                  className="w-6 h-6 text-slate-400"
                  viewBox="0 0 24 24"
                  fill="none"
                >
                  <path
                    d="M5 12h14M15 8l4 4-4 4"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span
                  className="text-xs font-medium px-2 py-0.5 rounded mt-1"
                  style={{
                    backgroundColor: `${edgeColor}20`,
                    color: edgeColor,
                  }}
                >
                  {edge.label}
                </span>
              </div>

              {/* Target node */}
              <button
                onClick={() => onNavigateToNode?.(target.id)}
                className="flex-1 p-3 rounded-lg bg-slate-50 dark:bg-slate-700/50 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors text-center"
              >
                <div
                  className="w-8 h-8 mx-auto mb-2 rounded-full flex items-center justify-center text-white"
                  style={{ backgroundColor: NODE_COLORS[target.type] }}
                >
                  {getNodeIcon(target.type)}
                </div>
                <p className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate">
                  {target.label}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {target.type.toLowerCase()}
                </p>
              </button>
            </div>
          </div>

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
                  edge.isVerified
                    ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                    : "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400",
                )}
              >
                {edge.isVerified ? (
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
              <span
                className={clsx(
                  "px-2 py-1 rounded text-xs font-medium",
                  edge.lineStyle === "solid"
                    ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                    : edge.lineStyle === "dashed"
                      ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                      : "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400",
                )}
              >
                {edge.lineStyle === "solid"
                  ? "Confirmed"
                  : edge.lineStyle === "dashed"
                    ? "Inferred"
                    : "Uncertain"}
              </span>
            </div>
          </div>

          {/* Attributes */}
          {edge.data.attributes && (
            <div className="p-4 border-b border-slate-200 dark:border-slate-700">
              <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase mb-3">
                Attributes
              </h4>
              <div className="space-y-2">
                {edge.data.attributes.role && (
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500 dark:text-slate-400">
                      Role
                    </span>
                    <span className="text-slate-700 dark:text-slate-300">
                      {edge.data.attributes.role}
                    </span>
                  </div>
                )}
                {edge.data.attributes.startDate && (
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500 dark:text-slate-400">
                      Start Date
                    </span>
                    <span className="text-slate-700 dark:text-slate-300">
                      {format(
                        new Date(edge.data.attributes.startDate),
                        "MMM d, yyyy",
                      )}
                    </span>
                  </div>
                )}
                {edge.data.attributes.endDate && (
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500 dark:text-slate-400">
                      End Date
                    </span>
                    <span className="text-slate-700 dark:text-slate-300">
                      {format(
                        new Date(edge.data.attributes.endDate),
                        "MMM d, yyyy",
                      )}
                    </span>
                  </div>
                )}
                {edge.data.attributes.description && (
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 text-sm">
                      Description
                    </span>
                    <p className="text-sm text-slate-700 dark:text-slate-300 mt-1">
                      {edge.data.attributes.description}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Notes */}
          {edge.data.notes && (
            <div className="p-4 border-b border-slate-200 dark:border-slate-700">
              <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase mb-2">
                Notes
              </h4>
              <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                {edge.data.notes}
              </p>
            </div>
          )}

          {/* Supporting Evidence */}
          {edge.data.sourceEvidenceIds &&
            edge.data.sourceEvidenceIds.length > 0 && (
              <div className="p-4 border-b border-slate-200 dark:border-slate-700">
                <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase mb-2">
                  Supporting Evidence
                </h4>
                <div className="space-y-1">
                  {edge.data.sourceEvidenceIds.map((evidenceId) => (
                    <div
                      key={evidenceId}
                      className="flex items-center gap-2 p-2 rounded bg-slate-50 dark:bg-slate-700/50 text-xs"
                    >
                      <svg
                        className="w-4 h-4 text-slate-400"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                      >
                        <path
                          fillRule="evenodd"
                          d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z"
                          clipRule="evenodd"
                        />
                      </svg>
                      <span className="text-slate-700 dark:text-slate-300 truncate">
                        {evidenceId.slice(0, 8)}...
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

          {/* Metadata */}
          <div className="p-4 bg-slate-50 dark:bg-slate-900/50">
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-slate-500 dark:text-slate-400">
                  Created
                </span>
                <p className="text-slate-700 dark:text-slate-300">
                  {format(new Date(edge.data.createdAt), "MMM d, yyyy")}
                </p>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400">
                  Updated
                </span>
                <p className="text-slate-700 dark:text-slate-300">
                  {format(new Date(edge.data.updatedAt), "MMM d, yyyy")}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-700 flex gap-2">
        <button
          className={clsx(
            "flex-1 px-3 py-2 rounded",
            "bg-slate-100 dark:bg-slate-700",
            "hover:bg-slate-200 dark:hover:bg-slate-600",
            "text-slate-700 dark:text-slate-300",
            "text-sm font-medium",
            "transition-colors",
          )}
        >
          Edit Relationship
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
