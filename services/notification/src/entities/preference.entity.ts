/**
 * VERO Notification Service - Preference Entity
 * User notification preferences and settings
 */

import { NotificationType } from "./notification.entity";

/**
 * Delivery channel for notifications
 */
export enum DeliveryChannel {
  IN_APP = "in_app",
  EMAIL = "email",
  PUSH = "push",
}

/**
 * Digest frequency options
 */
export enum DigestFrequency {
  NONE = "none",
  HOURLY = "hourly",
  DAILY = "daily",
  WEEKLY = "weekly",
}

/**
 * Settings for a specific notification type
 */
export interface NotificationTypeSetting {
  /** Whether this notification type is enabled */
  enabled: boolean;

  /** Whether to send email for this type */
  emailEnabled: boolean;

  /** Whether to include in digest instead of immediate */
  digestOnly: boolean;
}

/**
 * Quiet hours configuration
 */
export interface QuietHours {
  /** Whether quiet hours are enabled */
  enabled: boolean;

  /** Start time in 24-hour format (HH:MM) */
  startTime: string;

  /** End time in 24-hour format (HH:MM) */
  endTime: string;

  /** Timezone for quiet hours */
  timezone: string;

  /** Days of week when quiet hours apply (0=Sunday, 6=Saturday) */
  daysOfWeek: number[];
}

/**
 * User notification preferences
 */
export interface NotificationPreference {
  /** Unique identifier */
  id: string;

  /** User ID these preferences belong to */
  userId: string;

  /** Global email notifications toggle */
  emailEnabled: boolean;

  /** User's email address for notifications */
  emailAddress?: string;

  /** Per-type notification settings */
  typeSettings: Record<NotificationType, NotificationTypeSetting>;

  /** Quiet hours configuration */
  quietHours: QuietHours;

  /** Digest frequency setting */
  digestFrequency: DigestFrequency;

  /** Preferred digest delivery time (HH:MM) */
  digestTime: string;

  /** Whether to receive system announcements */
  systemAnnouncementsEnabled: boolean;

  /** Timestamp when preferences were created */
  createdAt: Date;

  /** Timestamp when preferences were last updated */
  updatedAt: Date;
}

/**
 * Database row representation for preferences
 */
export interface PreferenceRow {
  id: string;
  user_id: string;
  email_enabled: number;
  email_address: string | null;
  type_settings: string;
  quiet_hours: string;
  digest_frequency: string;
  digest_time: string;
  system_announcements_enabled: number;
  created_at: string;
  updated_at: string;
}

/**
 * Default notification type settings
 */
export function getDefaultTypeSettings(): Record<
  NotificationType,
  NotificationTypeSetting
> {
  return {
    [NotificationType.MENTION]: {
      enabled: true,
      emailEnabled: true,
      digestOnly: false,
    },
    [NotificationType.ASSIGNMENT]: {
      enabled: true,
      emailEnabled: true,
      digestOnly: false,
    },
    [NotificationType.STATUS_CHANGE]: {
      enabled: true,
      emailEnabled: false,
      digestOnly: true,
    },
    [NotificationType.COMMENT_REPLY]: {
      enabled: true,
      emailEnabled: true,
      digestOnly: false,
    },
    [NotificationType.DUE_REMINDER]: {
      enabled: true,
      emailEnabled: true,
      digestOnly: false,
    },
    [NotificationType.EVIDENCE_ADDED]: {
      enabled: true,
      emailEnabled: false,
      digestOnly: true,
    },
    [NotificationType.HYPOTHESIS_UPDATE]: {
      enabled: true,
      emailEnabled: false,
      digestOnly: true,
    },
    [NotificationType.SYSTEM]: {
      enabled: true,
      emailEnabled: true,
      digestOnly: false,
    },
  };
}

/**
 * Default quiet hours configuration
 */
export function getDefaultQuietHours(): QuietHours {
  return {
    enabled: false,
    startTime: "22:00",
    endTime: "08:00",
    timezone: "UTC",
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
  };
}

/**
 * Creates default preferences for a new user
 */
export function createDefaultPreferences(
  userId: string,
): Omit<NotificationPreference, "id"> {
  const now = new Date();
  return {
    userId,
    emailEnabled: true,
    typeSettings: getDefaultTypeSettings(),
    quietHours: getDefaultQuietHours(),
    digestFrequency: DigestFrequency.DAILY,
    digestTime: "09:00",
    systemAnnouncementsEnabled: true,
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Converts a database row to a NotificationPreference entity
 */
export function rowToPreference(row: PreferenceRow): NotificationPreference {
  return {
    id: row.id,
    userId: row.user_id,
    emailEnabled: row.email_enabled === 1,
    emailAddress: row.email_address ?? undefined,
    typeSettings: JSON.parse(row.type_settings),
    quietHours: JSON.parse(row.quiet_hours),
    digestFrequency: row.digest_frequency as DigestFrequency,
    digestTime: row.digest_time,
    systemAnnouncementsEnabled: row.system_announcements_enabled === 1,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  };
}

/**
 * Converts a NotificationPreference entity to database row format
 */
export function preferenceToRow(
  preference: NotificationPreference,
): PreferenceRow {
  return {
    id: preference.id,
    user_id: preference.userId,
    email_enabled: preference.emailEnabled ? 1 : 0,
    email_address: preference.emailAddress ?? null,
    type_settings: JSON.stringify(preference.typeSettings),
    quiet_hours: JSON.stringify(preference.quietHours),
    digest_frequency: preference.digestFrequency,
    digest_time: preference.digestTime,
    system_announcements_enabled: preference.systemAnnouncementsEnabled ? 1 : 0,
    created_at: preference.createdAt.toISOString(),
    updated_at: preference.updatedAt.toISOString(),
  };
}
