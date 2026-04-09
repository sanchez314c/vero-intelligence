/**
 * VERO Notification Service - Due Reminder Template
 * Template for due date reminder notifications
 */

import { NotificationTemplate } from "./base.template";
import {
  NotificationType,
  NotificationResourceType,
} from "../entities/notification.entity";

/**
 * Variables available in due reminder templates
 */
export interface DueReminderTemplateVariables {
  /** Type of resource */
  resourceType: string;
  /** Name or title of the resource */
  resourceName: string;
  /** ID of the resource */
  resourceId: string;
  /** Due date */
  dueDate: string;
  /** Time remaining (e.g., "2 days", "4 hours") */
  timeRemaining: string;
  /** Current status */
  status?: string;
  /** Priority level */
  priority?: string;
  /** Whether overdue */
  isOverdue?: boolean;
}

/**
 * Due reminder notification template
 */
export const dueReminderTemplate: NotificationTemplate<DueReminderTemplateVariables> =
  {
    type: NotificationType.DUE_REMINDER,

    title:
      "{{#if isOverdue}}Overdue: {{/if}}{{resourceType}} due {{#if isOverdue}}was{{else}}in{{/if}} {{timeRemaining}}",

    body: '"{{resourceName}}" is {{#if isOverdue}}overdue by{{else}}due in{{/if}} {{timeRemaining}} ({{dueDate}})',

    link: "/{{resourceType}}/{{resourceId}}",

    defaultResourceType: NotificationResourceType.CASE,

    /**
     * Validates required variables are present
     */
    validate(variables: Partial<DueReminderTemplateVariables>): string[] {
      const errors: string[] = [];
      if (!variables.resourceType) errors.push("resourceType is required");
      if (!variables.resourceName) errors.push("resourceName is required");
      if (!variables.resourceId) errors.push("resourceId is required");
      if (!variables.dueDate) errors.push("dueDate is required");
      if (!variables.timeRemaining) errors.push("timeRemaining is required");
      return errors;
    },

    /**
     * Provides default values for optional variables
     */
    defaults: {
      isOverdue: false,
    },

    /**
     * Email-specific template content
     */
    email: {
      subject:
        "{{#if isOverdue}}OVERDUE{{else}}Reminder{{/if}}: {{resourceName}} due {{dueDate}}",
      htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        {{#if isOverdue}}
        <div style="background-color: #fee2e2; border: 1px solid #fecaca; padding: 12px; border-radius: 8px; margin-bottom: 16px;">
          <strong style="color: #991b1b;">⚠ This item is overdue</strong>
        </div>
        {{/if}}

        <h2 style="color: {{#if isOverdue}}#dc2626{{else}}#2563eb{{/if}};">
          {{#if isOverdue}}Overdue{{else}}Due Soon{{/if}}: {{resourceName}}
        </h2>

        <div style="background-color: #f3f4f6; padding: 20px; border-radius: 8px; margin: 16px 0;">
          <p style="margin: 0 0 8px 0;"><strong>{{resourceType}}:</strong> {{resourceName}}</p>
          <p style="margin: 0 0 8px 0;"><strong>Due Date:</strong> {{dueDate}}</p>
          <p style="margin: 0 0 8px 0;"><strong>Time {{#if isOverdue}}Overdue{{else}}Remaining{{/if}}:</strong> {{timeRemaining}}</p>
          {{#if status}}
          <p style="margin: 0 0 8px 0;"><strong>Current Status:</strong> {{status}}</p>
          {{/if}}
          {{#if priority}}
          <p style="margin: 0;"><strong>Priority:</strong> {{priority}}</p>
          {{/if}}
        </div>

        <a href="{{baseUrl}}/{{resourceType}}/{{resourceId}}"
           style="display: inline-block; background-color: {{#if isOverdue}}#dc2626{{else}}#2563eb{{/if}}; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 16px;">
          View {{resourceType}}
        </a>
      </div>
    `,
      textBody: `
{{#if isOverdue}}OVERDUE: {{/if}}{{resourceName}}

{{resourceType}}: {{resourceName}}
Due Date: {{dueDate}}
Time {{#if isOverdue}}Overdue{{else}}Remaining{{/if}}: {{timeRemaining}}
{{#if status}}Current Status: {{status}}{{/if}}
{{#if priority}}Priority: {{priority}}{{/if}}

View it here: {{baseUrl}}/{{resourceType}}/{{resourceId}}
    `,
    },
  };
