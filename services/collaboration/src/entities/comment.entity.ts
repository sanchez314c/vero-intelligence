/**
 * Comment Entity
 *
 * Represents a threaded comment on any entity in VERO
 * (cases, evidence, hypotheses, graph nodes)
 */

import { z } from "zod";

/**
 * Entity types that can receive comments
 */
export const CommentableEntityType = {
  CASE: "CASE",
  EVIDENCE: "EVIDENCE",
  HYPOTHESIS: "HYPOTHESIS",
  GRAPH_NODE: "GRAPH_NODE",
  TIMELINE_EVENT: "TIMELINE_EVENT",
} as const;

export type CommentableEntityType =
  (typeof CommentableEntityType)[keyof typeof CommentableEntityType];

export const CommentableEntityTypeSchema = z.enum([
  "CASE",
  "EVIDENCE",
  "HYPOTHESIS",
  "GRAPH_NODE",
  "TIMELINE_EVENT",
]);

/**
 * Reaction types for comments
 */
export const ReactionType = {
  THUMBS_UP: "THUMBS_UP",
  THUMBS_DOWN: "THUMBS_DOWN",
  QUESTION: "QUESTION",
  IMPORTANT: "IMPORTANT",
  IDEA: "IDEA",
} as const;

export type ReactionType = (typeof ReactionType)[keyof typeof ReactionType];

export const ReactionTypeSchema = z.enum([
  "THUMBS_UP",
  "THUMBS_DOWN",
  "QUESTION",
  "IMPORTANT",
  "IDEA",
]);

/**
 * Reaction emoji mapping
 */
export const ReactionEmoji: Record<ReactionType, string> = {
  THUMBS_UP: "\u{1F44D}",
  THUMBS_DOWN: "\u{1F44E}",
  QUESTION: "\u2753",
  IMPORTANT: "\u2757",
  IDEA: "\u{1F4A1}",
};

/**
 * Reaction schema
 */
export const ReactionSchema = z.object({
  type: ReactionTypeSchema,
  userId: z.string().uuid(),
  createdAt: z.coerce.date(),
});

export type Reaction = z.infer<typeof ReactionSchema>;

/**
 * Mention schema for @mentions in comments
 */
export const MentionSchema = z.object({
  userId: z.string().uuid(),
  startIndex: z.number().int().nonnegative(),
  endIndex: z.number().int().positive(),
});

export type Mention = z.infer<typeof MentionSchema>;

/**
 * Comment entity schema
 */
export const CommentSchema = z.object({
  id: z.string().uuid(),
  entityType: CommentableEntityTypeSchema,
  entityId: z.string().uuid(),
  caseId: z.string().uuid(),
  organizationId: z.string().uuid(),
  authorId: z.string().uuid(),
  parentId: z.string().uuid().nullable(),
  content: z.string().min(1).max(10000),
  mentions: z.array(MentionSchema).default([]),
  reactions: z.array(ReactionSchema).default([]),
  isResolved: z.boolean().default(false),
  resolvedBy: z.string().uuid().nullable(),
  resolvedAt: z.coerce.date().nullable(),
  isEdited: z.boolean().default(false),
  editedAt: z.coerce.date().nullable(),
  deletedAt: z.coerce.date().nullable(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export type Comment = z.infer<typeof CommentSchema>;

/**
 * Comment with thread info (includes reply count)
 */
export const CommentWithThreadSchema = CommentSchema.extend({
  replyCount: z.number().int().nonnegative().default(0),
  authorName: z.string().optional(),
  authorAvatarUrl: z.string().url().optional(),
});

export type CommentWithThread = z.infer<typeof CommentWithThreadSchema>;

/**
 * Schema for creating a comment
 */
export const CreateCommentSchema = z.object({
  entityType: CommentableEntityTypeSchema,
  entityId: z.string().uuid(),
  caseId: z.string().uuid(),
  parentId: z.string().uuid().optional(),
  content: z.string().min(1).max(10000),
  mentions: z.array(z.string().uuid()).optional(),
});

export type CreateComment = z.infer<typeof CreateCommentSchema>;

/**
 * Schema for updating a comment
 */
export const UpdateCommentSchema = z.object({
  content: z.string().min(1).max(10000),
  mentions: z.array(z.string().uuid()).optional(),
});

export type UpdateComment = z.infer<typeof UpdateCommentSchema>;

/**
 * Schema for adding a reaction
 */
export const AddReactionSchema = z.object({
  type: ReactionTypeSchema,
});

export type AddReaction = z.infer<typeof AddReactionSchema>;

/**
 * SQL table definition for comments
 */
export const COMMENT_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS comments (
  id TEXT PRIMARY KEY NOT NULL,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('CASE', 'EVIDENCE', 'HYPOTHESIS', 'GRAPH_NODE', 'TIMELINE_EVENT')),
  entity_id TEXT NOT NULL,
  case_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  author_id TEXT NOT NULL,
  parent_id TEXT,
  content TEXT NOT NULL,
  mentions TEXT NOT NULL DEFAULT '[]',
  reactions TEXT NOT NULL DEFAULT '[]',
  is_resolved INTEGER NOT NULL DEFAULT 0,
  resolved_by TEXT,
  resolved_at TEXT,
  is_edited INTEGER NOT NULL DEFAULT 0,
  edited_at TEXT,
  deleted_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
  FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
  FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (parent_id) REFERENCES comments(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_comments_entity ON comments(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_comments_case ON comments(case_id);
CREATE INDEX IF NOT EXISTS idx_comments_author ON comments(author_id);
CREATE INDEX IF NOT EXISTS idx_comments_parent ON comments(parent_id);
CREATE INDEX IF NOT EXISTS idx_comments_resolved ON comments(is_resolved);
CREATE INDEX IF NOT EXISTS idx_comments_deleted ON comments(deleted_at);
`;

/**
 * Map database row to Comment entity
 */
export function mapRowToComment(row: Record<string, unknown>): Comment {
  return CommentSchema.parse({
    id: row["id"],
    entityType: row["entity_type"],
    entityId: row["entity_id"],
    caseId: row["case_id"],
    organizationId: row["organization_id"],
    authorId: row["author_id"],
    parentId: row["parent_id"] || null,
    content: row["content"],
    mentions: JSON.parse((row["mentions"] as string) || "[]"),
    reactions: JSON.parse((row["reactions"] as string) || "[]"),
    isResolved: Boolean(row["is_resolved"]),
    resolvedBy: row["resolved_by"] || null,
    resolvedAt: row["resolved_at"] || null,
    isEdited: Boolean(row["is_edited"]),
    editedAt: row["edited_at"] || null,
    deletedAt: row["deleted_at"] || null,
    createdAt: row["created_at"],
    updatedAt: row["updated_at"],
  });
}

/**
 * Map Comment entity to database row
 */
export function mapCommentToRow(
  comment: Partial<Comment>,
): Record<string, unknown> {
  const row: Record<string, unknown> = {};

  if (comment.id !== undefined) row["id"] = comment.id;
  if (comment.entityType !== undefined) row["entity_type"] = comment.entityType;
  if (comment.entityId !== undefined) row["entity_id"] = comment.entityId;
  if (comment.caseId !== undefined) row["case_id"] = comment.caseId;
  if (comment.organizationId !== undefined)
    row["organization_id"] = comment.organizationId;
  if (comment.authorId !== undefined) row["author_id"] = comment.authorId;
  if (comment.parentId !== undefined) row["parent_id"] = comment.parentId;
  if (comment.content !== undefined) row["content"] = comment.content;
  if (comment.mentions !== undefined)
    row["mentions"] = JSON.stringify(comment.mentions);
  if (comment.reactions !== undefined)
    row["reactions"] = JSON.stringify(comment.reactions);
  if (comment.isResolved !== undefined)
    row["is_resolved"] = comment.isResolved ? 1 : 0;
  if (comment.resolvedBy !== undefined) row["resolved_by"] = comment.resolvedBy;
  if (comment.resolvedAt !== undefined)
    row["resolved_at"] = comment.resolvedAt?.toISOString() ?? null;
  if (comment.isEdited !== undefined)
    row["is_edited"] = comment.isEdited ? 1 : 0;
  if (comment.editedAt !== undefined)
    row["edited_at"] = comment.editedAt?.toISOString() ?? null;
  if (comment.deletedAt !== undefined)
    row["deleted_at"] = comment.deletedAt?.toISOString() ?? null;
  if (comment.createdAt !== undefined)
    row["created_at"] = comment.createdAt.toISOString();
  if (comment.updatedAt !== undefined)
    row["updated_at"] = comment.updatedAt.toISOString();

  return row;
}
