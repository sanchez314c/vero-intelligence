/**
 * useComments Hook
 * Manages comments for an entity with real-time updates
 */

"use client";

import { useState, useEffect, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-client";
import { apiClient } from "@/lib/api-client";
import { useSocket } from "../providers/socket-provider";
import { SocketEvent, ResourceType, ReactionType } from "../types";
import type {
  Comment,
  CommentCreate,
  CommentUpdate,
  TypingIndicator,
} from "../types";

interface UseCommentsOptions {
  resourceType: ResourceType;
  resourceId: string;
  caseId: string;
  enabled?: boolean;
}

interface UseCommentsReturn {
  comments: Comment[];
  total: number;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  refetch: () => void;
  addComment: (
    content: string,
    parentId?: string,
    mentions?: string[],
  ) => Promise<Comment>;
  updateComment: (
    commentId: string,
    content: string,
    mentions?: string[],
  ) => Promise<Comment>;
  deleteComment: (commentId: string) => Promise<void>;
  addReaction: (commentId: string, reactionType: ReactionType) => Promise<void>;
  removeReaction: (
    commentId: string,
    reactionType: ReactionType,
  ) => Promise<void>;
  typingUsers: TypingIndicator[];
  startTyping: () => void;
  stopTyping: () => void;
  isAdding: boolean;
  isUpdating: boolean;
  isDeleting: boolean;
}

export function useComments({
  resourceType,
  resourceId,
  caseId,
  enabled = true,
}: UseCommentsOptions): UseCommentsReturn {
  const queryClient = useQueryClient();
  const { socket, isConnected } = useSocket();
  const [typingUsers, setTypingUsers] = useState<TypingIndicator[]>([]);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: queryKeys.comments.list(resourceType, resourceId),
    queryFn: () => apiClient.getComments(resourceType, resourceId),
    enabled: enabled && !!resourceId,
    staleTime: 30000,
  });

  // Listen for real-time comment events
  useEffect(() => {
    if (!socket || !isConnected) return;

    const handleNewComment = (comment: Comment) => {
      if (
        comment.resourceType === resourceType &&
        comment.resourceId === resourceId
      ) {
        queryClient.setQueryData(
          queryKeys.comments.list(resourceType, resourceId),
          (old: typeof data) => {
            if (!old) return old;
            // Handle nested replies
            if (comment.parentId) {
              return {
                ...old,
                data: old.data.map((c: Comment) => {
                  if (c.id === comment.parentId) {
                    return {
                      ...c,
                      replies: [...(c.replies || []), comment],
                    };
                  }
                  return c;
                }),
              };
            }
            return {
              ...old,
              data: [...old.data, comment],
              total: old.total + 1,
            };
          },
        );
      }
    };

    const handleCommentUpdate = (comment: Comment) => {
      if (
        comment.resourceType === resourceType &&
        comment.resourceId === resourceId
      ) {
        queryClient.setQueryData(
          queryKeys.comments.list(resourceType, resourceId),
          (old: typeof data) => {
            if (!old) return old;
            return {
              ...old,
              data: old.data.map((c: Comment) =>
                c.id === comment.id ? { ...c, ...comment } : c,
              ),
            };
          },
        );
      }
    };

    const handleCommentDelete = (data: { commentId: string }) => {
      queryClient.setQueryData(
        queryKeys.comments.list(resourceType, resourceId),
        (old: typeof data) => {
          if (!old) return old;
          return {
            ...old,
            data: old.data.filter((c: Comment) => c.id !== data.commentId),
            total: old.total - 1,
          };
        },
      );
    };

    const handleCommentReaction = (data: {
      commentId: string;
      reaction: { type: ReactionType; userId: string; userName: string };
      action: "add" | "remove";
    }) => {
      queryClient.setQueryData(
        queryKeys.comments.list(resourceType, resourceId),
        (old: typeof data) => {
          if (!old) return old;
          return {
            ...old,
            data: old.data.map((c: Comment) => {
              if (c.id !== data.commentId) return c;
              if (data.action === "add") {
                return {
                  ...c,
                  reactions: [
                    ...c.reactions,
                    { ...data.reaction, createdAt: new Date() },
                  ],
                };
              } else {
                return {
                  ...c,
                  reactions: c.reactions.filter(
                    (r) =>
                      !(
                        r.type === data.reaction.type &&
                        r.userId === data.reaction.userId
                      ),
                  ),
                };
              }
            }),
          };
        },
      );
    };

    // Handle typing indicators
    const handleTypingStart = (indicator: TypingIndicator) => {
      if (indicator.resourceId === resourceId) {
        setTypingUsers((prev) => {
          const existing = prev.find((t) => t.userId === indicator.userId);
          if (existing) {
            return prev.map((t) =>
              t.userId === indicator.userId
                ? { ...t, timestamp: new Date() }
                : t,
            );
          }
          return [...prev, indicator];
        });
      }
    };

    const handleTypingStop = (data: { userId: string; resourceId: string }) => {
      if (data.resourceId === resourceId) {
        setTypingUsers((prev) => prev.filter((t) => t.userId !== data.userId));
      }
    };

    socket.on(SocketEvent.COMMENT_NEW, handleNewComment);
    socket.on(SocketEvent.COMMENT_UPDATE, handleCommentUpdate);
    socket.on(SocketEvent.COMMENT_DELETE, handleCommentDelete);
    socket.on(SocketEvent.COMMENT_REACTION, handleCommentReaction);
    socket.on("typing:start", handleTypingStart);
    socket.on("typing:stop", handleTypingStop);

    return () => {
      socket.off(SocketEvent.COMMENT_NEW, handleNewComment);
      socket.off(SocketEvent.COMMENT_UPDATE, handleCommentUpdate);
      socket.off(SocketEvent.COMMENT_DELETE, handleCommentDelete);
      socket.off(SocketEvent.COMMENT_REACTION, handleCommentReaction);
      socket.off("typing:start", handleTypingStart);
      socket.off("typing:stop", handleTypingStop);
    };
  }, [socket, isConnected, resourceType, resourceId, queryClient]);

  // Clean up stale typing indicators
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      setTypingUsers((prev) =>
        prev.filter((t) => now - new Date(t.timestamp).getTime() < 5000),
      );
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const addCommentMutation = useMutation({
    mutationFn: (data: CommentCreate) => apiClient.createComment(data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.comments.list(resourceType, resourceId),
      });
    },
  });

  const updateCommentMutation = useMutation({
    mutationFn: ({
      commentId,
      data,
    }: {
      commentId: string;
      data: CommentUpdate;
    }) => apiClient.updateComment(commentId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.comments.list(resourceType, resourceId),
      });
    },
  });

  const deleteCommentMutation = useMutation({
    mutationFn: (commentId: string) => apiClient.deleteComment(commentId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.comments.list(resourceType, resourceId),
      });
    },
  });

  const addReactionMutation = useMutation({
    mutationFn: ({
      commentId,
      reactionType,
    }: {
      commentId: string;
      reactionType: string;
    }) => apiClient.addCommentReaction(commentId, reactionType),
  });

  const removeReactionMutation = useMutation({
    mutationFn: ({
      commentId,
      reactionType,
    }: {
      commentId: string;
      reactionType: string;
    }) => apiClient.removeCommentReaction(commentId, reactionType),
  });

  const startTyping = useCallback(() => {
    if (socket && isConnected) {
      socket.emit("typing:start", { resourceId, resourceType });
    }
  }, [socket, isConnected, resourceId, resourceType]);

  const stopTyping = useCallback(() => {
    if (socket && isConnected) {
      socket.emit("typing:stop", { resourceId, resourceType });
    }
  }, [socket, isConnected, resourceId, resourceType]);

  return {
    comments: data?.data ?? [],
    total: data?.total ?? 0,
    isLoading,
    isError,
    error: error as Error | null,
    refetch,
    addComment: (content, parentId, mentions) =>
      addCommentMutation.mutateAsync({
        resourceType,
        resourceId,
        caseId,
        parentId,
        content,
        mentions,
      }),
    updateComment: (commentId, content, mentions) =>
      updateCommentMutation.mutateAsync({
        commentId,
        data: { content, mentions },
      }),
    deleteComment: (commentId) => deleteCommentMutation.mutateAsync(commentId),
    addReaction: (commentId, reactionType) =>
      addReactionMutation.mutateAsync({ commentId, reactionType }),
    removeReaction: (commentId, reactionType) =>
      removeReactionMutation.mutateAsync({ commentId, reactionType }),
    typingUsers,
    startTyping,
    stopTyping,
    isAdding: addCommentMutation.isPending,
    isUpdating: updateCommentMutation.isPending,
    isDeleting: deleteCommentMutation.isPending,
  };
}
