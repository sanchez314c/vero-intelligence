/**
 * VERO Notification Service - Evidence Added Template
 * Template for evidence added notifications
 */

import { NotificationTemplate } from "./base.template";
import {
  NotificationType,
  NotificationResourceType,
} from "../entities/notification.entity";

/**
 * Variables available in evidence added templates
 */
export interface EvidenceAddedTemplateVariables {
  /** Name of the user who added evidence */
  actor: string;
  /** Name/title of the evidence */
  evidenceName: string;
  /** ID of the evidence */
  evidenceId: string;
  /** Type of evidence */
  evidenceType: string;
  /** Name of the case */
  caseName: string;
  /** ID of the case */
  caseId: string;
  /** Brief description of the evidence */
  description?: string;
}

/**
 * Evidence added notification template
 */
export const evidenceAddedTemplate: NotificationTemplate<EvidenceAddedTemplateVariables> =
  {
    type: NotificationType.EVIDENCE_ADDED,

    title: 'New evidence added to "{{caseName}}"',

    body: '{{actor}} added {{evidenceType}} "{{evidenceName}}" to case "{{caseName}}"',

    link: "/case/{{caseId}}/evidence/{{evidenceId}}",

    defaultResourceType: NotificationResourceType.EVIDENCE,

    /**
     * Validates required variables are present
     */
    validate(variables: Partial<EvidenceAddedTemplateVariables>): string[] {
      const errors: string[] = [];
      if (!variables.actor) errors.push("actor is required");
      if (!variables.evidenceName) errors.push("evidenceName is required");
      if (!variables.evidenceId) errors.push("evidenceId is required");
      if (!variables.evidenceType) errors.push("evidenceType is required");
      if (!variables.caseName) errors.push("caseName is required");
      if (!variables.caseId) errors.push("caseId is required");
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
      subject: 'New Evidence: {{evidenceName}} added to "{{caseName}}"',
      htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2563eb;">New Evidence Added</h2>
        <p><strong>{{actor}}</strong> added new evidence to case <strong>"{{caseName}}"</strong>:</p>

        <div style="background-color: #f3f4f6; padding: 20px; border-radius: 8px; margin: 16px 0;">
          <div style="display: flex; align-items: center; margin-bottom: 12px;">
            <span style="background-color: #dbeafe; color: #1e40af; padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: 600;">
              {{evidenceType}}
            </span>
          </div>
          <h3 style="margin: 0 0 8px 0; color: #1f2937;">{{evidenceName}}</h3>
          {{#if description}}
          <p style="margin: 0; color: #4b5563;">{{description}}</p>
          {{/if}}
        </div>

        <a href="{{baseUrl}}/case/{{caseId}}/evidence/{{evidenceId}}"
           style="display: inline-block; background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 16px;">
          View Evidence
        </a>
        <a href="{{baseUrl}}/case/{{caseId}}"
           style="display: inline-block; background-color: #f3f4f6; color: #1f2937; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 16px; margin-left: 8px;">
          View Case
        </a>
      </div>
    `,
      textBody: `
New Evidence Added

{{actor}} added new evidence to case "{{caseName}}":

Type: {{evidenceType}}
Name: {{evidenceName}}
{{#if description}}Description: {{description}}{{/if}}

View evidence: {{baseUrl}}/case/{{caseId}}/evidence/{{evidenceId}}
View case: {{baseUrl}}/case/{{caseId}}
    `,
    },
  };
