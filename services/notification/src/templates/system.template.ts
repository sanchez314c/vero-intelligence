/**
 * VERO Notification Service - System Template
 * Template for system announcement notifications
 */

import { NotificationTemplate } from "./base.template";
import {
  NotificationType,
  NotificationResourceType,
} from "../entities/notification.entity";

/**
 * Variables available in system templates
 */
export interface SystemTemplateVariables {
  /** Title of the announcement */
  title: string;
  /** Body content of the announcement */
  content: string;
  /** Type of system notification */
  systemType:
    | "announcement"
    | "maintenance"
    | "update"
    | "security"
    | "feature";
  /** Optional link for more information */
  link?: string;
  /** Optional link text */
  linkText?: string;
  /** Scheduled time for maintenance (if applicable) */
  scheduledTime?: string;
  /** Duration of maintenance (if applicable) */
  duration?: string;
}

/**
 * System notification template
 */
export const systemTemplate: NotificationTemplate<SystemTemplateVariables> = {
  type: NotificationType.SYSTEM,

  title: "{{title}}",

  body: "{{content}}",

  link: "{{#if link}}{{link}}{{else}}/announcements{{/if}}",

  defaultResourceType: NotificationResourceType.SYSTEM,

  /**
   * Validates required variables are present
   */
  validate(variables: Partial<SystemTemplateVariables>): string[] {
    const errors: string[] = [];
    if (!variables.title) errors.push("title is required");
    if (!variables.content) errors.push("content is required");
    if (!variables.systemType) errors.push("systemType is required");
    return errors;
  },

  /**
   * Provides default values for optional variables
   */
  defaults: {
    systemType: "announcement",
    linkText: "Learn more",
  },

  /**
   * Email-specific template content
   */
  email: {
    subject: "[VERO] {{title}}",
    htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        {{#ifEquals systemType "maintenance"}}
        <div style="background-color: #fef3c7; border: 1px solid #fcd34d; padding: 12px; border-radius: 8px; margin-bottom: 16px;">
          <strong style="color: #92400e;">🔧 Scheduled Maintenance</strong>
        </div>
        {{/ifEquals}}

        {{#ifEquals systemType "security"}}
        <div style="background-color: #fee2e2; border: 1px solid #fecaca; padding: 12px; border-radius: 8px; margin-bottom: 16px;">
          <strong style="color: #991b1b;">🔒 Security Notice</strong>
        </div>
        {{/ifEquals}}

        {{#ifEquals systemType "update"}}
        <div style="background-color: #dbeafe; border: 1px solid #93c5fd; padding: 12px; border-radius: 8px; margin-bottom: 16px;">
          <strong style="color: #1e40af;">🚀 System Update</strong>
        </div>
        {{/ifEquals}}

        {{#ifEquals systemType "feature"}}
        <div style="background-color: #d1fae5; border: 1px solid #6ee7b7; padding: 12px; border-radius: 8px; margin-bottom: 16px;">
          <strong style="color: #065f46;">✨ New Feature</strong>
        </div>
        {{/ifEquals}}

        <h2 style="color: #1f2937;">{{title}}</h2>

        <div style="color: #4b5563; line-height: 1.6;">
          {{content}}
        </div>

        {{#if scheduledTime}}
        <div style="background-color: #f3f4f6; padding: 16px; border-radius: 8px; margin: 16px 0;">
          <p style="margin: 0 0 8px 0;"><strong>Scheduled Time:</strong> {{scheduledTime}}</p>
          {{#if duration}}
          <p style="margin: 0;"><strong>Expected Duration:</strong> {{duration}}</p>
          {{/if}}
        </div>
        {{/if}}

        {{#if link}}
        <a href="{{link}}"
           style="display: inline-block; background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 16px;">
          {{linkText}}
        </a>
        {{/if}}

        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 32px 0;">
        <p style="color: #9ca3af; font-size: 12px;">
          This is an automated system notification from VERO.
        </p>
      </div>
    `,
    textBody: `
{{title}}

{{content}}

{{#if scheduledTime}}
Scheduled Time: {{scheduledTime}}
{{#if duration}}Expected Duration: {{duration}}{{/if}}
{{/if}}

{{#if link}}
{{linkText}}: {{link}}
{{/if}}

---
This is an automated system notification from VERO.
    `,
  },
};
