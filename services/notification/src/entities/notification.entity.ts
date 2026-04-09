/**
 * VERO Notification Service - Notification Entity
 * Core notification data structure for user notifications
 */

/**
 * Notification types supported by the system
 */
export enum NotificationType {
  MENTION = "MENTION",
  ASSIGNMENT = "ASSIGNMENT",
  STATUS_CHANGE = "STATUS_CHANGE",
  COMMENT_REPLY = "COMMENT_REPLY",
  DUE_REMINDER = "DUE_REMINDER",
  EVIDENCE_ADDED = "EVIDENCE_ADDED",
  HYPOTHESIS_UPDATE = "HYPOTHESIS_UPDATE",
  SYSTEM = "SYSTEM",
}

/**
 * Resource types that can be linked to notifications
 */
export enum NotificationResourceType {
  CASE = "case",
  EVIDENCE = "evidence",
  HYPOTHESIS = "hypothesis",
  COMMENT = "comment",
  USER = "user",
  SYSTEM = "system",
}

/**
 * Priority levels for notifications
 */
export enum NotificationPriority {
  LOW = "low",
  NORMAL = "normal",
  HIGH = "high",
  URGENT = "urgent",
}

/**
 * Notification entity representing a single user notification
 */
export interface Notification {
  /** Unique identifier for the notification */
  id: string;

  /** User ID who receives this notification */
  userId: string;

  /** Type of notification */
  type: NotificationType;

  /** Notification title */
  title: string;

  /** Notification body content */
  body: string;

  /** Deep link to the related resource */
  link?: string;

  /** Type of resource this notification relates to */
  resourceType?: NotificationResourceType;

  /** ID of the related resource */
  resourceId?: string;

  /** Whether the notification has been read */
  read: boolean;

  /** Timestamp when notification was read */
  readAt?: Date;

  /** Timestamp when notification was created */
  createdAt: Date;

  /** Timestamp when notification expires */
  expiresAt?: Date;

  /** Priority level of the notification */
  priority: NotificationPriority;

  /** ID of the user who triggered the notification (if applicable) */
  actorId?: string;

  /** Name of the actor for display purposes */
  actorName?: string;

  /** Additional metadata for the notification */
  metadata?: Record<string, unknown>;
}

/**
 * Database row representation for notifications
 */
export interface NotificationRow {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string;
  link: string | null;
  resource_type: string | null;
  resource_id: string | null;
  read: number;
  read_at: string | null;
  created_at: string;
  expires_at: string | null;
  priority: string;
  actor_id: string | null;
  actor_name: string | null;
  metadata: string | null;
}

/**
 * Converts a database row to a Notification entity
 */
export function rowToNotification(row: NotificationRow): Notification {
  return {
    id: row.id,
    userId: row.user_id,
    type: row.type as NotificationType,
    title: row.title,
    body: row.body,
    link: row.link ?? undefined,
    resourceType: row.resource_type as NotificationResourceType | undefined,
    resourceId: row.resource_id ?? undefined,
    read: row.read === 1,
    readAt: row.read_at ? new Date(row.read_at) : undefined,
    createdAt: new Date(row.created_at),
    expiresAt: row.expires_at ? new Date(row.expires_at) : undefined,
    priority: row.priority as NotificationPriority,
    actorId: row.actor_id ?? undefined,
    actorName: row.actor_name ?? undefined,
    metadata: row.metadata ? JSON.parse(row.metadata) : undefined,
  };
}

/**
 * Converts a Notification entity to database row format
 */
export function notificationToRow(notification: Notification): NotificationRow {
  return {
    id: notification.id,
    user_id: notification.userId,
    type: notification.type,
    title: notification.title,
    body: notification.body,
    link: notification.link ?? null,
    resource_type: notification.resourceType ?? null,
    resource_id: notification.resourceId ?? null,
    read: notification.read ? 1 : 0,
    read_at: notification.readAt?.toISOString() ?? null,
    created_at: notification.createdAt.toISOString(),
    expires_at: notification.expiresAt?.toISOString() ?? null,
    priority: notification.priority,
    actor_id: notification.actorId ?? null,
    actor_name: notification.actorName ?? null,
    metadata: notification.metadata
      ? JSON.stringify(notification.metadata)
      : null,
  };
}
