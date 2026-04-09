/**
 * VERO Notification Service - Status Change Template
 * Template for status change notifications
 */

import { NotificationTemplate } from "./base.template";
import {
  NotificationType,
  NotificationResourceType,
} from "../entities/notification.entity";

/**
 * Variables available in status change templates
 */
export interface StatusChangeTemplateVariables {
  /** Name of the user who changed status */
  actor: string;
  /** Type of resource */
  resourceType: string;
  /** Name or title of the resource */
  resourceName: string;
  /** ID of the resource */
  resourceId: string;
  /** Previous status */
  previousStatus: string;
  /** New status */
  newStatus: string;
  /** Optional reason for status change */
  reason?: string;
}

/**
 * Status change notification template
 */
export const statusChangeTemplate: NotificationTemplate<StatusChangeTemplateVariables> =
  {
    type: NotificationType.STATUS_CHANGE,

    title: "{{resourceType}} status updated",

    body: '{{actor}} changed "{{resourceName}}" from {{previousStatus}} to {{newStatus}}',

    link: "/{{resourceType}}/{{resourceId}}",

    defaultResourceType: NotificationResourceType.CASE,

    /**
     * Validates required variables are present
     */
    validate(variables: Partial<StatusChangeTemplateVariables>): string[] {
      const errors: string[] = [];
      if (!variables.actor) errors.push("actor is required");
      if (!variables.resourceType) errors.push("resourceType is required");
      if (!variables.resourceName) errors.push("resourceName is required");
      if (!variables.resourceId) errors.push("resourceId is required");
      if (!variables.previousStatus) errors.push("previousStatus is required");
      if (!variables.newStatus) errors.push("newStatus is required");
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
      subject: "Status Update: {{resourceName}}",
      htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2563eb;">Status Updated</h2>
        <p>The status of <strong>"{{resourceName}}"</strong> has been updated by <strong>{{actor}}</strong>.</p>

        <div style="display: flex; align-items: center; margin: 24px 0; gap: 16px;">
          <div style="background-color: #fee2e2; color: #991b1b; padding: 8px 16px; border-radius: 4px;">
            {{previousStatus}}
          </div>
          <span style="font-size: 24px;">→</span>
          <div style="background-color: #dcfce7; color: #166534; padding: 8px 16px; border-radius: 4px;">
            {{newStatus}}
          </div>
        </div>

        {{#if reason}}
        <div style="background-color: #f3f4f6; padding: 16px; border-radius: 8px; margin: 16px 0;">
          <p style="margin: 0; color: #4b5563;"><strong>Reason:</strong> {{reason}}</p>
        </div>
        {{/if}}

        <a href="{{baseUrl}}/{{resourceType}}/{{resourceId}}"
           style="display: inline-block; background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 16px;">
          View {{resourceType}}
        </a>
      </div>
    `,
      textBody: `
Status Updated

The status of "{{resourceName}}" has been updated by {{actor}}.

Previous Status: {{previousStatus}}
New Status: {{newStatus}}
{{#if reason}}
Reason: {{reason}}
{{/if}}

View it here: {{baseUrl}}/{{resourceType}}/{{resourceId}}
    `,
    },
  };
