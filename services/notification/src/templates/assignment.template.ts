/**
 * VERO Notification Service - Assignment Template
 * Template for assignment notifications
 */

import { NotificationTemplate } from "./base.template";
import {
  NotificationType,
  NotificationResourceType,
} from "../entities/notification.entity";

/**
 * Variables available in assignment templates
 */
export interface AssignmentTemplateVariables {
  /** Name of the user who assigned */
  actor: string;
  /** Type of resource assigned (case, evidence) */
  resourceType: string;
  /** Name or title of the resource */
  resourceName: string;
  /** ID of the resource */
  resourceId: string;
  /** Priority level (optional) */
  priority?: string;
  /** Due date if applicable */
  dueDate?: string;
  /** Additional notes from assigner */
  notes?: string;
}

/**
 * Assignment notification template
 */
export const assignmentTemplate: NotificationTemplate<AssignmentTemplateVariables> =
  {
    type: NotificationType.ASSIGNMENT,

    title: "{{actor}} assigned you to {{resourceType}}",

    body: '{{actor}} assigned you to {{resourceType}} "{{resourceName}}"{{#if dueDate}} - Due: {{dueDate}}{{/if}}',

    link: "/{{resourceType}}/{{resourceId}}",

    defaultResourceType: NotificationResourceType.CASE,

    /**
     * Validates required variables are present
     */
    validate(variables: Partial<AssignmentTemplateVariables>): string[] {
      const errors: string[] = [];
      if (!variables.actor) errors.push("actor is required");
      if (!variables.resourceType) errors.push("resourceType is required");
      if (!variables.resourceName) errors.push("resourceName is required");
      if (!variables.resourceId) errors.push("resourceId is required");
      return errors;
    },

    /**
     * Provides default values for optional variables
     */
    defaults: {},

    /**
     * Email-specific template content
     */
    email: {
      subject: "New Assignment: {{resourceName}}",
      htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2563eb;">New Assignment</h2>
        <p><strong>{{actor}}</strong> has assigned you to the following {{resourceType}}:</p>

        <div style="background-color: #f3f4f6; padding: 20px; border-radius: 8px; margin: 16px 0;">
          <h3 style="margin: 0 0 12px 0; color: #1f2937;">{{resourceName}}</h3>
          {{#if priority}}
          <p style="margin: 4px 0;"><strong>Priority:</strong> {{priority}}</p>
          {{/if}}
          {{#if dueDate}}
          <p style="margin: 4px 0;"><strong>Due Date:</strong> {{dueDate}}</p>
          {{/if}}
          {{#if notes}}
          <p style="margin: 12px 0 0 0; color: #4b5563;"><em>{{notes}}</em></p>
          {{/if}}
        </div>

        <a href="{{baseUrl}}/{{resourceType}}/{{resourceId}}"
           style="display: inline-block; background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 16px;">
          View {{resourceType}}
        </a>
      </div>
    `,
      textBody: `
New Assignment

{{actor}} has assigned you to the following {{resourceType}}:

{{resourceName}}
{{#if priority}}Priority: {{priority}}{{/if}}
{{#if dueDate}}Due Date: {{dueDate}}{{/if}}
{{#if notes}}
Notes: {{notes}}
{{/if}}

View it here: {{baseUrl}}/{{resourceType}}/{{resourceId}}
    `,
    },
  };
