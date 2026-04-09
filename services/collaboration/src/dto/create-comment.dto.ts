/**
 * Comment DTOs
 *
 * Data Transfer Objects for comment operations
 */

import { z } from "zod";
import {
  CommentableEntityTypeSchema,
  ReactionTypeSchema,
  CommentSchema,
  CommentWithThreadSchema,
} from "../entities/comment.entity";

/**
 * DTO for creating a new comment
 */
export const CreateCommentDto = z.object({
  entityType: CommentableEntityTypeSchema,
  entityId: z.string().uuid(),
  caseId: z.string().uuid(),
  parentId: z.string().uuid().optional(),
  content: z.string().min(1).max(10000).trim(),
});

export type CreateCommentDto = z.infer<typeof CreateCommentDto>;

/**
 * DTO for updating a comment
 */
export const UpdateCommentDto = z.object({
  content: z.string().min(1).max(10000).trim(),
});

export type UpdateCommentDto = z.infer<typeof UpdateCommentDto>;

/**
 * DTO for adding a reaction to a comment
 */
export const AddReactionDto = z.object({
  type: ReactionTypeSchema,
});

export type AddReactionDto = z.infer<typeof AddReactionDto>;

/**
 * DTO for removing a reaction from a comment
 */
export const RemoveReactionDto = z.object({
  type: ReactionTypeSchema,
});

export type RemoveReactionDto = z.infer<typeof RemoveReactionDto>;

/**
 * DTO for resolving a comment thread
 */
export const ResolveCommentDto = z.object({
  resolved: z.boolean(),
});

export type ResolveCommentDto = z.infer<typeof ResolveCommentDto>;

/**
 * DTO for querying comments
 */
export const CommentQueryDto = z.object({
  entityType: CommentableEntityTypeSchema.optional(),
  entityId: z.string().uuid().optional(),
  caseId: z.string().uuid().optional(),
  authorId: z.string().uuid().optional(),
  parentId: z.string().uuid().nullable().optional(),
  isResolved: z.boolean().optional(),
  includeDeleted: z.boolean().optional().default(false),
  limit: z.coerce.number().int().positive().max(100).default(50),
  offset: z.coerce.number().int().nonnegative().default(0),
  sortBy: z.enum(["createdAt", "updatedAt"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export type CommentQueryDto = z.infer<typeof CommentQueryDto>;

/**
 * DTO for comment list response
 */
export const CommentListResponseDto = z.object({
  comments: z.array(CommentWithThreadSchema),
  total: z.number().int().nonnegative(),
  hasMore: z.boolean(),
  limit: z.number().int().positive(),
  offset: z.number().int().nonnegative(),
});

export type CommentListResponseDto = z.infer<typeof CommentListResponseDto>;

/**
 * DTO for single comment response
 */
export const CommentResponseDto = CommentWithThreadSchema.extend({
  replies: z.array(CommentWithThreadSchema).optional(),
});

export type CommentResponseDto = z.infer<typeof CommentResponseDto>;

/**
 * DTO for WebSocket comment events
 */
export const CommentEventDto = z.object({
  event: z.enum([
    "comment:new",
    "comment:updated",
    "comment:deleted",
    "comment:resolved",
    "comment:reaction",
  ]),
  data: z.object({
    comment: CommentSchema,
    caseId: z.string().uuid(),
    entityType: CommentableEntityTypeSchema,
    entityId: z.string().uuid(),
  }),
});

export type CommentEventDto = z.infer<typeof CommentEventDto>;

/**
 * Extract mentions from comment content
 * Finds @username patterns and returns user IDs if they exist
 */
export function extractMentions(
  content: string,
): Array<{ text: string; startIndex: number; endIndex: number }> {
  const mentionPattern = /@([a-zA-Z0-9._-]+)/g;
  const mentions: Array<{
    text: string;
    startIndex: number;
    endIndex: number;
  }> = [];
  let match: RegExpExecArray | null;

  while ((match = mentionPattern.exec(content)) !== null) {
    mentions.push({
      text: match[1],
      startIndex: match.index,
      endIndex: match.index + match[0].length,
    });
  }

  return mentions;
}

/**
 * Sanitize comment content
 * Removes potentially dangerous HTML while preserving mentions
 */
export function sanitizeCommentContent(content: string): string {
  return content
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<[^>]*>/g, "")
    .trim();
}
