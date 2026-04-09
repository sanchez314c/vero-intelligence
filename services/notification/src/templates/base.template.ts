/**
 * VERO Notification Service - Base Template
 * Base interface and utilities for notification templates
 */

import {
  NotificationType,
  NotificationResourceType,
} from "../entities/notification.entity";

/**
 * Email template content
 */
export interface EmailTemplate {
  /** Email subject line */
  subject: string;
  /** HTML email body */
  htmlBody: string;
  /** Plain text email body */
  textBody: string;
}

/**
 * Base notification template interface
 */
export interface NotificationTemplate<T = Record<string, unknown>> {
  /** Notification type this template handles */
  type: NotificationType;

  /** Title template (Handlebars syntax) */
  title: string;

  /** Body template (Handlebars syntax) */
  body: string;

  /** Link template (Handlebars syntax) */
  link: string;

  /** Default resource type for this template */
  defaultResourceType?: NotificationResourceType;

  /** Validates template variables */
  validate(variables: Partial<T>): string[];

  /** Default values for optional variables */
  defaults: Partial<T>;

  /** Email-specific templates */
  email?: EmailTemplate;
}

/**
 * Compiled template result
 */
export interface CompiledNotificationContent {
  /** Rendered title */
  title: string;
  /** Rendered body */
  body: string;
  /** Rendered link */
  link: string;
}

/**
 * Compiled email content
 */
export interface CompiledEmailContent {
  /** Rendered subject */
  subject: string;
  /** Rendered HTML body */
  htmlBody: string;
  /** Rendered text body */
  textBody: string;
}

/**
 * Template compilation options
 */
export interface TemplateCompileOptions {
  /** Base URL for links */
  baseUrl?: string;
  /** Truncate preview text to this length */
  maxPreviewLength?: number;
  /** Date format string */
  dateFormat?: string;
}

/**
 * Default template compile options
 */
export const DEFAULT_COMPILE_OPTIONS: TemplateCompileOptions = {
  baseUrl: "https://aletheia.app",
  maxPreviewLength: 100,
  dateFormat: "YYYY-MM-DD HH:mm",
};

/**
 * Truncates text to specified length with ellipsis
 */
export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength - 3) + "...";
}

/**
 * Escapes HTML entities in text
 */
export function escapeHtml(text: string): string {
  const htmlEntities: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  };
  return text.replace(/[&<>"']/g, (char) => htmlEntities[char] || char);
}

/**
 * Formats a date for display
 */
export function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Calculates time remaining or overdue
 */
export function getTimeRemaining(dueDate: Date | string): {
  text: string;
  isOverdue: boolean;
} {
  const due = typeof dueDate === "string" ? new Date(dueDate) : dueDate;
  const now = new Date();
  const diffMs = due.getTime() - now.getTime();
  const isOverdue = diffMs < 0;
  const absDiffMs = Math.abs(diffMs);

  const minutes = Math.floor(absDiffMs / (1000 * 60));
  const hours = Math.floor(absDiffMs / (1000 * 60 * 60));
  const days = Math.floor(absDiffMs / (1000 * 60 * 60 * 24));

  let text: string;
  if (days > 0) {
    text = `${days} day${days === 1 ? "" : "s"}`;
  } else if (hours > 0) {
    text = `${hours} hour${hours === 1 ? "" : "s"}`;
  } else {
    text = `${minutes} minute${minutes === 1 ? "" : "s"}`;
  }

  return { text, isOverdue };
}
