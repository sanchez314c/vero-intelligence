"use client";

/**
 * Chain of Custody Component
 * Vertical timeline visualization of evidence custody events
 */

import { motion } from "framer-motion";
import {
  Plus,
  Eye,
  Edit2,
  Download,
  Share2,
  Trash2,
  RotateCcw,
  ArrowRightLeft,
  User,
} from "lucide-react";
import { cn, formatDateTime, getInitials } from "@/lib/utils";
import type { ChainOfCustody, CustodyAction } from "@vero/core";

interface CustodyChainProps {
  events: ChainOfCustody[];
  className?: string;
}

const actionConfig: Record<
  CustodyAction,
  { icon: typeof Plus; label: string; color: string }
> = {
  CREATED: { icon: Plus, label: "Created", color: "text-emerald-400" },
  VIEWED: { icon: Eye, label: "Viewed", color: "text-blue-400" },
  MODIFIED: { icon: Edit2, label: "Modified", color: "text-yellow-400" },
  EXPORTED: { icon: Download, label: "Exported", color: "text-purple-400" },
  SHARED: { icon: Share2, label: "Shared", color: "text-cyan-400" },
  DELETED: { icon: Trash2, label: "Deleted", color: "text-red-400" },
  RESTORED: { icon: RotateCcw, label: "Restored", color: "text-green-400" },
  TRANSFERRED: {
    icon: ArrowRightLeft,
    label: "Transferred",
    color: "text-orange-400",
  },
};

export function CustodyChain({ events, className }: CustodyChainProps) {
  if (events.length === 0) {
    return (
      <div className={cn("text-center text-sm text-text-muted", className)}>
        No custody events recorded
      </div>
    );
  }

  // Sort events by timestamp (newest first)
  const sortedEvents = [...events].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
  );

  return (
    <div className={cn("space-y-0", className)}>
      {sortedEvents.map((event, index) => {
        const config = actionConfig[event.action];
        const Icon = config.icon;
        const isLast = index === sortedEvents.length - 1;

        return (
          <motion.div
            key={event.id}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.05 }}
            className="relative flex gap-3"
          >
            {/* Timeline line */}
            {!isLast && (
              <div className="absolute left-[17px] top-9 h-full w-0.5 bg-border" />
            )}

            {/* Icon */}
            <div
              className={cn(
                "relative z-10 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border bg-surface",
                "border-border",
              )}
            >
              <Icon size={16} className={config.color} />
            </div>

            {/* Content */}
            <div className="min-w-0 flex-1 pb-6">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-text-primary">
                    {config.label}
                  </p>
                  <p className="text-xs text-text-muted">
                    {formatDateTime(event.timestamp)}
                  </p>
                </div>
                <div
                  className="flex h-6 w-6 items-center justify-center rounded-full bg-surface-hover text-xs font-medium text-text-muted"
                  title={`User: ${event.userId}`}
                >
                  <User size={12} />
                </div>
              </div>

              {/* Notes */}
              {event.notes && (
                <p className="mt-1.5 text-sm text-text-muted">{event.notes}</p>
              )}

              {/* Hash info */}
              {event.currentHash && (
                <div className="mt-2 rounded bg-surface px-2 py-1">
                  <p className="font-mono text-xs text-text-muted">
                    Hash: {event.currentHash.slice(0, 16)}...
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

// Compact version for card views
export function CustodyChainCompact({
  events,
  maxItems = 3,
  className,
}: CustodyChainProps & { maxItems?: number }) {
  if (events.length === 0) {
    return null;
  }

  const sortedEvents = [...events]
    .sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    )
    .slice(0, maxItems);

  const remainingCount = events.length - maxItems;

  return (
    <div className={cn("flex items-center gap-1", className)}>
      {sortedEvents.map((event) => {
        const config = actionConfig[event.action];
        const Icon = config.icon;

        return (
          <div
            key={event.id}
            className="flex h-6 w-6 items-center justify-center rounded-full bg-surface-hover"
            title={`${config.label} - ${formatDateTime(event.timestamp)}`}
          >
            <Icon size={12} className={config.color} />
          </div>
        );
      })}
      {remainingCount > 0 && (
        <span className="ml-1 text-xs text-text-muted">
          +{remainingCount} more
        </span>
      )}
    </div>
  );
}

export default CustodyChain;
