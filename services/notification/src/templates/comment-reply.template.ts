/**
 * VERO Notification Service - Comment Reply Template
 * Template for comment reply notifications
 */

import { NotificationTemplate } from "./base.template";
import {
  NotificationType,
  NotificationResourceType,
} from "../entities/notification.entity";

/**
 * Variables available in comment reply templates
 */
export interface CommentReplyTemplateVariables {
  /** Name of the user who replied */
  actor: string;
  /** Preview of the reply content */
  replyPreview: string;
  /** Preview of original comment */
  originalPreview: string;
  /** Type of resource the comment is on */
  resourceType: string;
  /** Name of the resource */
  resourceName: string;
  /** ID of the resource */
  resourceId: string;
  /** ID of the comment */
  commentId: string;
}

/**
 * Comment reply notification template
 */
export const commentReplyTemplate: NotificationTemplate<CommentReplyTemplateVariables> =
  {
    type: NotificationType.COMMENT_REPLY,

    title: "{{actor}} replied to your comment",

    body: '{{actor}} replied to your comment on "{{resourceName}}": "{{replyPreview}}"',

    link: "/{{resourceType}}/{{resourceId}}#comment-{{commentId}}",

    defaultResourceType: NotificationResourceType.COMMENT,

    /**
     * Validates required variables are present
     */
    validate(variables: Partial<CommentReplyTemplateVariables>): string[] {
      const errors: string[] = [];
      if (!variables.actor) errors.push("actor is required");
      if (!variables.replyPreview) errors.push("replyPreview is required");
      if (!variables.resourceType) errors.push("resourceType is required");
      if (!variables.resourceName) errors.push("resourceName is required");
      if (!variables.resourceId) errors.push("resourceId is required");
      if (!variables.commentId) errors.push("commentId is required");
      return errors;
    },

    /**
     * Provides default values for optional variables
     */
    defaults: {
      originalPreview: "",
    },

    /**
     * Email-specific template content
     */
    email: {
      subject: '{{actor}} replied to your comment on "{{resourceName}}"',
      htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2563eb;">New Reply to Your Comment</h2>
        <p><strong>{{actor}}</strong> replied to your comment on <strong>"{{resourceName}}"</strong>:</p>

        {{#if originalPreview}}
        <div style="background-color: #f3f4f6; padding: 12px 16px; border-radius: 8px; margin: 16px 0;">
          <p style="margin: 0; color: #6b7280; font-size: 12px;">Your comment:</p>
          <p style="margin: 8px 0 0 0; color: #4b5563;">"{{originalPreview}}"</p>
        </div>
        {{/if}}

        <div style="border-left: 4px solid #2563eb; padding-left: 16px; margin: 16px 0;">
          <p style="margin: 0; color: #6b7280; font-size: 12px;">{{actor}}'s reply:</p>
          <p style="margin: 8px 0 0 0; color: #1f2937;">"{{replyPreview}}"</p>
        </div>

        <a href="{{baseUrl}}/{{resourceType}}/{{resourceId}}#comment-{{commentId}}"
           style="display: inline-block; background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 16px;">
          View Conversation
        </a>
      </div>
    `,
      textBody: `
New Reply to Your Comment

{{actor}} replied to your comment on "{{resourceName}}":

{{#if originalPreview}}
Your comment:
"{{originalPreview}}"

{{/if}}
{{actor}}'s reply:
"{{replyPreview}}"

View the conversation: {{baseUrl}}/{{resourceType}}/{{resourceId}}#comment-{{commentId}}
    `,
    },
  };
