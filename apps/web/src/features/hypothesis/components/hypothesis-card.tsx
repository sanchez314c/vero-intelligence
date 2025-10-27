/**
 * Hypothesis Card Component
 * Displays a hypothesis summary with status, confidence, and evidence counts
 */

"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  FileText,
  CheckCircle,
  XCircle,
  AlertCircle,
  ChevronRight,
  Tag,
  Link2,
} from "lucide-react";
import {
  cn,
  formatRelativeTime,
  formatConfidence,
  getConfidenceColor,
} from "@/lib/utils";
import type { Hypothesis } from "../hooks/use-hypotheses";
import { ConfidenceMeter } from "./confidence-meter";

export interface HypothesisCardProps {
  hypothesis: Hypothesis;
  onClick?: (hypothesis: Hypothesis) => void;
  onChallenge?: (hypothesis: Hypothesis) => void;
  isSelected?: boolean;
  showActions?: boolean;
  className?: string;
}

const STATUS_CONFIG = {
  DRAFT: {
    icon: FileText,
    label: "Draft",
    className: "bg-surface-700 text-surface-300",
  },
  ACTIVE: {
    icon: AlertCircle,
    label: "Active",
    className: "bg-vero-900 text-vero-300",
  },
  VALIDATED: {
    icon: CheckCircle,
    label: "Validated",
    className: "bg-green-900 text-green-300",
  },
  REFUTED: {
    icon: XCircle,
    label: "Refuted",
    className: "bg-red-900 text-red-300",
  },
} as const;

/**
 * Card component for displaying hypothesis summary
 */
export function HypothesisCard({
  hypothesis,
  onClick,
  onChallenge,
  isSelected = false,
  showActions = true,
  className,
}: HypothesisCardProps): React.ReactElement {
  const statusConfig = STATUS_CONFIG[hypothesis.status];
  const StatusIcon = statusConfig.icon;

  const supportingCount = hypothesis.evidenceLinks.filter(
    (l) => l.relationType === "SUPPORTS",
  ).length;
  const contradictingCount = hypothesis.evidenceLinks.filter(
    (l) => l.relationType === "CONTRADICTS",
  ).length;

  const handleClick = () => {
    onClick?.(hypothesis);
  };

  const handleChallenge = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChallenge?.(hypothesis);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.99 }}
      onClick={handleClick}
      className={cn(
        "group relative rounded-lg border p-4 cursor-pointer transition-all duration-200",
        "bg-surface-900 border-surface-700",
        "hover:border-vero-600 hover:shadow-lg hover:shadow-vero-900/20",
        isSelected && "border-vero-500 ring-2 ring-vero-500/20",
        className,
      )}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium",
              statusConfig.className,
            )}
          >
            <StatusIcon className="w-3 h-3" />
            {statusConfig.label}
          </span>
          {hypothesis.version > 1 && (
            <span className="text-xs text-surface-500">
              v{hypothesis.version}
            </span>
          )}
        </div>
        <ChevronRight className="w-4 h-4 text-surface-500 group-hover:text-vero-400 transition-colors" />
      </div>

      {/* Statement */}
      <p className="text-sm text-surface-200 line-clamp-3 mb-4">
        {hypothesis.statement}
      </p>

      {/* Confidence */}
      {hypothesis.confidence !== undefined && (
        <div className="mb-4">
          <ConfidenceMeter score={hypothesis.confidence} size="sm" showLabel />
        </div>
      )}

      {/* Evidence Links */}
      <div className="flex items-center gap-4 mb-3 text-xs">
        <div className="flex items-center gap-1.5 text-green-400">
          <Link2 className="w-3.5 h-3.5" />
          <span>{supportingCount} supporting</span>
        </div>
        <div className="flex items-center gap-1.5 text-red-400">
          <Link2 className="w-3.5 h-3.5" />
          <span>{contradictingCount} contradicting</span>
        </div>
      </div>

      {/* Tags */}
      {hypothesis.tags.length > 0 && (
        <div className="flex items-center gap-1.5 flex-wrap mb-3">
          <Tag className="w-3 h-3 text-surface-500" />
          {hypothesis.tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="px-1.5 py-0.5 text-2xs rounded bg-surface-800 text-surface-400"
            >
              {tag}
            </span>
          ))}
          {hypothesis.tags.length > 3 && (
            <span className="text-2xs text-surface-500">
              +{hypothesis.tags.length - 3} more
            </span>
          )}
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between pt-3 border-t border-surface-800">
        <span className="text-xs text-surface-500">
          Updated {formatRelativeTime(hypothesis.updatedAt)}
        </span>

        {showActions && hypothesis.status === "ACTIVE" && (
          <button
            onClick={handleChallenge}
            className={cn(
              "px-3 py-1 text-xs font-medium rounded-md transition-colors",
              "bg-vero-600 text-white hover:bg-vero-500",
            )}
          >
            Challenge
          </button>
        )}
      </div>
    </motion.div>
  );
}

export default HypothesisCard;
