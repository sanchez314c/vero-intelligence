"use client";

/**
 * Case Card Component
 * Displays a case preview in list/grid views
 */

import { motion } from "framer-motion";
import Link from "next/link";
import { FileText, Lightbulb, Calendar, Clock } from "lucide-react";
import { cn, formatDate, formatRelativeTime } from "@/lib/utils";
import { CaseStatusBadge, CasePriorityBadge } from "./case-status-badge";
import type { CaseWithRelations } from "@vero/core";

interface CaseCardProps {
  caseData: CaseWithRelations;
  className?: string;
  variant?: "default" | "compact";
}

export function CaseCard({
  caseData,
  className,
  variant = "default",
}: CaseCardProps) {
  const isCompact = variant === "compact";

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.01 }}
      transition={{ duration: 0.2 }}
    >
      <Link
        href={`/cases/${caseData.id}`}
        className={cn(
          "block rounded-lg border border-border bg-surface p-4",
          "transition-all duration-200 hover:border-border-hover hover:bg-surface/80",
          "focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 focus:ring-offset-background",
          className,
        )}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-lg font-semibold text-text-primary">
              {caseData.title}
            </h3>
            {!isCompact && caseData.description && (
              <p className="mt-1 line-clamp-2 text-sm text-text-muted">
                {caseData.description}
              </p>
            )}
          </div>
          <div className="flex flex-shrink-0 flex-col items-end gap-2">
            <CaseStatusBadge status={caseData.status} size="sm" />
            <CasePriorityBadge priority={caseData.priority} size="sm" />
          </div>
        </div>

        {/* Stats */}
        <div
          className={cn(
            "mt-4 flex items-center gap-4 text-sm text-text-muted",
            isCompact && "mt-2",
          )}
        >
          <div className="flex items-center gap-1.5">
            <FileText size={14} className="text-text-muted" />
            <span>{caseData.evidenceCount || 0} evidence</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Lightbulb size={14} className="text-text-muted" />
            <span>{caseData.hypothesisCount || 0} hypotheses</span>
          </div>
        </div>

        {/* Footer */}
        {!isCompact && (
          <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs text-text-muted">
            <div className="flex items-center gap-1.5">
              <Calendar size={12} />
              <span>Created {formatDate(caseData.createdAt)}</span>
            </div>
            {caseData.lastActivityAt && (
              <div className="flex items-center gap-1.5">
                <Clock size={12} />
                <span>
                  Active {formatRelativeTime(caseData.lastActivityAt)}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Tags */}
        {!isCompact && caseData.tags && caseData.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {caseData.tags.slice(0, 5).map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-surface-hover/50 px-2 py-0.5 text-xs text-text-muted"
              >
                {tag}
              </span>
            ))}
            {caseData.tags.length > 5 && (
              <span className="rounded-full bg-surface-hover/50 px-2 py-0.5 text-xs text-text-muted">
                +{caseData.tags.length - 5}
              </span>
            )}
          </div>
        )}
      </Link>
    </motion.div>
  );
}

// Loading skeleton
export function CaseCardSkeleton({
  variant = "default",
}: {
  variant?: "default" | "compact";
}) {
  const isCompact = variant === "compact";

  return (
    <div className="animate-pulse rounded-lg border border-border bg-surface p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="h-6 w-3/4 rounded bg-surface-hover" />
          {!isCompact && (
            <div className="mt-2 h-4 w-full rounded bg-surface-hover" />
          )}
        </div>
        <div className="flex flex-col gap-2">
          <div className="h-5 w-16 rounded-full bg-surface-hover" />
          <div className="h-5 w-14 rounded-full bg-surface-hover" />
        </div>
      </div>
      <div className="mt-4 flex items-center gap-4">
        <div className="h-4 w-24 rounded bg-surface-hover" />
        <div className="h-4 w-28 rounded bg-surface-hover" />
      </div>
      {!isCompact && (
        <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
          <div className="h-3 w-32 rounded bg-surface-hover" />
          <div className="h-3 w-28 rounded bg-surface-hover" />
        </div>
      )}
    </div>
  );
}

export default CaseCard;
