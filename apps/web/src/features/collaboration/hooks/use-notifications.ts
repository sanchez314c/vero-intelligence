/**
 * useNotifications Hook
 * Manages notifications with real-time updates via WebSocket
 */

"use client";

import { useState, useEffect, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-client";
import { apiClient } from "@/lib/api-client";
import { useSocket } from "../providers/socket-provider";
import { SocketEvent } from "../types";
import type { Notification } from "../types";

interface UseNotificationsOptions {
  unreadOnly?: boolean;
  limit?: number;
}

interface UseNotificationsReturn {
  notifications: Notification[];
  unreadCount: number;
  total: number;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  refetch: () => void;
  markAsRead: (notificationId: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (notificationId: string) => Promise<void>;
  isMarkingRead: boolean;
}

export function useNotifications({
  unreadOnly = false,
  limit = 20,
}: UseNotificationsOptions = {}): UseNotificationsReturn {
  const queryClient = useQueryClient();
  const { socket, isConnected } = useSocket();
  const [localUnreadCount, setLocalUnreadCount] = useState(0);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: queryKeys.notifications.list({ unreadOnly, limit }),
    queryFn: () => apiClient.getNotifications({ unreadOnly, limit }),
    staleTime: 30000,
  });

  // Update local unread count when data changes
  useEffect(() => {
    if (data?.unreadCount !== undefined) {
      setLocalUnreadCount(data.unreadCount);
    }
  }, [data?.unreadCount]);

  // Listen for real-time notification events
  useEffect(() => {
    if (!socket || !isConnected) return;

    const handleNewNotification = (notification: Notification) => {
      queryClient.setQueryData(
        queryKeys.notifications.list({ unreadOnly, limit }),
        (old: typeof data) => {
          if (!old) return old;
          return {
            ...old,
            data: [notification, ...old.data].slice(0, limit),
            total: old.total + 1,
            unreadCount: old.unreadCount + 1,
          };
        },
      );
      setLocalUnreadCount((prev) => prev + 1);
    };

    const handleNotificationRead = (data: { notificationId: string }) => {
      queryClient.setQueryData(
        queryKeys.notifications.list({ unreadOnly, limit }),
        (old: typeof data) => {
          if (!old) return old;
          return {
            ...old,
            data: old.data.map((n: Notification) =>
              n.id === data.notificationId
                ? { ...n, isRead: true, readAt: new Date() }
                : n,
            ),
            unreadCount: Math.max(0, old.unreadCount - 1),
          };
        },
      );
      setLocalUnreadCount((prev) => Math.max(0, prev - 1));
    };

    const handleNotificationCount = (data: { count: number }) => {
      setLocalUnreadCount(data.count);
    };

    socket.on(SocketEvent.NOTIFICATION_NEW, handleNewNotification);
    socket.on(SocketEvent.NOTIFICATION_READ, handleNotificationRead);
    socket.on(SocketEvent.NOTIFICATION_COUNT, handleNotificationCount);

    return () => {
      socket.off(SocketEvent.NOTIFICATION_NEW, handleNewNotification);
      socket.off(SocketEvent.NOTIFICATION_READ, handleNotificationRead);
      socket.off(SocketEvent.NOTIFICATION_COUNT, handleNotificationCount);
    };
  }, [socket, isConnected, queryClient, unreadOnly, limit]);

  const markAsReadMutation = useMutation({
    mutationFn: (notificationId: string) =>
      apiClient.markNotificationRead(notificationId),
    onSuccess: (_, notificationId) => {
      queryClient.setQueryData(
        queryKeys.notifications.list({ unreadOnly, limit }),
        (old: typeof data) => {
          if (!old) return old;
          return {
            ...old,
            data: old.data.map((n: Notification) =>
              n.id === notificationId
                ? { ...n, isRead: true, readAt: new Date() }
                : n,
            ),
            unreadCount: Math.max(0, old.unreadCount - 1),
          };
        },
      );
      setLocalUnreadCount((prev) => Math.max(0, prev - 1));
    },
  });

  const markAllAsReadMutation = useMutation({
    mutationFn: () => apiClient.markAllNotificationsRead(),
    onSuccess: () => {
      queryClient.setQueryData(
        queryKeys.notifications.list({ unreadOnly, limit }),
        (old: typeof data) => {
          if (!old) return old;
          return {
            ...old,
            data: old.data.map((n: Notification) => ({
              ...n,
              isRead: true,
              readAt: new Date(),
            })),
            unreadCount: 0,
          };
        },
      );
      setLocalUnreadCount(0);
    },
  });

  const deleteNotificationMutation = useMutation({
    mutationFn: (notificationId: string) =>
      apiClient.deleteNotification(notificationId),
    onSuccess: (_, notificationId) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.notifications.lists(),
      });
    },
  });

  return {
    notifications: data?.data ?? [],
    unreadCount: localUnreadCount,
    total: data?.total ?? 0,
    isLoading,
    isError,
    error: error as Error | null,
    refetch,
    markAsRead: (id) => markAsReadMutation.mutateAsync(id),
    markAllAsRead: () => markAllAsReadMutation.mutateAsync(),
    deleteNotification: (id) => deleteNotificationMutation.mutateAsync(id),
    isMarkingRead:
      markAsReadMutation.isPending || markAllAsReadMutation.isPending,
  };
}
