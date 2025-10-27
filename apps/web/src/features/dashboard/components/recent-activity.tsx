/**
 * RecentActivity Component
 * Activity stream for dashboard
 */

"use client";

import React from "react";
import { clsx } from "clsx";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { ActivityFeed } from "@/features/collaboration/components/activity-feed";

interface RecentActivityProps {
  limit?: number;
  className?: string;
}

export function RecentActivity({ limit = 10, className }: RecentActivityProps) {
  return (
    <div
      className={clsx(
        "bg-surface-800 rounded-xl border border-surface-700",
        className,
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-surface-700">
        <h3 className="text-sm font-medium text-white">Recent Activity</h3>
        <Link
          href="/activity"
          className="text-xs text-vero-400 hover:text-vero-300 flex items-center gap-1"
        >
          View all
          <ChevronRight className="w-3 h-3" />
        </Link>
      </div>

      {/* Activity feed */}
      <div className="px-2 py-2">
        <ActivityFeed limit={limit} showLoadMore={false} />
      </div>
    </div>
  );
}
