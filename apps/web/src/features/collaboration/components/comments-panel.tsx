/**
 * CommentsPanel Component
 * Discussion threads with replies and reactions
 */

"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { clsx } from "clsx";
import { formatDistanceToNow } from "date-fns";
import {
  MessageSquare,
  Reply,
  MoreHorizontal,
  Edit2,
  Trash2,
  Loader2,
} from "lucide-react";
import { useComments } from "../hooks/use-comments";
import { CommentInput } from "./comment-input";
import type { Comment, ResourceType, ReactionType } from "../types";
import { REACTION_EMOJIS } from "../types";

interface CommentsPanelProps {
  resourceType: ResourceType;
  resourceId: string;
  caseId: string;
  className?: string;
}

export function CommentsPanel({
  resourceType,
  resourceId,
  caseId,
  className,
}: CommentsPanelProps) {
  const {
    comments,
    total,
    isLoading,
    typingUsers,
    addComment,
    updateComment,
    deleteComment,
    addReaction,
    removeReaction,
    startTyping,
    stopTyping,
    isAdding,
  } = useComments({ resourceType, resourceId, caseId });

  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  const handleSubmit = async (content: string, mentions?: string[]) => {
    if (replyingTo) {
      await addComment(content, replyingTo, mentions);
      setReplyingTo(null);
    } else {
      await addComment(content, undefined, mentions);
    }
  };

  const handleUpdate = async (
    commentId: string,
    content: string,
    mentions?: string[],
  ) => {
    await updateComment(commentId, content, mentions);
    setEditingId(null);
  };

  if (isLoading) {
    return (
      <div className={clsx("flex items-center justify-center py-8", className)}>
        <Loader2 className="w-6 h-6 text-vero-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className={clsx("flex flex-col h-full", className)}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-surface-700">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-surface-400" />
          <span className="text-sm font-medium text-white">
            Comments ({total})
          </span>
        </div>
      </div>

      {/* Comments list */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {comments.length === 0 ? (
          <div className="text-center py-8 text-surface-500">
            <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No comments yet</p>
            <p className="text-xs mt-1">Start the conversation</p>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {comments.map((comment) => (
              <CommentItem
                key={comment.id}
                comment={comment}
                isEditing={editingId === comment.id}
                onReply={() => setReplyingTo(comment.id)}
                onEdit={() => setEditingId(comment.id)}
                onCancelEdit={() => setEditingId(null)}
                onSaveEdit={(content, mentions) =>
                  handleUpdate(comment.id, content, mentions)
                }
                onDelete={() => deleteComment(comment.id)}
                onAddReaction={(type) => addReaction(comment.id, type)}
                onRemoveReaction={(type) => removeReaction(comment.id, type)}
              />
            ))}
          </AnimatePresence>
        )}

        {/* Typing indicators */}
        {typingUsers.length > 0 && (
          <div className="flex items-center gap-2 text-xs text-surface-500">
            <div className="flex -space-x-1">
              {typingUsers.slice(0, 3).map((user) => (
                <div
                  key={user.userId}
                  className="w-5 h-5 rounded-full bg-surface-600 flex items-center justify-center text-2xs text-white"
                >
                  {user.userName.charAt(0)}
                </div>
              ))}
            </div>
            <span>
              {typingUsers.map((u) => u.userName).join(", ")}{" "}
              {typingUsers.length === 1 ? "is" : "are"} typing...
            </span>
          </div>
        )}
      </div>

      {/* Reply indicator */}
      {replyingTo && (
        <div className="px-4 py-2 bg-surface-800 border-t border-surface-700 flex items-center justify-between">
          <span className="text-xs text-surface-400">Replying to comment</span>
          <button
            onClick={() => setReplyingTo(null)}
            className="text-xs text-surface-400 hover:text-surface-300"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Input */}
      <div className="p-4 border-t border-surface-700">
        <CommentInput
          onSubmit={handleSubmit}
          onTypingStart={startTyping}
          onTypingStop={stopTyping}
          isSubmitting={isAdding}
          placeholder={replyingTo ? "Write a reply..." : "Add a comment..."}
        />
      </div>
    </div>
  );
}

interface CommentItemProps {
  comment: Comment;
  isEditing: boolean;
  onReply: () => void;
  onEdit: () => void;
  onCancelEdit: () => void;
  onSaveEdit: (content: string, mentions?: string[]) => void;
  onDelete: () => void;
  onAddReaction: (type: ReactionType) => void;
  onRemoveReaction: (type: ReactionType) => void;
  depth?: number;
}

function CommentItem({
  comment,
  isEditing,
  onReply,
  onEdit,
  onCancelEdit,
  onSaveEdit,
  onDelete,
  onAddReaction,
  onRemoveReaction,
  depth = 0,
}: CommentItemProps) {
  const [showActions, setShowActions] = useState(false);
  const [showReactions, setShowReactions] = useState(false);

  const reactionCounts = comment.reactions.reduce(
    (acc, r) => {
      acc[r.type] = (acc[r.type] || 0) + 1;
      return acc;
    },
    {} as Record<ReactionType, number>,
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className={clsx(
        "group",
        depth > 0 && "ml-8 pl-4 border-l-2 border-surface-700",
      )}
    >
      {/* Comment content */}
      <div className="flex gap-3">
        {/* Avatar */}
        {comment.userAvatar ? (
          <img
            src={comment.userAvatar}
            alt={comment.userName}
            className="w-8 h-8 rounded-full object-cover flex-shrink-0"
          />
        ) : (
          <div className="w-8 h-8 rounded-full bg-vero-600 flex items-center justify-center text-xs font-medium text-white flex-shrink-0">
            {comment.userName.charAt(0).toUpperCase()}
          </div>
        )}

        <div className="flex-1 min-w-0">
          {/* Header */}
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-white">
              {comment.userName}
            </span>
            <span className="text-xs text-surface-500">
              {formatDistanceToNow(new Date(comment.createdAt), {
                addSuffix: true,
              })}
            </span>
            {comment.isEdited && (
              <span className="text-xs text-surface-500">(edited)</span>
            )}
          </div>

          {/* Content or edit form */}
          {isEditing ? (
            <div className="mt-2">
              <CommentInput
                initialValue={comment.content}
                onSubmit={(content, mentions) => onSaveEdit(content, mentions)}
                onCancel={onCancelEdit}
                isSubmitting={false}
                placeholder="Edit comment..."
                showCancel
              />
            </div>
          ) : (
            <div className="mt-1 text-sm text-surface-300 whitespace-pre-wrap">
              {comment.content}
            </div>
          )}

          {/* Actions */}
          {!isEditing && (
            <div className="flex items-center gap-3 mt-2">
              {/* Reactions */}
              {Object.keys(reactionCounts).length > 0 && (
                <div className="flex items-center gap-1">
                  {Object.entries(reactionCounts).map(([type, count]) => (
                    <button
                      key={type}
                      onClick={() => onRemoveReaction(type as ReactionType)}
                      className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-surface-700 hover:bg-surface-600 text-xs transition-colors"
                    >
                      <span>{REACTION_EMOJIS[type as ReactionType]}</span>
                      <span className="text-surface-400">{count}</span>
                    </button>
                  ))}
                </div>
              )}

              {/* Add reaction button */}
              <div className="relative">
                <button
                  onClick={() => setShowReactions(!showReactions)}
                  className="text-xs text-surface-500 hover:text-surface-300 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  + React
                </button>
                {showReactions && (
                  <div className="absolute left-0 bottom-full mb-1 flex items-center gap-1 p-1 bg-surface-700 rounded-lg shadow-lg z-10">
                    {Object.entries(REACTION_EMOJIS).map(([type, emoji]) => (
                      <button
                        key={type}
                        onClick={() => {
                          onAddReaction(type as ReactionType);
                          setShowReactions(false);
                        }}
                        className="p-1 hover:bg-surface-600 rounded transition-colors"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Reply */}
              <button
                onClick={onReply}
                className="flex items-center gap-1 text-xs text-surface-500 hover:text-surface-300 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <Reply className="w-3 h-3" />
                Reply
              </button>

              {/* More actions */}
              <div className="relative ml-auto">
                <button
                  onClick={() => setShowActions(!showActions)}
                  className="p-1 rounded opacity-0 group-hover:opacity-100 hover:bg-surface-700 transition-all"
                >
                  <MoreHorizontal className="w-4 h-4 text-surface-400" />
                </button>
                {showActions && (
                  <div className="absolute right-0 top-full mt-1 w-32 bg-surface-700 rounded-lg shadow-lg overflow-hidden z-10">
                    <button
                      onClick={() => {
                        onEdit();
                        setShowActions(false);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-surface-300 hover:bg-surface-600 transition-colors"
                    >
                      <Edit2 className="w-3 h-3" />
                      Edit
                    </button>
                    <button
                      onClick={() => {
                        onDelete();
                        setShowActions(false);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-400 hover:bg-surface-600 transition-colors"
                    >
                      <Trash2 className="w-3 h-3" />
                      Delete
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Replies */}
      {comment.replies && comment.replies.length > 0 && (
        <div className="mt-4 space-y-4">
          {comment.replies.map((reply) => (
            <CommentItem
              key={reply.id}
              comment={reply}
              isEditing={false}
              onReply={() => {}}
              onEdit={() => {}}
              onCancelEdit={() => {}}
              onSaveEdit={() => {}}
              onDelete={() => {}}
              onAddReaction={() => {}}
              onRemoveReaction={() => {}}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </motion.div>
  );
}
