/**
 * VERO Notification Service - Templates Index
 * Exports all notification templates
 */

export * from "./base.template";
export * from "./mention.template";
export * from "./assignment.template";
export * from "./status-change.template";
export * from "./due-reminder.template";
export * from "./comment-reply.template";
export * from "./evidence-added.template";
export * from "./hypothesis-update.template";
export * from "./system.template";

import { NotificationType } from "../entities/notification.entity";
import { NotificationTemplate } from "./base.template";
import { mentionTemplate } from "./mention.template";
import { assignmentTemplate } from "./assignment.template";
import { statusChangeTemplate } from "./status-change.template";
import { dueReminderTemplate } from "./due-reminder.template";
import { commentReplyTemplate } from "./comment-reply.template";
import { evidenceAddedTemplate } from "./evidence-added.template";
import { hypothesisUpdateTemplate } from "./hypothesis-update.template";
import { systemTemplate } from "./system.template";

/**
 * Map of all notification templates by type
 */
export const templateRegistry: Record<NotificationType, NotificationTemplate> =
  {
    [NotificationType.MENTION]: mentionTemplate,
    [NotificationType.ASSIGNMENT]: assignmentTemplate,
    [NotificationType.STATUS_CHANGE]: statusChangeTemplate,
    [NotificationType.COMMENT_REPLY]: commentReplyTemplate,
    [NotificationType.DUE_REMINDER]: dueReminderTemplate,
    [NotificationType.EVIDENCE_ADDED]: evidenceAddedTemplate,
    [NotificationType.HYPOTHESIS_UPDATE]: hypothesisUpdateTemplate,
    [NotificationType.SYSTEM]: systemTemplate,
  };

/**
 * Gets a template by notification type
 */
export function getTemplate(type: NotificationType): NotificationTemplate {
  const template = templateRegistry[type];
  if (!template) {
    throw new Error(`No template registered for notification type: ${type}`);
  }
  return template;
}
