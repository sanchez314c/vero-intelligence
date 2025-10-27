/**
 * RecentCases Component
 * Display recent cases on dashboard
 */

"use client";

import React from "react";
import { motion } from "framer-motion";
import { clsx } from "clsx";
import { formatDistanceToNow } from "date-fns";
import {
  Briefcase,
  ChevronRight,
  AlertCircle,
  Clock,
  FileText,
  Lightbulb,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { queryKeys } from "@/lib/query-client";
import { apiClient } from "@/lib/api-client";
import type { CaseWithRelations, CaseStatus, CasePriority } from "@vero/core";

interface RecentCasesProps {
  limit?: number;
  className?: string;
}

const STATUS_COLORS: Record<CaseStatus, string> = {
  DRAFT: "bg-surface-600 text-surface-300",
  ACTIVE: "bg-green-500/20 text-green-400",
  CLOSED: "bg-blue-500/20 text-blue-400",
  ARCHIVED: "bg-surface-600 text-surface-400",
};

const PRIORITY_COLORS: Record<CasePriority, string> = {
  LOW: "text-green-400",
  MEDIUM: "text-yellow-400",
  HIGH: "text-orange-400",
  CRITICAL: "text-red-400",
};

const PRIORITY_ICONS: Record<
  CasePriority,
  React.ComponentType<{ className?: string }>
> = {
  LOW: Clock,
  MEDIUM: Clock,
  HIGH: AlertCircle,
  CRITICAL: AlertCircle,
};

export function RecentCases({ limit = 5, className }: RecentCasesProps) {
  const { data: cases, isLoading } = useQuery({
    queryKey: queryKeys.dashboard.recentCases(),
    queryFn: () => apiClient.getRecentCases(limit),
    staleTime: 60000,
  });

  if (isLoading) {
    return (
      <div
        className={clsx(
          "bg-surface-800 rounded-xl border border-surface-700",
          className,
        )}
      >
        <div className="px-6 py-4 border-b border-surface-700">
          <div className="w-32 h-5 bg-surface-700 rounded animate-pulse" />
        </div>
        <div className="divide-y divide-surface-700">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="px-6 py-4 animate-pulse">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg bg-surface-700" />
                <div className="flex-1">
                  <div className="w-48 h-4 bg-surface-700 rounded" />
                  <div className="w-32 h-3 bg-surface-700 rounded mt-2" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!cases || cases.length === 0) {
    return (
      <div
        className={clsx(
          "bg-surface-800 rounded-xl border border-surface-700",
          className,
        )}
      >
        <div className="px-6 py-4 border-b border-surface-700">
          <h3 className="text-sm font-medium text-white">Recent Cases</h3>
        </div>
        <div className="px-6 py-12 text-center">
          <Briefcase className="w-8 h-8 mx-auto text-surface-600 mb-2" />
          <p className="text-sm text-surface-500">No cases yet</p>
          <Link
            href="/cases/new"
            className="inline-flex items-center gap-1 text-sm text-vero-400 hover:text-vero-300 mt-2"
          >
            Create your first case
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div
      className={clsx(
        "bg-surface-800 rounded-xl border border-surface-700",
        className,
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-surface-700">
        <h3 className="text-sm font-medium text-white">Recent Cases</h3>
        <Link
          href="/cases"
          className="text-xs text-vero-400 hover:text-vero-300 flex items-center gap-1"
        >
          View all
          <ChevronRight className="w-3 h-3" />
        </Link>
      </div>

      {/* Cases list */}
      <div className="divide-y divide-surface-700">
        {cases.map((caseItem, index) => {
          const PriorityIcon = PRIORITY_ICONS[caseItem.priority];

          return (
            <motion.div
              key={caseItem.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <Link
                href={`/cases/${caseItem.id}`}
                className="flex items-center gap-4 px-6 py-4 hover:bg-surface-700/50 transition-colors group"
              >
                {/* Case icon */}
                <div className="w-10 h-10 rounded-lg bg-vero-500/10 flex items-center justify-center flex-shrink-0">
                  <Briefcase className="w-5 h-5 text-vero-400" />
                </div>

                {/* Case info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-medium text-white truncate group-hover:text-vero-400 transition-colors">
                      {caseItem.title}
                    </h4>
                    <span
                      className={clsx(
                        "text-2xs px-1.5 py-0.5 rounded font-medium",
                        STATUS_COLORS[caseItem.status],
                      )}
                    >
                      {caseItem.status.toLowerCase()}
                    </span>
                  </div>

                  <div className="flex items-center gap-4 mt-1">
                    {/* Priority */}
                    <span
                      className={clsx(
                        "flex items-center gap-1 text-xs",
                        PRIORITY_COLORS[caseItem.priority],
                      )}
                    >
                      <PriorityIcon className="w-3 h-3" />
                      {caseItem.priority.toLowerCase()}
                    </span>

                    {/* Evidence count */}
                    <span className="flex items-center gap-1 text-xs text-surface-500">
                      <FileText className="w-3 h-3" />
                      {caseItem.evidenceCount} evidence
                    </span>

                    {/* Hypothesis count */}
                    <span className="flex items-center gap-1 text-xs text-surface-500">
                      <Lightbulb className="w-3 h-3" />
                      {caseItem.hypothesisCount} hypotheses
                    </span>
                  </div>
                </div>

                {/* Last activity */}
                <div className="text-right flex-shrink-0">
                  <span className="text-xs text-surface-500">
                    {caseItem.lastActivityAt
                      ? formatDistanceToNow(new Date(caseItem.lastActivityAt), {
                          addSuffix: true,
                        })
                      : formatDistanceToNow(new Date(caseItem.updatedAt), {
                          addSuffix: true,
                        })}
                  </span>
                </div>

                {/* Arrow */}
                <ChevronRight className="w-4 h-4 text-surface-600 group-hover:text-surface-400 transition-colors flex-shrink-0" />
              </Link>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
