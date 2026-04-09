/**
 * VERO Notification Service - Hypothesis Update Template
 * Template for hypothesis update notifications
 */

import { NotificationTemplate } from "./base.template";
import {
  NotificationType,
  NotificationResourceType,
} from "../entities/notification.entity";

/**
 * Variables available in hypothesis update templates
 */
export interface HypothesisUpdateTemplateVariables {
  /** Name of the user who updated */
  actor: string;
  /** Name of the hypothesis */
  hypothesisName: string;
  /** ID of the hypothesis */
  hypothesisId: string;
  /** Type of update */
  updateType: "confidence" | "evidence" | "analysis" | "conclusion" | "edit";
  /** Description of the update */
  updateDescription: string;
  /** Previous confidence score (if confidence change) */
  previousConfidence?: number;
  /** New confidence score (if confidence change) */
  newConfidence?: number;
  /** Name of the case */
  caseName: string;
  /** ID of the case */
  caseId: string;
}

/**
 * Hypothesis update notification template
 */
export const hypothesisUpdateTemplate: NotificationTemplate<HypothesisUpdateTemplateVariables> =
  {
    type: NotificationType.HYPOTHESIS_UPDATE,

    title: 'Hypothesis "{{hypothesisName}}" updated',

    body: '{{actor}} {{updateDescription}} for hypothesis "{{hypothesisName}}" in case "{{caseName}}"',

    link: "/case/{{caseId}}/hypothesis/{{hypothesisId}}",

    defaultResourceType: NotificationResourceType.HYPOTHESIS,

    /**
     * Validates required variables are present
     */
    validate(variables: Partial<HypothesisUpdateTemplateVariables>): string[] {
      const errors: string[] = [];
      if (!variables.actor) errors.push("actor is required");
      if (!variables.hypothesisName) errors.push("hypothesisName is required");
      if (!variables.hypothesisId) errors.push("hypothesisId is required");
      if (!variables.updateType) errors.push("updateType is required");
      if (!variables.updateDescription)
        errors.push("updateDescription is required");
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
      subject: "Hypothesis Update: {{hypothesisName}}",
      htmlBody: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2563eb;">Hypothesis Updated</h2>
        <p>A hypothesis you're watching has been updated by <strong>{{actor}}</strong>:</p>

        <div style="background-color: #f3f4f6; padding: 20px; border-radius: 8px; margin: 16px 0;">
          <h3 style="margin: 0 0 8px 0; color: #1f2937;">{{hypothesisName}}</h3>
          <p style="margin: 0 0 8px 0; color: #6b7280; font-size: 14px;">Case: {{caseName}}</p>

          <div style="border-top: 1px solid #e5e7eb; margin: 16px 0; padding-top: 16px;">
            <p style="margin: 0; font-weight: 600; color: #1f2937;">What changed:</p>
            <p style="margin: 8px 0 0 0; color: #4b5563;">{{updateDescription}}</p>
          </div>

          {{#if previousConfidence}}
          {{#if newConfidence}}
          <div style="margin-top: 16px; display: flex; align-items: center; gap: 8px;">
            <span style="color: #6b7280;">Confidence:</span>
            <span style="background-color: #fee2e2; color: #991b1b; padding: 2px 8px; border-radius: 4px;">
              {{previousConfidence}}%
            </span>
            <span>→</span>
            <span style="background-color: #dcfce7; color: #166534; padding: 2px 8px; border-radius: 4px;">
              {{newConfidence}}%
            </span>
          </div>
          {{/if}}
          {{/if}}
        </div>

        <a href="{{baseUrl}}/case/{{caseId}}/hypothesis/{{hypothesisId}}"
           style="display: inline-block; background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 16px;">
          View Hypothesis
        </a>
      </div>
    `,
      textBody: `
Hypothesis Updated

A hypothesis you're watching has been updated by {{actor}}:

Hypothesis: {{hypothesisName}}
Case: {{caseName}}

What changed: {{updateDescription}}
{{#if previousConfidence}}{{#if newConfidence}}
Confidence: {{previousConfidence}}% → {{newConfidence}}%
{{/if}}{{/if}}

View hypothesis: {{baseUrl}}/case/{{caseId}}/hypothesis/{{hypothesisId}}
    `,
    },
  };
