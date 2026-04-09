/**
 * Notification Entity
 *
 * Represents in-app notifications for users
 */

import { z } from "zod";

/**
 * Notification types
 */
export const NotificationType = {
  MENTION: "MENTION",
  ASSIGNMENT: "ASSIGNMENT",
  STATUS_CHANGE: "STATUS_CHANGE",
  COMMENT_REPLY: "COMMENT_REPLY",
  DUE_SOON: "DUE_SOON",
  OVERDUE: "OVERDUE",
  CASE_SHARED: "CASE_SHARED",
  EVIDENCE_ADDED: "EVIDENCE_ADDED",
  HYPOTHESIS_UPDATED: "HYPOTHESIS_UPDATED",
  SYSTEM_ALERT: "SYSTEM_ALERT",
  AGENT_COMPLETED: "AGENT_COMPLETED",
  AGENT_FAILED: "AGENT_FAILED",
} as const;

export type NotificationType =
  (typeof NotificationType)[keyof typeof NotificationType];

export const NotificationTypeSchema = z.enum([
  "MENTION",
  "ASSIGNMENT",
  "STATUS_CHANGE",
  "COMMENT_REPLY",
  "DUE_SOON",
  "OVERDUE",
  "CASE_SHARED",
  "EVIDENCE_ADDED",
  "HYPOTHESIS_UPDATED",
  "SYSTEM_ALERT",
  "AGENT_COMPLETED",
  "AGENT_FAILED",
]);

/**
 * Notification priority levels
 */
export const NotificationPriority = {
  LOW: "LOW",
  NORMAL: "NORMAL",
  HIGH: "HIGH",
  URGENT: "URGENT",
} as const;

export type NotificationPriority =
  (typeof NotificationPriority)[keyof typeof NotificationPriority];

export const NotificationPrioritySchema = z.enum([
  "LOW",
  "NORMAL",
  "HIGH",
  "URGENT",
]);

/**
 * Notification metadata schema
 */
export const NotificationMetadataSchema = z
  .object({
    // Reference entities
    caseId: z.string().uuid().optional(),
    caseName: z.string().optional(),
    evidenceId: z.string().uuid().optional(),
    hypothesisId: z.string().uuid().optional(),
    commentId: z.string().uuid().optional(),

    // Actor info
    actorId: z.string().uuid().optional(),
    actorName: z.string().optional(),
    actorAvatarUrl: z.string().url().optional(),

    // Status changes
    previousStatus: z.string().optional(),
    newStatus: z.string().optional(),

    // Due dates
    dueDate: z.coerce.date().optional(),

    // Agent info
    agentTaskId: z.string().uuid().optional(),
    agentType: z.string().optional(),

    // Custom action URL
    actionUrl: z.string().optional(),

    // Additional context
    excerpt: z.string().max(500).optional(),
    summary: z.string().max(500).optional(),
  })
  .passthrough();

export type NotificationMetadata = z.infer<typeof NotificationMetadataSchema>;

/**
 * Notification entity schema
 */
export const NotificationSchema = z.object({
  id: z.string().uuid(),
  type: NotificationTypeSchema,
  priority: NotificationPrioritySchema.default("NORMAL"),
  userId: z.string().uuid(),
  organizationId: z.string().uuid(),
  title: z.string().min(1).max(200),
  message: z.string().min(1).max(1000),
  metadata: NotificationMetadataSchema.default({}),
  isRead: z.boolean().default(false),
  readAt: z.coerce.date().nullable(),
  isDismissed: z.boolean().default(false),
  dismissedAt: z.coerce.date().nullable(),
  expiresAt: z.coerce.date().nullable(),
  createdAt: z.coerce.date(),
});

export type Notification = z.infer<typeof NotificationSchema>;

/**
 * Schema for creating a notification
 */
export const CreateNotificationSchema = z.object({
  type: NotificationTypeSchema,
  priority: NotificationPrioritySchema.optional(),
  userId: z.string().uuid(),
  title: z.string().min(1).max(200),
  message: z.string().min(1).max(1000),
  metadata: NotificationMetadataSchema.optional(),
  expiresAt: z.coerce.date().optional(),
});

export type CreateNotification = z.infer<typeof CreateNotificationSchema>;

/**
 * Schema for bulk notification creation
 */
export const CreateBulkNotificationSchema = z.object({
  type: NotificationTypeSchema,
  priority: NotificationPrioritySchema.optional(),
  userIds: z.array(z.string().uuid()).min(1),
  title: z.string().min(1).max(200),
  message: z.string().min(1).max(1000),
  metadata: NotificationMetadataSchema.optional(),
  expiresAt: z.coerce.date().optional(),
});

export type CreateBulkNotification = z.infer<
  typeof CreateBulkNotificationSchema
>;

/**
 * Notification query filters
 */
export const NotificationQuerySchema = z.object({
  userId: z.string().uuid(),
  types: z.array(NotificationTypeSchema).optional(),
  isRead: z.boolean().optional(),
  priority: NotificationPrioritySchema.optional(),
  since: z.coerce.date().optional(),
  limit: z.number().int().positive().max(100).default(50),
  offset: z.number().int().nonnegative().default(0),
});

export type NotificationQuery = z.infer<typeof NotificationQuerySchema>;

/**
 * Notification list response
 */
export const NotificationListSchema = z.object({
  notifications: z.array(NotificationSchema),
  total: z.number().int().nonnegative(),
  unreadCount: z.number().int().nonnegative(),
  hasMore: z.boolean(),
});

export type NotificationList = z.infer<typeof NotificationListSchema>;

/**
 * Notification count response
 */
export const NotificationCountSchema = z.object({
  total: z.number().int().nonnegative(),
  unread: z.number().int().nonnegative(),
  byType: z.record(NotificationTypeSchema, z.number().int().nonnegative()),
  byPriority: z.record(
    NotificationPrioritySchema,
    z.number().int().nonnegative(),
  ),
});

export type NotificationCount = z.infer<typeof NotificationCountSchema>;

/**
 * SQL table definition for notifications
 */
export const NOTIFICATION_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY NOT NULL,
  type TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'NORMAL',
  user_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  metadata TEXT NOT NULL DEFAULT '{}',
  is_read INTEGER NOT NULL DEFAULT 0,
  read_at TEXT,
  is_dismissed INTEGER NOT NULL DEFAULT 0,
  dismissed_at TEXT,
  expires_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_user_type ON notifications(user_id, type);
CREATE INDEX IF NOT EXISTS idx_notifications_created ON notifications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_expires ON notifications(expires_at);
`;

/**
 * Map database row to Notification entity
 */
export function mapRowToNotification(
  row: Record<string, unknown>,
): Notification {
  return NotificationSchema.parse({
    id: row["id"],
    type: row["type"],
    priority: row["priority"],
    userId: row["user_id"],
    organizationId: row["organization_id"],
    title: row["title"],
    message: row["message"],
    metadata: JSON.parse((row["metadata"] as string) || "{}"),
    isRead: Boolean(row["is_read"]),
    readAt: row["read_at"] || null,
    isDismissed: Boolean(row["is_dismissed"]),
    dismissedAt: row["dismissed_at"] || null,
    expiresAt: row["expires_at"] || null,
    createdAt: row["created_at"],
  });
}

/**
 * Map Notification entity to database row
 */
export function mapNotificationToRow(
  notification: Partial<Notification>,
): Record<string, unknown> {
  const row: Record<string, unknown> = {};

  if (notification.id !== undefined) row["id"] = notification.id;
  if (notification.type !== undefined) row["type"] = notification.type;
  if (notification.priority !== undefined)
    row["priority"] = notification.priority;
  if (notification.userId !== undefined) row["user_id"] = notification.userId;
  if (notification.organizationId !== undefined)
    row["organization_id"] = notification.organizationId;
  if (notification.title !== undefined) row["title"] = notification.title;
  if (notification.message !== undefined) row["message"] = notification.message;
  if (notification.metadata !== undefined)
    row["metadata"] = JSON.stringify(notification.metadata);
  if (notification.isRead !== undefined)
    row["is_read"] = notification.isRead ? 1 : 0;
  if (notification.readAt !== undefined)
    row["read_at"] = notification.readAt?.toISOString() ?? null;
  if (notification.isDismissed !== undefined)
    row["is_dismissed"] = notification.isDismissed ? 1 : 0;
  if (notification.dismissedAt !== undefined)
    row["dismissed_at"] = notification.dismissedAt?.toISOString() ?? null;
  if (notification.expiresAt !== undefined)
    row["expires_at"] = notification.expiresAt?.toISOString() ?? null;
  if (notification.createdAt !== undefined)
    row["created_at"] = notification.createdAt.toISOString();

  return row;
}

/**
 * Get notification icon based on type
 */
export function getNotificationIcon(type: NotificationType): string {
  const icons: Record<NotificationType, string> = {
    MENTION: "@",
    ASSIGNMENT: "\u{1F4CB}",
    STATUS_CHANGE: "\u{1F504}",
    COMMENT_REPLY: "\u{1F4AC}",
    DUE_SOON: "\u23F0",
    OVERDUE: "\u26A0",
    CASE_SHARED: "\u{1F91D}",
    EVIDENCE_ADDED: "\u{1F4CE}",
    HYPOTHESIS_UPDATED: "\u{1F4A1}",
    SYSTEM_ALERT: "\u{1F514}",
    AGENT_COMPLETED: "\u2705",
    AGENT_FAILED: "\u274C",
  };
  return icons[type] || "\u{1F514}";
}

/**
 * Determine if notification should trigger push
 */
export function shouldPushNotification(notification: Notification): boolean {
  const pushTypes: NotificationType[] = [
    "MENTION",
    "ASSIGNMENT",
    "DUE_SOON",
    "OVERDUE",
    "SYSTEM_ALERT",
  ];
  const pushPriorities: NotificationPriority[] = ["HIGH", "URGENT"];

  return (
    pushTypes.includes(notification.type) ||
    pushPriorities.includes(notification.priority)
  );
}
