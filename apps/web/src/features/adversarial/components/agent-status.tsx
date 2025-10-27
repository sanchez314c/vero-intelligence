/**
 * Agent Status Component
 * Displays AI agent activity with animated indicators
 */

"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bot, Brain, Search, Sparkles, Loader2 } from "lucide-react";
import { cn, formatElapsedTime } from "@/lib/utils";

export type AgentStatusType =
  | "idle"
  | "thinking"
  | "analyzing"
  | "searching"
  | "generating"
  | "error";

export interface AgentStatusProps {
  status: AgentStatusType;
  message?: string;
  startTime?: Date;
  className?: string;
}

const STATUS_CONFIG: Record<
  AgentStatusType,
  { icon: React.ElementType; label: string; color: string }
> = {
  idle: {
    icon: Bot,
    label: "Ready",
    color: "text-surface-400",
  },
  thinking: {
    icon: Brain,
    label: "Thinking...",
    color: "text-vero-400",
  },
  analyzing: {
    icon: Search,
    label: "Analyzing evidence...",
    color: "text-purple-400",
  },
  searching: {
    icon: Search,
    label: "Searching...",
    color: "text-cyan-400",
  },
  generating: {
    icon: Sparkles,
    label: "Generating response...",
    color: "text-amber-400",
  },
  error: {
    icon: Bot,
    label: "Error occurred",
    color: "text-red-400",
  },
};

/**
 * Animated pulse indicator
 */
function PulseIndicator({ color }: { color: string }): React.ReactElement {
  return (
    <span className="relative flex h-3 w-3">
      <motion.span
        animate={{
          scale: [1, 1.5, 1],
          opacity: [0.7, 0, 0.7],
        }}
        transition={{
          duration: 1.5,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className={cn(
          "absolute inline-flex h-full w-full rounded-full",
          color,
          "opacity-75",
        )}
      />
      <span
        className={cn("relative inline-flex rounded-full h-3 w-3", color)}
      />
    </span>
  );
}

/**
 * Agent status indicator component
 */
export function AgentStatus({
  status,
  message,
  startTime,
  className,
}: AgentStatusProps): React.ReactElement {
  const [elapsedMs, setElapsedMs] = React.useState(0);
  const config = STATUS_CONFIG[status];
  const Icon = config.icon;
  const isActive = status !== "idle" && status !== "error";

  // Update elapsed time
  React.useEffect(() => {
    if (!startTime || !isActive) {
      setElapsedMs(0);
      return;
    }

    const interval = setInterval(() => {
      setElapsedMs(Date.now() - startTime.getTime());
    }, 100);

    return () => clearInterval(interval);
  }, [startTime, isActive]);

  return (
    <div
      className={cn(
        "flex items-center gap-3 px-4 py-2 rounded-lg transition-colors",
        isActive ? "bg-surface-800" : "bg-surface-900",
        className,
      )}
    >
      {/* Status indicator */}
      <div className="relative">
        {isActive ? (
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
          >
            <Loader2 className={cn("w-5 h-5", config.color)} />
          </motion.div>
        ) : (
          <Icon className={cn("w-5 h-5", config.color)} />
        )}
        {isActive && (
          <motion.div
            className="absolute -top-1 -right-1"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
          >
            <PulseIndicator color={cn("bg-current", config.color)} />
          </motion.div>
        )}
      </div>

      {/* Status text */}
      <div className="flex-1 min-w-0">
        <AnimatePresence mode="wait">
          <motion.p
            key={message || config.label}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            className={cn("text-sm font-medium", config.color)}
          >
            {message || config.label}
          </motion.p>
        </AnimatePresence>
      </div>

      {/* Elapsed time */}
      {isActive && startTime && (
        <motion.span
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-xs font-mono text-surface-500"
        >
          {formatElapsedTime(elapsedMs)}
        </motion.span>
      )}
    </div>
  );
}

/**
 * Compact inline status badge
 */
export function AgentStatusBadge({
  status,
  className,
}: {
  status: AgentStatusType;
  className?: string;
}): React.ReactElement {
  const config = STATUS_CONFIG[status];
  const isActive = status !== "idle" && status !== "error";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs",
        isActive ? "bg-surface-800" : "bg-surface-900",
        config.color,
        className,
      )}
    >
      {isActive && (
        <motion.span
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        >
          <Loader2 className="w-3 h-3" />
        </motion.span>
      )}
      {config.label}
    </span>
  );
}

export default AgentStatus;
