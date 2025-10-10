/**
 * TimelinePageContent
 * Client component for timeline page
 */

"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Calendar, Loader2, AlertCircle } from "lucide-react";
import { queryKeys } from "@/lib/query-client";
import { apiClient } from "@/lib/api-client";
import { TimelineView } from "@/features/timeline/components/timeline-view";
import { PresenceAvatars } from "@/features/collaboration/components/presence-avatars";
import { NotificationBell } from "@/features/collaboration/components/notification-bell";
import { useSocketRoom } from "@/features/collaboration/providers/socket-provider";

interface TimelinePageContentProps {
  caseId: string;
}

export function TimelinePageContent({ caseId }: TimelinePageContentProps) {
  // Join case room for real-time updates
  useSocketRoom({ type: "case", id: caseId });

  // Fetch case details
  const {
    data: caseData,
    isLoading: isCaseLoading,
    isError,
    error,
  } = useQuery({
    queryKey: queryKeys.cases.detail(caseId),
    queryFn: () => apiClient.getCase(caseId),
  });

  if (isCaseLoading) {
    return (
      <div className="min-h-screen bg-surface-950 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 text-vero-500 animate-spin mx-auto" />
          <p className="text-sm text-surface-400 mt-2">Loading timeline...</p>
        </div>
      </div>
    );
  }

  if (isError || !caseData) {
    return (
      <div className="min-h-screen bg-surface-950 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-8 h-8 text-red-400 mx-auto" />
          <p className="text-sm text-red-400 mt-2">
            {(error as Error)?.message || "Failed to load case"}
          </p>
          <Link
            href="/cases"
            className="inline-flex items-center gap-2 text-sm text-vero-400 hover:text-vero-300 mt-4"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to cases
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-950 flex flex-col">
      {/* Header */}
      <header className="flex-shrink-0 border-b border-surface-800">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            {/* Left section */}
            <div className="flex items-center gap-4">
              <Link
                href={`/cases/${caseId}`}
                className="p-2 rounded-lg hover:bg-surface-800 transition-colors"
              >
                <ArrowLeft className="w-5 h-5 text-surface-400" />
              </Link>

              <div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-vero-400" />
                  <h1 className="text-lg font-semibold text-white">Timeline</h1>
                </div>
                <p className="text-sm text-surface-400 mt-0.5">
                  {caseData.title}
                </p>
              </div>
            </div>

            {/* Right section */}
            <div className="flex items-center gap-4">
              <PresenceAvatars caseId={caseId} />
              <NotificationBell />
            </div>
          </div>

          {/* Case navigation tabs */}
          <div className="flex items-center gap-1 mt-4 -mb-px">
            <Link
              href={`/cases/${caseId}`}
              className="px-4 py-2 text-sm text-surface-400 hover:text-white border-b-2 border-transparent hover:border-surface-600 transition-colors"
            >
              Overview
            </Link>
            <Link
              href={`/cases/${caseId}/evidence`}
              className="px-4 py-2 text-sm text-surface-400 hover:text-white border-b-2 border-transparent hover:border-surface-600 transition-colors"
            >
              Evidence
            </Link>
            <Link
              href={`/cases/${caseId}/graph`}
              className="px-4 py-2 text-sm text-surface-400 hover:text-white border-b-2 border-transparent hover:border-surface-600 transition-colors"
            >
              Graph
            </Link>
            <Link
              href={`/cases/${caseId}/timeline`}
              className="px-4 py-2 text-sm text-white font-medium border-b-2 border-vero-500"
            >
              Timeline
            </Link>
            <Link
              href={`/cases/${caseId}/hypotheses`}
              className="px-4 py-2 text-sm text-surface-400 hover:text-white border-b-2 border-transparent hover:border-surface-600 transition-colors"
            >
              Hypotheses
            </Link>
          </div>
        </div>
      </header>

      {/* Timeline view */}
      <main className="flex-1 p-6">
        <TimelineView caseId={caseId} className="h-full" />
      </main>
    </div>
  );
}
