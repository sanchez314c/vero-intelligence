/**
 * ACH Matrix Component
 * Analysis of Competing Hypotheses visualization
 */

"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  ArrowUpCircle,
  ArrowDownCircle,
  MinusCircle,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Filter,
} from "lucide-react";
import { cn, formatConfidence, truncateText } from "@/lib/utils";

export type Consistency =
  | "VERY_CONSISTENT"
  | "CONSISTENT"
  | "NEUTRAL"
  | "INCONSISTENT"
  | "VERY_INCONSISTENT";

export interface ACHMatrixCell {
  hypothesisId: string;
  evidenceId: string;
  consistency: Consistency;
  weight: number;
  notes?: string;
}

export interface ACHHypothesis {
  id: string;
  statement: string;
  confidence?: number;
}

export interface ACHEvidence {
  id: string;
  title: string;
  type: string;
  reliability: string;
}

export interface ACHMatrixData {
  hypotheses: ACHHypothesis[];
  evidence: ACHEvidence[];
  cells: ACHMatrixCell[];
  scores: Record<string, number>;
}

export interface HypothesisMatrixProps {
  data: ACHMatrixData;
  onCellClick?: (cell: ACHMatrixCell) => void;
  onHypothesisClick?: (hypothesis: ACHHypothesis) => void;
  onEvidenceClick?: (evidence: ACHEvidence) => void;
  sortBy?: "default" | "confidence" | "inconsistencies";
  className?: string;
}

const CONSISTENCY_CONFIG: Record<
  Consistency,
  {
    icon: React.ElementType;
    label: string;
    color: string;
    bgColor: string;
    symbol: string;
  }
> = {
  VERY_CONSISTENT: {
    icon: ArrowUpCircle,
    label: "Very Consistent",
    color: "text-green-400",
    bgColor: "bg-green-900/50",
    symbol: "++",
  },
  CONSISTENT: {
    icon: ArrowUpCircle,
    label: "Consistent",
    color: "text-green-300",
    bgColor: "bg-green-900/30",
    symbol: "+",
  },
  NEUTRAL: {
    icon: MinusCircle,
    label: "Neutral",
    color: "text-surface-400",
    bgColor: "bg-surface-800",
    symbol: "N/A",
  },
  INCONSISTENT: {
    icon: ArrowDownCircle,
    label: "Inconsistent",
    color: "text-red-300",
    bgColor: "bg-red-900/30",
    symbol: "-",
  },
  VERY_INCONSISTENT: {
    icon: ArrowDownCircle,
    label: "Very Inconsistent",
    color: "text-red-400",
    bgColor: "bg-red-900/50",
    symbol: "--",
  },
};

/**
 * Cell component for matrix
 */
function MatrixCell({
  cell,
  onClick,
}: {
  cell: ACHMatrixCell | undefined;
  onClick?: () => void;
}): React.ReactElement {
  if (!cell) {
    return (
      <td className="p-2 text-center bg-surface-900 border border-surface-700">
        <span className="text-surface-600">?</span>
      </td>
    );
  }

  const config = CONSISTENCY_CONFIG[cell.consistency];
  const Icon = config.icon;

  return (
    <td
      onClick={onClick}
      className={cn(
        "p-2 text-center border border-surface-700 cursor-pointer transition-all",
        config.bgColor,
        "hover:ring-2 hover:ring-vero-500 hover:ring-inset",
      )}
    >
      <div className="flex flex-col items-center gap-1">
        <span className={cn("text-lg font-bold", config.color)}>
          {config.symbol}
        </span>
        {cell.weight !== 1 && (
          <span className="text-2xs text-surface-500">
            w: {cell.weight.toFixed(1)}
          </span>
        )}
      </div>
    </td>
  );
}

/**
 * ACH Matrix visualization component
 */
export function HypothesisMatrix({
  data,
  onCellClick,
  onHypothesisClick,
  onEvidenceClick,
  sortBy = "default",
  className,
}: HypothesisMatrixProps): React.ReactElement {
  const [expandedEvidence, setExpandedEvidence] = React.useState<Set<string>>(
    new Set(),
  );
  const [sortConfig, setSortConfig] = React.useState<{
    key: "default" | "confidence" | "inconsistencies";
    direction: "asc" | "desc";
  }>({ key: sortBy, direction: "desc" });

  // Sort hypotheses based on config
  const sortedHypotheses = React.useMemo(() => {
    const hypotheses = [...data.hypotheses];

    if (sortConfig.key === "confidence") {
      hypotheses.sort((a, b) => {
        const scoreA = data.scores[a.id] ?? 0;
        const scoreB = data.scores[b.id] ?? 0;
        return sortConfig.direction === "desc"
          ? scoreB - scoreA
          : scoreA - scoreB;
      });
    } else if (sortConfig.key === "inconsistencies") {
      hypotheses.sort((a, b) => {
        const countInconsistencies = (hId: string) =>
          data.cells.filter(
            (c) =>
              c.hypothesisId === hId &&
              (c.consistency === "INCONSISTENT" ||
                c.consistency === "VERY_INCONSISTENT"),
          ).length;
        const countA = countInconsistencies(a.id);
        const countB = countInconsistencies(b.id);
        return sortConfig.direction === "desc"
          ? countB - countA
          : countA - countB;
      });
    }

    return hypotheses;
  }, [data.hypotheses, data.cells, data.scores, sortConfig]);

  // Get cell for hypothesis/evidence pair
  const getCell = (hypothesisId: string, evidenceId: string) => {
    return data.cells.find(
      (c) => c.hypothesisId === hypothesisId && c.evidenceId === evidenceId,
    );
  };

  // Toggle sort
  const handleSort = (key: typeof sortConfig.key) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === "desc" ? "asc" : "desc",
    }));
  };

  // Toggle evidence expansion
  const toggleEvidence = (id: string) => {
    setExpandedEvidence((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  if (data.hypotheses.length === 0) {
    return (
      <div className={cn("p-8 text-center text-surface-400", className)}>
        <HelpCircle className="w-12 h-12 mx-auto mb-4 text-surface-600" />
        <p className="text-lg font-medium mb-2">No hypotheses to compare</p>
        <p className="text-sm">Create hypotheses to begin ACH analysis</p>
      </div>
    );
  }

  return (
    <div className={cn("overflow-x-auto", className)}>
      {/* Controls */}
      <div className="flex items-center gap-4 mb-4 p-2 bg-surface-800 rounded-lg">
        <Filter className="w-4 h-4 text-surface-400" />
        <span className="text-sm text-surface-400">Sort by:</span>
        <button
          onClick={() => handleSort("confidence")}
          className={cn(
            "px-3 py-1 text-xs rounded-md transition-colors",
            sortConfig.key === "confidence"
              ? "bg-vero-600 text-white"
              : "bg-surface-700 text-surface-300 hover:bg-surface-600",
          )}
        >
          Confidence
          {sortConfig.key === "confidence" &&
            (sortConfig.direction === "desc" ? (
              <ChevronDown className="inline w-3 h-3 ml-1" />
            ) : (
              <ChevronUp className="inline w-3 h-3 ml-1" />
            ))}
        </button>
        <button
          onClick={() => handleSort("inconsistencies")}
          className={cn(
            "px-3 py-1 text-xs rounded-md transition-colors",
            sortConfig.key === "inconsistencies"
              ? "bg-vero-600 text-white"
              : "bg-surface-700 text-surface-300 hover:bg-surface-600",
          )}
        >
          Inconsistencies
          {sortConfig.key === "inconsistencies" &&
            (sortConfig.direction === "desc" ? (
              <ChevronDown className="inline w-3 h-3 ml-1" />
            ) : (
              <ChevronUp className="inline w-3 h-3 ml-1" />
            ))}
        </button>
      </div>

      {/* Matrix table */}
      <table className="w-full border-collapse">
        <thead>
          <tr>
            <th className="p-3 text-left bg-surface-800 border border-surface-700 min-w-48">
              <span className="text-sm font-medium text-surface-300">
                Evidence
              </span>
            </th>
            {sortedHypotheses.map((hypothesis, index) => (
              <th
                key={hypothesis.id}
                className="p-3 bg-surface-800 border border-surface-700 min-w-32 max-w-48"
              >
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="space-y-2"
                >
                  <button
                    onClick={() => onHypothesisClick?.(hypothesis)}
                    className="text-sm font-medium text-surface-200 hover:text-vero-400 transition-colors text-left line-clamp-2"
                    title={hypothesis.statement}
                  >
                    {truncateText(hypothesis.statement, 60)}
                  </button>
                  {data.scores[hypothesis.id] !== undefined && (
                    <div className="text-xs">
                      <span className="text-surface-400">Score: </span>
                      <span
                        className={cn(
                          "font-mono",
                          data.scores[hypothesis.id] >= 0.7
                            ? "text-green-400"
                            : data.scores[hypothesis.id] >= 0.3
                              ? "text-yellow-400"
                              : "text-red-400",
                        )}
                      >
                        {formatConfidence(data.scores[hypothesis.id])}
                      </span>
                    </div>
                  )}
                </motion.div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.evidence.map((evidence, rowIndex) => (
            <motion.tr
              key={evidence.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: rowIndex * 0.03 }}
            >
              <td className="p-3 bg-surface-850 border border-surface-700">
                <button
                  onClick={() => onEvidenceClick?.(evidence)}
                  className="flex flex-col items-start gap-1 text-left hover:text-vero-400 transition-colors"
                >
                  <span className="text-sm text-surface-200 line-clamp-2">
                    {evidence.title}
                  </span>
                  <div className="flex items-center gap-2 text-2xs">
                    <span className="px-1.5 py-0.5 rounded bg-surface-700 text-surface-400">
                      {evidence.type}
                    </span>
                    <span
                      className={cn(
                        "px-1.5 py-0.5 rounded",
                        evidence.reliability === "CONFIRMED"
                          ? "bg-green-900/50 text-green-400"
                          : evidence.reliability === "HIGH"
                            ? "bg-green-900/30 text-green-300"
                            : "bg-surface-700 text-surface-400",
                      )}
                    >
                      {evidence.reliability}
                    </span>
                  </div>
                </button>
              </td>
              {sortedHypotheses.map((hypothesis) => (
                <MatrixCell
                  key={`${evidence.id}-${hypothesis.id}`}
                  cell={getCell(hypothesis.id, evidence.id)}
                  onClick={() => {
                    const cell = getCell(hypothesis.id, evidence.id);
                    if (cell) onCellClick?.(cell);
                  }}
                />
              ))}
            </motion.tr>
          ))}
        </tbody>
      </table>

      {/* Legend */}
      <div className="mt-4 p-3 bg-surface-800 rounded-lg">
        <h4 className="text-sm font-medium text-surface-300 mb-2">Legend</h4>
        <div className="flex flex-wrap gap-4">
          {Object.entries(CONSISTENCY_CONFIG).map(([key, config]) => (
            <div key={key} className="flex items-center gap-2 text-xs">
              <span className={cn("font-bold", config.color)}>
                {config.symbol}
              </span>
              <span className="text-surface-400">{config.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default HypothesisMatrix;
