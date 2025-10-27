/**
 * Result Card Component
 * Display challenge results with confidence changes
 */

"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  CheckCircle,
  XCircle,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Minus,
  FileText,
  Lightbulb,
  AlertCircle,
  ChevronRight,
} from "lucide-react";
import { cn, formatConfidence, truncateText } from "@/lib/utils";
import { ConfidenceMeter } from "../../hypothesis/components/confidence-meter";
import { ModeBadge, AgentMode } from "./mode-selector";

export interface ChallengeResult {
  sessionId: string;
  hypothesisId: string;
  mode: AgentMode;
  initialConfidence: number;
  finalConfidence: number;
  summary?: string;
  strengths?: string[];
  weaknesses?: string[];
  suggestedFollowUps?: string[];
  suggestedHypotheses?: Array<{
    statement: string;
    confidence: number;
    reasoning: string;
  }>;
  contradictions?: Array<{
    description: string;
    severity: "LOW" | "MEDIUM" | "HIGH";
  }>;
  gaps?: string[];
  completedAt: Date;
}

export interface ResultCardProps {
  result: ChallengeResult;
  onViewDetails?: (result: ChallengeResult) => void;
  onFollowUp?: (suggestion: string) => void;
  className?: string;
}

/**
 * Calculate delta and direction
 */
function getDeltaInfo(initial: number, final: number) {
  const delta = final - initial;
  if (delta > 0.01) {
    return {
      icon: TrendingUp,
      text: `+${formatConfidence(delta)}`,
      color: "text-green-400",
      bgColor: "bg-green-900/30",
    };
  }
  if (delta < -0.01) {
    return {
      icon: TrendingDown,
      text: formatConfidence(delta),
      color: "text-red-400",
      bgColor: "bg-red-900/30",
    };
  }
  return {
    icon: Minus,
    text: "No change",
    color: "text-surface-400",
    bgColor: "bg-surface-800",
  };
}

/**
 * Challenge result card component
 */
export function ResultCard({
  result,
  onViewDetails,
  onFollowUp,
  className,
}: ResultCardProps): React.ReactElement {
  const deltaInfo = getDeltaInfo(
    result.initialConfidence,
    result.finalConfidence,
  );
  const DeltaIcon = deltaInfo.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "rounded-xl border bg-surface-900 border-surface-700 overflow-hidden",
        className,
      )}
    >
      {/* Header */}
      <div className="p-4 border-b border-surface-800">
        <div className="flex items-center justify-between mb-3">
          <ModeBadge mode={result.mode} />
          <button
            onClick={() => onViewDetails?.(result)}
            className="flex items-center gap-1 text-xs text-vero-400 hover:text-vero-300 transition-colors"
          >
            View details
            <ChevronRight className="w-3 h-3" />
          </button>
        </div>

        {/* Confidence change */}
        <div className="flex items-center gap-6">
          <div className="flex-1">
            <ConfidenceMeter
              score={result.finalConfidence}
              previousScore={result.initialConfidence}
              showLabel
              showDelta
              size="md"
            />
          </div>

          {/* Delta indicator */}
          <div
            className={cn(
              "flex flex-col items-center px-4 py-2 rounded-lg",
              deltaInfo.bgColor,
            )}
          >
            <DeltaIcon className={cn("w-6 h-6 mb-1", deltaInfo.color)} />
            <span className={cn("text-sm font-bold", deltaInfo.color)}>
              {deltaInfo.text}
            </span>
          </div>
        </div>
      </div>

      {/* Summary */}
      {result.summary && (
        <div className="p-4 border-b border-surface-800">
          <h4 className="text-xs font-medium text-surface-400 uppercase mb-2">
            Summary
          </h4>
          <p className="text-sm text-surface-200 leading-relaxed">
            {result.summary}
          </p>
        </div>
      )}

      {/* Strengths and Weaknesses */}
      {(result.strengths?.length || result.weaknesses?.length) && (
        <div className="p-4 border-b border-surface-800 grid grid-cols-2 gap-4">
          {/* Strengths */}
          <div>
            <h4 className="text-xs font-medium text-green-400 uppercase mb-2 flex items-center gap-1">
              <CheckCircle className="w-3 h-3" />
              Strengths
            </h4>
            {result.strengths && result.strengths.length > 0 ? (
              <ul className="space-y-1">
                {result.strengths.slice(0, 3).map((strength, i) => (
                  <li
                    key={i}
                    className="text-xs text-surface-300 flex items-start gap-2"
                  >
                    <span className="text-green-400 mt-0.5">+</span>
                    {truncateText(strength, 80)}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-surface-500 italic">None identified</p>
            )}
          </div>

          {/* Weaknesses */}
          <div>
            <h4 className="text-xs font-medium text-red-400 uppercase mb-2 flex items-center gap-1">
              <XCircle className="w-3 h-3" />
              Weaknesses
            </h4>
            {result.weaknesses && result.weaknesses.length > 0 ? (
              <ul className="space-y-1">
                {result.weaknesses.slice(0, 3).map((weakness, i) => (
                  <li
                    key={i}
                    className="text-xs text-surface-300 flex items-start gap-2"
                  >
                    <span className="text-red-400 mt-0.5">-</span>
                    {truncateText(weakness, 80)}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-surface-500 italic">None identified</p>
            )}
          </div>
        </div>
      )}

      {/* Contradictions */}
      {result.contradictions && result.contradictions.length > 0 && (
        <div className="p-4 border-b border-surface-800">
          <h4 className="text-xs font-medium text-orange-400 uppercase mb-2 flex items-center gap-1">
            <AlertTriangle className="w-3 h-3" />
            Contradictions Found
          </h4>
          <div className="space-y-2">
            {result.contradictions.slice(0, 2).map((contradiction, i) => (
              <div
                key={i}
                className={cn(
                  "p-2 rounded-lg text-xs",
                  contradiction.severity === "HIGH"
                    ? "bg-red-900/20 border border-red-800"
                    : contradiction.severity === "MEDIUM"
                      ? "bg-orange-900/20 border border-orange-800"
                      : "bg-surface-800 border border-surface-700",
                )}
              >
                <span
                  className={cn(
                    "inline-block px-1.5 py-0.5 rounded text-2xs font-medium mr-2",
                    contradiction.severity === "HIGH"
                      ? "bg-red-900/50 text-red-300"
                      : contradiction.severity === "MEDIUM"
                        ? "bg-orange-900/50 text-orange-300"
                        : "bg-surface-700 text-surface-400",
                  )}
                >
                  {contradiction.severity}
                </span>
                <span className="text-surface-300">
                  {contradiction.description}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Knowledge Gaps */}
      {result.gaps && result.gaps.length > 0 && (
        <div className="p-4 border-b border-surface-800">
          <h4 className="text-xs font-medium text-yellow-400 uppercase mb-2 flex items-center gap-1">
            <AlertCircle className="w-3 h-3" />
            Knowledge Gaps
          </h4>
          <ul className="space-y-1">
            {result.gaps.slice(0, 3).map((gap, i) => (
              <li
                key={i}
                className="text-xs text-surface-300 flex items-start gap-2"
              >
                <span className="text-yellow-400 mt-0.5">?</span>
                {truncateText(gap, 100)}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Suggested Follow-ups */}
      {result.suggestedFollowUps && result.suggestedFollowUps.length > 0 && (
        <div className="p-4">
          <h4 className="text-xs font-medium text-vero-400 uppercase mb-2 flex items-center gap-1">
            <Lightbulb className="w-3 h-3" />
            Suggested Follow-ups
          </h4>
          <div className="flex flex-wrap gap-2">
            {result.suggestedFollowUps.slice(0, 3).map((suggestion, i) => (
              <button
                key={i}
                onClick={() => onFollowUp?.(suggestion)}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs transition-colors",
                  "bg-vero-900/30 text-vero-300 border border-vero-800",
                  "hover:bg-vero-900/50 hover:border-vero-700",
                )}
              >
                {truncateText(suggestion, 40)}
              </button>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}

export default ResultCard;
