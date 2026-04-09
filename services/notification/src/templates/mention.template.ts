/**
 * VERO Notification Service - Mention Template
 * Template for mention notifications
 */

import { NotificationTemplate } from "./base.template";
import {
  NotificationType,
  NotificationResourceType,
} from "../entities/notification.entity";

/**
 * Variables available in mention templates
 */
export interface MentionTemplateVariables {
  /** Name of the user who mentioned */
  actor: string;
  /** Type of resource where mention occurred */
  resourceType: string;
  /** Name or title of the resource */
  resourceName: string;
  /** Preview of the mention context */
  preview: string;
  /** ID of the resource */
  resourceId: string;
}

/**
 * Mention notification template
 */
export const mentionTemplate: NotificationTemplate<MentionTemplateVariables> = {
  type: NotificationType.MENTION,

  title: "{{actor}} mentioned you",

  body: '{{actor}} mentioned you in {{resourceType}} "{{resourceName}}": "{{preview}}"',

  link: "/{{resourceType}}/{{resourceId}}",

  defaultResourceType: NotificationResourceType.COMMENT,

  /**
   * Validates required variables are present
   */
  validate(variables: Partial<MentionTemplateVariables>): string[] {
    const errors: string[] = [];
    if (!variables.actor) errors.push("actor is required");
    if (!variables.resourceType) errors.push("resourceType is required");
    if (!variables.resourceName) errors.push("resourceName is required");
    if (!variables.preview) errors.push("preview is required");
    if (!variables.resourceId) errors.push("resourceId is required");
    return errors;
  },

  /**
   * Provides default values for optional variables
   */
  defaults: {
    preview: "...",
  },

  /**
   * Email-specific template content
   */
  email: {
    subject: "{{actor}} mentioned you in VERO",
    htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2563eb;">You were mentioned</h2>
        <p><strong>{{actor}}</strong> mentioned you in {{resourceType}} <strong>"{{resourceName}}"</strong>:</p>
        <blockquote style="border-left: 4px solid #e5e7eb; padding-left: 16px; margin: 16px 0; color: #4b5563;">
          "{{preview}}"
        </blockquote>
        <a href="{{baseUrl}}/{{resourceType}}/{{resourceId}}"
           style="display: inline-block; background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 16px;">
          View {{resourceType}}
        </a>
      </div>
    `,
    textBody: `
{{actor}} mentioned you in {{resourceType}} "{{resourceName}}":

"{{preview}}"

View it here: {{baseUrl}}/{{resourceType}}/{{resourceId}}
    `,
  },
};
