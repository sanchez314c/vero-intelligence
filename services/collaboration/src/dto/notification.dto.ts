/**
 * Notification DTOs
 *
 * Data Transfer Objects for notification operations
 */

import { z } from "zod";
import {
  NotificationTypeSchema,
  NotificationPrioritySchema,
  NotificationMetadataSchema,
  NotificationSchema,
} from "../entities/notification.entity";

/**
 * DTO for creating a notification
 */
export const CreateNotificationDto = z.object({
  type: NotificationTypeSchema,
  priority: NotificationPrioritySchema.optional().default("NORMAL"),
  userId: z.string().uuid(),
  title: z.string().min(1).max(200).trim(),
  message: z.string().min(1).max(1000).trim(),
  metadata: NotificationMetadataSchema.optional(),
  expiresAt: z.coerce.date().optional(),
});

export type CreateNotificationDto = z.infer<typeof CreateNotificationDto>;

/**
 * DTO for creating bulk notifications
 */
export const CreateBulkNotificationDto = z.object({
  type: NotificationTypeSchema,
  priority: NotificationPrioritySchema.optional().default("NORMAL"),
  userIds: z.array(z.string().uuid()).min(1).max(1000),
  title: z.string().min(1).max(200).trim(),
  message: z.string().min(1).max(1000).trim(),
  metadata: NotificationMetadataSchema.optional(),
  expiresAt: z.coerce.date().optional(),
});

export type CreateBulkNotificationDto = z.infer<
  typeof CreateBulkNotificationDto
>;

/**
 * DTO for querying notifications
 */
export const NotificationQueryDto = z.object({
  types: z
    .string()
    .optional()
    .transform((val) => {
      if (!val) return undefined;
      return val.split(",").map((t) => t.trim()) as Array<
        z.infer<typeof NotificationTypeSchema>
      >;
    }),
  isRead: z.coerce.boolean().optional(),
  priority: NotificationPrioritySchema.optional(),
  since: z.coerce.date().optional(),
  limit: z.coerce.number().int().positive().max(100).default(50),
  offset: z.coerce.number().int().nonnegative().default(0),
});

export type NotificationQueryDto = z.infer<typeof NotificationQueryDto>;

/**
 * DTO for notification list response
 */
export const NotificationListResponseDto = z.object({
  notifications: z.array(NotificationSchema),
  total: z.number().int().nonnegative(),
  unreadCount: z.number().int().nonnegative(),
  hasMore: z.boolean(),
  limit: z.number().int().positive(),
  offset: z.number().int().nonnegative(),
});

export type NotificationListResponseDto = z.infer<
  typeof NotificationListResponseDto
>;

/**
 * DTO for marking notifications as read
 */
export const MarkReadDto = z.object({
  notificationIds: z.array(z.string().uuid()).min(1).max(100),
});

export type MarkReadDto = z.infer<typeof MarkReadDto>;

/**
 * DTO for marking all notifications as read
 */
export const MarkAllReadDto = z.object({
  types: z.array(NotificationTypeSchema).optional(),
  before: z.coerce.date().optional(),
});

export type MarkAllReadDto = z.infer<typeof MarkAllReadDto>;

/**
 * DTO for dismissing notifications
 */
export const DismissNotificationDto = z.object({
  notificationIds: z.array(z.string().uuid()).min(1).max(100),
});

export type DismissNotificationDto = z.infer<typeof DismissNotificationDto>;

/**
 * DTO for notification count response
 */
export const NotificationCountResponseDto = z.object({
  total: z.number().int().nonnegative(),
  unread: z.number().int().nonnegative(),
  byType: z.record(z.string(), z.number().int().nonnegative()),
  byPriority: z.record(z.string(), z.number().int().nonnegative()),
});

export type NotificationCountResponseDto = z.infer<
  typeof NotificationCountResponseDto
>;

/**
 * DTO for notification preferences
 */
export const NotificationPreferencesDto = z.object({
  emailNotifications: z.boolean().default(true),
  pushNotifications: z.boolean().default(true),
  digestFrequency: z.enum(["none", "daily", "weekly"]).default("none"),
  mutedTypes: z.array(NotificationTypeSchema).default([]),
  quietHours: z
    .object({
      enabled: z.boolean().default(false),
      start: z
        .string()
        .regex(/^\d{2}:\d{2}$/)
        .default("22:00"),
      end: z
        .string()
        .regex(/^\d{2}:\d{2}$/)
        .default("08:00"),
      timezone: z.string().default("UTC"),
    })
    .optional(),
});

export type NotificationPreferencesDto = z.infer<
  typeof NotificationPreferencesDto
>;

/**
 * DTO for WebSocket notification events
 */
export const NotificationEventDto = z.object({
  event: z.literal("notification:new"),
  data: z.object({
    notification: NotificationSchema,
    unreadCount: z.number().int().nonnegative(),
  }),
});

export type NotificationEventDto = z.infer<typeof NotificationEventDto>;

/**
 * DTO for notification subscription
 */
export const NotificationSubscriptionDto = z.object({
  types: z.array(NotificationTypeSchema).optional(),
  priorities: z.array(NotificationPrioritySchema).optional(),
});

export type NotificationSubscriptionDto = z.infer<
  typeof NotificationSubscriptionDto
>;

/**
 * Build notification title based on type
 */
export function buildNotificationTitle(
  type: z.infer<typeof NotificationTypeSchema>,
  actorName?: string,
): string {
  const titles: Record<z.infer<typeof NotificationTypeSchema>, string> = {
    MENTION: actorName ? `${actorName} mentioned you` : "You were mentioned",
    ASSIGNMENT: actorName ? `${actorName} assigned you` : "New assignment",
    STATUS_CHANGE: "Status updated",
    COMMENT_REPLY: actorName
      ? `${actorName} replied to your comment`
      : "New reply",
    DUE_SOON: "Due date approaching",
    OVERDUE: "Task overdue",
    CASE_SHARED: actorName
      ? `${actorName} shared a case with you`
      : "Case shared with you",
    EVIDENCE_ADDED: "New evidence added",
    HYPOTHESIS_UPDATED: "Hypothesis updated",
    SYSTEM_ALERT: "System notification",
    AGENT_COMPLETED: "Agent task completed",
    AGENT_FAILED: "Agent task failed",
  };

  return titles[type] || "New notification";
}

/**
 * Build notification message based on type and metadata
 */
export function buildNotificationMessage(
  type: z.infer<typeof NotificationTypeSchema>,
  metadata: z.infer<typeof NotificationMetadataSchema>,
): string {
  switch (type) {
    case "MENTION":
      return metadata.excerpt
        ? `"${metadata.excerpt.slice(0, 100)}${metadata.excerpt.length > 100 ? "..." : ""}"`
        : "Check the comment for details";
    case "ASSIGNMENT":
      return metadata.caseName
        ? `You have been assigned to case "${metadata.caseName}"`
        : "You have been assigned to a case";
    case "STATUS_CHANGE":
      return `Status changed from ${metadata.previousStatus || "unknown"} to ${metadata.newStatus || "unknown"}`;
    case "COMMENT_REPLY":
      return metadata.excerpt
        ? `"${metadata.excerpt.slice(0, 100)}${metadata.excerpt.length > 100 ? "..." : ""}"`
        : "View the reply";
    case "DUE_SOON":
      return metadata.dueDate
        ? `Due on ${metadata.dueDate.toLocaleDateString()}`
        : "Task is due soon";
    case "OVERDUE":
      return metadata.dueDate
        ? `Was due on ${metadata.dueDate.toLocaleDateString()}`
        : "Task is overdue";
    case "CASE_SHARED":
      return metadata.caseName
        ? `"${metadata.caseName}" is now shared with you`
        : "A case has been shared with you";
    case "EVIDENCE_ADDED":
      return metadata.caseName
        ? `New evidence added to "${metadata.caseName}"`
        : "New evidence has been added";
    case "HYPOTHESIS_UPDATED":
      return metadata.caseName
        ? `Hypothesis updated in "${metadata.caseName}"`
        : "A hypothesis has been updated";
    case "SYSTEM_ALERT":
      return metadata.summary || "Please check the system for updates";
    case "AGENT_COMPLETED":
      return metadata.agentType
        ? `${metadata.agentType} agent completed successfully`
        : "Agent task completed successfully";
    case "AGENT_FAILED":
      return metadata.agentType
        ? `${metadata.agentType} agent encountered an error`
        : "Agent task failed";
    default:
      return "You have a new notification";
  }
}
