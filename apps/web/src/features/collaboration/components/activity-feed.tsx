/**
 * ActivityFeed Component
 * Real-time activity stream with pagination
 */

"use client";

import React, { useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { clsx } from "clsx";
import { formatDistanceToNow } from "date-fns";
import {
  Plus,
  Edit2,
  Trash2,
  MessageSquare,
  Upload,
  UserPlus,
  UserMinus,
  CheckCircle,
  Link2,
  Eye,
  RefreshCw,
  Loader2,
} from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-client";
import { apiClient } from "@/lib/api-client";
import { useSocket } from "../providers/socket-provider";
import { SocketEvent, ActivityAction } from "../types";
import type { Activity } from "../types";

interface ActivityFeedProps {
  caseId?: string;
  limit?: number;
  showLoadMore?: boolean;
  className?: string;
}

const ACTION_ICONS: Record<
  ActivityAction,
  React.ComponentType<{ className?: string }>
> = {
  CREATED: Plus,
  UPDATED: Edit2,
  DELETED: Trash2,
  COMMENTED: MessageSquare,
  UPLOADED: Upload,
  ASSIGNED: UserPlus,
  UNASSIGNED: UserMinus,
  STATUS_CHANGED: RefreshCw,
  VERIFIED: CheckCircle,
  LINKED: Link2,
  UNLINKED: Link2,
  VIEWED: Eye,
};

const ACTION_COLORS: Record<ActivityAction, string> = {
  CREATED: "text-green-400 bg-green-500/10",
  UPDATED: "text-blue-400 bg-blue-500/10",
  DELETED: "text-red-400 bg-red-500/10",
  COMMENTED: "text-purple-400 bg-purple-500/10",
  UPLOADED: "text-cyan-400 bg-cyan-500/10",
  ASSIGNED: "text-yellow-400 bg-yellow-500/10",
  UNASSIGNED: "text-orange-400 bg-orange-500/10",
  STATUS_CHANGED: "text-vero-400 bg-vero-500/10",
  VERIFIED: "text-green-400 bg-green-500/10",
  LINKED: "text-indigo-400 bg-indigo-500/10",
  UNLINKED: "text-text-muted bg-surface-hover",
  VIEWED: "text-text-muted bg-surface-hover",
};

export function ActivityFeed({
  caseId,
  limit = 10,
  showLoadMore = true,
  className,
}: ActivityFeedProps) {
  const queryClient = useQueryClient();
  const { socket, isConnected } = useSocket();

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: queryKeys.activity.list({ caseId, limit }),
    queryFn: () => apiClient.getActivities({ caseId, limit }),
    staleTime: 30000,
  });

  // Listen for real-time activity updates
  useEffect(() => {
    if (!socket || !isConnected) return;

    const handleNewActivity = (activity: Activity) => {
      // Only add if matches our filter
      if (caseId && activity.caseId !== caseId) return;

      queryClient.setQueryData(
        queryKeys.activity.list({ caseId, limit }),
        (old: typeof data) => {
          if (!old) return old;
          return {
            ...old,
            data: [activity, ...old.data].slice(0, limit),
            total: old.total + 1,
          };
        },
      );
    };

    socket.on(SocketEvent.ACTIVITY_NEW, handleNewActivity);

    return () => {
      socket.off(SocketEvent.ACTIVITY_NEW, handleNewActivity);
    };
  }, [socket, isConnected, caseId, limit, queryClient]);

  const activities = data?.data ?? [];

  const getActionText = (activity: Activity): string => {
    const action = activity.action.toLowerCase().replace("_", " ");
    return `${action} ${activity.resourceType.toLowerCase()}`;
  };

  if (isLoading) {
    return (
      <div className={clsx("flex items-center justify-center py-8", className)}>
        <Loader2 className="w-6 h-6 text-vero-500 animate-spin" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className={clsx("text-center py-8", className)}>
        <p className="text-sm text-red-400 mb-2">Failed to load activity</p>
        <button
          onClick={() => refetch()}
          className="text-sm text-vero-400 hover:text-vero-300"
        >
          Try again
        </button>
      </div>
    );
  }

  if (activities.length === 0) {
    return (
      <div className={clsx("text-center py-8 text-surface-500", className)}>
        <p className="text-sm">No activity yet</p>
      </div>
    );
  }

  return (
    <div className={clsx("space-y-1", className)}>
      <AnimatePresence initial={false}>
        {activities.map((activity, index) => {
          const Icon = ACTION_ICONS[activity.action] || Edit2;
          const colorClass =
            ACTION_COLORS[activity.action] || "text-text-muted bg-surface-hover";

          return (
            <motion.div
              key={activity.id}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ delay: index * 0.02 }}
              className="flex items-start gap-3 p-3 rounded-lg hover:bg-surface-800/50 transition-colors group"
            >
              {/* Avatar */}
              <div className="flex-shrink-0">
                {activity.userAvatar ? (
                  <img
                    src={activity.userAvatar}
                    alt={activity.userName}
                    className="w-8 h-8 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-vero-600 flex items-center justify-center text-xs font-medium text-white">
                    {activity.userName.charAt(0).toUpperCase()}
                  </div>
                )}
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-start gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-surface-200">
                      <span className="font-medium text-white">
                        {activity.userName}
                      </span>{" "}
                      {getActionText(activity)}{" "}
                      <span className="font-medium text-vero-400 hover:underline cursor-pointer">
                        {activity.resourceTitle}
                      </span>
                    </p>
                    {activity.description && (
                      <p className="text-xs text-surface-500 mt-0.5 truncate">
                        {activity.description}
                      </p>
                    )}
                  </div>

                  {/* Action icon */}
                  <div className={clsx("p-1.5 rounded-lg", colorClass)}>
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                </div>

                {/* Timestamp */}
                <p className="text-2xs text-surface-500 mt-1">
                  {formatDistanceToNow(new Date(activity.timestamp), {
                    addSuffix: true,
                  })}
                </p>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>

      {/* Load more */}
      {showLoadMore && data && data.total > activities.length && (
        <div className="pt-2">
          <button
            onClick={() => refetch()}
            disabled={isFetching}
            className="w-full py-2 text-sm text-vero-400 hover:text-vero-300 hover:bg-surface-800/50 rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            {isFetching ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Loading...
              </>
            ) : (
              "Load more activity"
            )}
          </button>
        </div>
      )}
    </div>
  );
}
