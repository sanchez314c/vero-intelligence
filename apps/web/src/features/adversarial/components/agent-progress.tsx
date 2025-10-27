/**
 * Agent Progress Component
 * Task progress visualization with steps
 */

"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Clock, Loader2, AlertCircle } from "lucide-react";
import { cn, formatElapsedTime } from "@/lib/utils";

export interface ProgressStep {
  id: string;
  label: string;
  status: "pending" | "active" | "completed" | "error";
}

export interface AgentProgressProps {
  percentage: number;
  currentStep?: string;
  steps?: ProgressStep[];
  startedAt?: Date;
  estimatedCompletionAt?: Date;
  tokensUsed?: number;
  className?: string;
}

/**
 * Linear progress bar component
 */
function ProgressBar({
  percentage,
  className,
}: {
  percentage: number;
  className?: string;
}): React.ReactElement {
  return (
    <div
      className={cn(
        "w-full h-2 bg-surface-800 rounded-full overflow-hidden",
        className,
      )}
    >
      <motion.div
        className="h-full bg-gradient-to-r from-vero-600 to-vero-400 rounded-full"
        initial={{ width: 0 }}
        animate={{ width: `${Math.min(100, Math.max(0, percentage))}%` }}
        transition={{ duration: 0.5, ease: "easeOut" }}
      />
    </div>
  );
}

/**
 * Step indicator component
 */
function StepIndicator({ step }: { step: ProgressStep }): React.ReactElement {
  const getIcon = () => {
    switch (step.status) {
      case "completed":
        return <Check className="w-3 h-3" />;
      case "active":
        return (
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          >
            <Loader2 className="w-3 h-3" />
          </motion.div>
        );
      case "error":
        return <AlertCircle className="w-3 h-3" />;
      default:
        return <div className="w-2 h-2 rounded-full bg-current" />;
    }
  };

  const getColors = () => {
    switch (step.status) {
      case "completed":
        return "bg-green-900/50 text-green-400 border-green-700";
      case "active":
        return "bg-vero-900/50 text-vero-400 border-vero-600 animate-pulse";
      case "error":
        return "bg-red-900/50 text-red-400 border-red-700";
      default:
        return "bg-surface-800 text-surface-500 border-surface-700";
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs",
        getColors(),
      )}
    >
      {getIcon()}
      <span>{step.label}</span>
    </motion.div>
  );
}

/**
 * Agent progress visualization component
 */
export function AgentProgress({
  percentage,
  currentStep,
  steps,
  startedAt,
  estimatedCompletionAt,
  tokensUsed,
  className,
}: AgentProgressProps): React.ReactElement {
  const [elapsedMs, setElapsedMs] = React.useState(0);

  // Update elapsed time
  React.useEffect(() => {
    if (!startedAt) return;

    const interval = setInterval(() => {
      setElapsedMs(Date.now() - startedAt.getTime());
    }, 1000);

    return () => clearInterval(interval);
  }, [startedAt]);

  // Calculate ETA
  const eta = React.useMemo(() => {
    if (!estimatedCompletionAt) return null;
    const remaining = estimatedCompletionAt.getTime() - Date.now();
    return remaining > 0 ? formatElapsedTime(remaining) : "Soon";
  }, [estimatedCompletionAt, elapsedMs]);

  return (
    <div className={cn("space-y-4", className)}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <motion.div
            animate={{ rotate: percentage < 100 ? 360 : 0 }}
            transition={{
              duration: 2,
              repeat: percentage < 100 ? Infinity : 0,
              ease: "linear",
            }}
          >
            <Loader2 className="w-5 h-5 text-vero-400" />
          </motion.div>
          <div>
            <h4 className="text-sm font-medium text-surface-200">Processing</h4>
            <AnimatePresence mode="wait">
              <motion.p
                key={currentStep}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                className="text-xs text-surface-400"
              >
                {currentStep || "Initializing..."}
              </motion.p>
            </AnimatePresence>
          </div>
        </div>

        <div className="text-right">
          <span className="text-lg font-bold text-vero-400">
            {Math.round(percentage)}%
          </span>
        </div>
      </div>

      {/* Progress bar */}
      <ProgressBar percentage={percentage} />

      {/* Steps */}
      {steps && steps.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {steps.map((step) => (
            <StepIndicator key={step.id} step={step} />
          ))}
        </div>
      )}

      {/* Stats row */}
      <div className="flex items-center justify-between text-xs text-surface-500">
        <div className="flex items-center gap-4">
          {startedAt && (
            <div className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              <span>Elapsed: {formatElapsedTime(elapsedMs)}</span>
            </div>
          )}
          {eta && (
            <div className="flex items-center gap-1">
              <span>ETA: {eta}</span>
            </div>
          )}
        </div>
        {tokensUsed !== undefined && (
          <div className="font-mono">{tokensUsed.toLocaleString()} tokens</div>
        )}
      </div>
    </div>
  );
}

/**
 * Compact progress indicator
 */
export function CompactProgress({
  percentage,
  className,
}: {
  percentage: number;
  className?: string;
}): React.ReactElement {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <motion.div
        animate={{ rotate: percentage < 100 ? 360 : 0 }}
        transition={{
          duration: 1,
          repeat: percentage < 100 ? Infinity : 0,
          ease: "linear",
        }}
      >
        <Loader2 className="w-4 h-4 text-vero-400" />
      </motion.div>
      <div className="flex-1 h-1.5 bg-surface-800 rounded-full overflow-hidden">
        <motion.div
          className="h-full bg-vero-500 rounded-full"
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.3 }}
        />
      </div>
      <span className="text-xs font-mono text-surface-400 w-10 text-right">
        {Math.round(percentage)}%
      </span>
    </div>
  );
}

export default AgentProgress;
