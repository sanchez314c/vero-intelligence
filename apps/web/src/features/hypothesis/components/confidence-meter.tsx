/**
 * Confidence Meter Component
 * Visual representation of confidence score with animated transitions
 */

"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { cn, formatConfidence } from "@/lib/utils";

export interface ConfidenceMeterProps {
  score: number;
  previousScore?: number;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
  showDelta?: boolean;
  animated?: boolean;
  className?: string;
}

/**
 * Get color based on confidence score
 */
function getScoreColor(score: number): {
  bg: string;
  fill: string;
  text: string;
} {
  if (score >= 0.7) {
    return {
      bg: "bg-green-900/30",
      fill: "bg-gradient-to-r from-green-600 to-green-400",
      text: "text-green-400",
    };
  }
  if (score >= 0.3) {
    return {
      bg: "bg-yellow-900/30",
      fill: "bg-gradient-to-r from-yellow-600 to-yellow-400",
      text: "text-yellow-400",
    };
  }
  return {
    bg: "bg-red-900/30",
    fill: "bg-gradient-to-r from-red-600 to-red-400",
    text: "text-red-400",
  };
}

/**
 * Size configurations
 */
const SIZE_CONFIG = {
  sm: {
    height: "h-1.5",
    text: "text-xs",
    iconSize: "w-3 h-3",
    gap: "gap-1.5",
  },
  md: {
    height: "h-2.5",
    text: "text-sm",
    iconSize: "w-4 h-4",
    gap: "gap-2",
  },
  lg: {
    height: "h-4",
    text: "text-base",
    iconSize: "w-5 h-5",
    gap: "gap-3",
  },
} as const;

/**
 * Visual confidence meter with color gradient and animations
 */
export function ConfidenceMeter({
  score,
  previousScore,
  size = "md",
  showLabel = false,
  showDelta = false,
  animated = true,
  className,
}: ConfidenceMeterProps): React.ReactElement {
  const colors = getScoreColor(score);
  const sizeConfig = SIZE_CONFIG[size];
  const percentage = Math.round(score * 100);
  const delta = previousScore !== undefined ? score - previousScore : undefined;

  // Determine delta indicator
  const getDeltaInfo = () => {
    if (delta === undefined) return null;
    if (delta > 0.01) {
      return {
        icon: TrendingUp,
        text: `+${formatConfidence(delta)}`,
        color: "text-green-400",
      };
    }
    if (delta < -0.01) {
      return {
        icon: TrendingDown,
        text: formatConfidence(delta),
        color: "text-red-400",
      };
    }
    return {
      icon: Minus,
      text: "0%",
      color: "text-surface-500",
    };
  };

  const deltaInfo = getDeltaInfo();

  return (
    <div className={cn("w-full", className)}>
      {/* Label row */}
      {(showLabel || showDelta) && (
        <div
          className={cn(
            "flex items-center justify-between mb-1",
            sizeConfig.gap,
          )}
        >
          {showLabel && (
            <span className={cn("font-medium", sizeConfig.text, colors.text)}>
              Confidence: {formatConfidence(score)}
            </span>
          )}
          {showDelta && deltaInfo && (
            <AnimatePresence mode="wait">
              <motion.div
                key={delta}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className={cn("flex items-center gap-1", deltaInfo.color)}
              >
                <deltaInfo.icon className={sizeConfig.iconSize} />
                <span className={sizeConfig.text}>{deltaInfo.text}</span>
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      )}

      {/* Progress bar */}
      <div
        className={cn(
          "relative w-full rounded-full overflow-hidden",
          sizeConfig.height,
          colors.bg,
        )}
      >
        <motion.div
          className={cn("absolute inset-y-0 left-0 rounded-full", colors.fill)}
          initial={animated ? { width: 0 } : { width: `${percentage}%` }}
          animate={{ width: `${percentage}%` }}
          transition={{
            duration: animated ? 0.6 : 0,
            ease: "easeOut",
          }}
        />

        {/* Shimmer effect for high confidence */}
        {score >= 0.7 && animated && (
          <motion.div
            className="absolute inset-y-0 w-20 bg-gradient-to-r from-transparent via-white/20 to-transparent"
            initial={{ x: "-100%" }}
            animate={{ x: "400%" }}
            transition={{
              duration: 2,
              repeat: Infinity,
              repeatDelay: 3,
            }}
          />
        )}
      </div>

      {/* Score markers */}
      {size === "lg" && (
        <div className="flex justify-between mt-1 text-2xs text-surface-500">
          <span>0%</span>
          <span>30%</span>
          <span>70%</span>
          <span>100%</span>
        </div>
      )}
    </div>
  );
}

/**
 * Compact confidence badge for inline use
 */
export function ConfidenceBadge({
  score,
  className,
}: {
  score: number;
  className?: string;
}): React.ReactElement {
  const colors = getScoreColor(score);

  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium",
        colors.bg,
        colors.text,
        className,
      )}
    >
      {formatConfidence(score)}
    </span>
  );
}

export default ConfidenceMeter;
