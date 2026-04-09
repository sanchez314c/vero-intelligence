/**
 * Link Evidence DTO
 *
 * Data Transfer Objects for managing hypothesis-evidence relationships
 */

import { z } from "zod";
import {
  ACHConsistencyRatingSchema,
  EvidenceRelationTypeSchema,
} from "../entities/hypothesis-evidence.entity";

/**
 * Schema for linking evidence to a hypothesis
 */
export const LinkEvidenceSchema = z.object({
  evidenceId: z.string().uuid({ message: "Evidence ID must be a valid UUID" }),
  relationType:
    EvidenceRelationTypeSchema.optional().default("REQUIRES_ANALYSIS"),
  achRating: ACHConsistencyRatingSchema.optional().default("NEUTRAL"),
  strength: z
    .number()
    .min(0, "Strength must be at least 0")
    .max(1, "Strength must be at most 1")
    .optional()
    .default(0.5),
  weight: z
    .number()
    .min(0, "Weight must be at least 0")
    .max(1, "Weight must be at most 1")
    .optional()
    .default(1),
  reasoning: z
    .string()
    .max(2000, "Reasoning must be at most 2000 characters")
    .optional()
    .nullable(),
  notes: z
    .string()
    .max(1000, "Notes must be at most 1000 characters")
    .optional()
    .nullable(),
  linkedBy: z.string().uuid({ message: "Linked by must be a valid UUID" }),
});

export type LinkEvidenceDto = z.infer<typeof LinkEvidenceSchema>;

/**
 * Validates link evidence input
 * @throws ZodError if validation fails
 */
export function validateLinkEvidence(input: unknown): LinkEvidenceDto {
  return LinkEvidenceSchema.parse(input);
}

/**
 * Safe parse for link evidence input
 */
export function safeValidateLinkEvidence(
  input: unknown,
): z.SafeParseReturnType<unknown, LinkEvidenceDto> {
  return LinkEvidenceSchema.safeParse(input);
}

/**
 * Schema for updating an evidence link
 */
export const UpdateEvidenceLinkSchema = z.object({
  relationType: EvidenceRelationTypeSchema.optional(),
  achRating: ACHConsistencyRatingSchema.optional(),
  strength: z.number().min(0).max(1).optional(),
  weight: z.number().min(0).max(1).optional(),
  reasoning: z.string().max(2000).nullable().optional(),
  notes: z.string().max(1000).nullable().optional(),
  updatedBy: z.string().uuid({ message: "Updated by must be a valid UUID" }),
});

export type UpdateEvidenceLinkDto = z.infer<typeof UpdateEvidenceLinkSchema>;

/**
 * Validates update evidence link input
 */
export function validateUpdateEvidenceLink(
  input: unknown,
): UpdateEvidenceLinkDto {
  return UpdateEvidenceLinkSchema.parse(input);
}

/**
 * Schema for bulk linking evidence to a hypothesis
 */
export const BulkLinkEvidenceSchema = z.object({
  hypothesisId: z
    .string()
    .uuid({ message: "Hypothesis ID must be a valid UUID" }),
  linkedBy: z.string().uuid({ message: "Linked by must be a valid UUID" }),
  links: z
    .array(
      z.object({
        evidenceId: z
          .string()
          .uuid({ message: "Evidence ID must be a valid UUID" }),
        relationType:
          EvidenceRelationTypeSchema.optional().default("REQUIRES_ANALYSIS"),
        achRating: ACHConsistencyRatingSchema.optional().default("NEUTRAL"),
        strength: z.number().min(0).max(1).optional().default(0.5),
        weight: z.number().min(0).max(1).optional().default(1),
        reasoning: z.string().max(2000).optional().nullable(),
        notes: z.string().max(1000).optional().nullable(),
      }),
    )
    .min(1, "At least one evidence link is required")
    .max(100, "Cannot link more than 100 evidence items at once"),
});

export type BulkLinkEvidenceDto = z.infer<typeof BulkLinkEvidenceSchema>;

/**
 * Validates bulk link evidence input
 */
export function validateBulkLinkEvidence(input: unknown): BulkLinkEvidenceDto {
  return BulkLinkEvidenceSchema.parse(input);
}

/**
 * Schema for unlinking evidence from a hypothesis
 */
export const UnlinkEvidenceSchema = z.object({
  evidenceId: z.string().uuid({ message: "Evidence ID must be a valid UUID" }),
  unlinkedBy: z.string().uuid({ message: "Unlinked by must be a valid UUID" }),
});

export type UnlinkEvidenceDto = z.infer<typeof UnlinkEvidenceSchema>;

/**
 * Validates unlink evidence input
 */
export function validateUnlinkEvidence(input: unknown): UnlinkEvidenceDto {
  return UnlinkEvidenceSchema.parse(input);
}

/**
 * Schema for updating ACH rating
 */
export const UpdateACHRatingSchema = z.object({
  hypothesisId: z
    .string()
    .uuid({ message: "Hypothesis ID must be a valid UUID" }),
  evidenceId: z.string().uuid({ message: "Evidence ID must be a valid UUID" }),
  achRating: ACHConsistencyRatingSchema,
  weight: z.number().min(0).max(1).optional(),
  notes: z.string().max(500).optional().nullable(),
  updatedBy: z.string().uuid({ message: "Updated by must be a valid UUID" }),
});

export type UpdateACHRatingDto = z.infer<typeof UpdateACHRatingSchema>;

/**
 * Validates update ACH rating input
 */
export function validateUpdateACHRating(input: unknown): UpdateACHRatingDto {
  return UpdateACHRatingSchema.parse(input);
}

/**
 * Schema for bulk updating ACH ratings
 */
export const BulkUpdateACHRatingsSchema = z.object({
  updatedBy: z.string().uuid({ message: "Updated by must be a valid UUID" }),
  ratings: z
    .array(
      z.object({
        hypothesisId: z.string().uuid(),
        evidenceId: z.string().uuid(),
        achRating: ACHConsistencyRatingSchema,
        weight: z.number().min(0).max(1).optional(),
        notes: z.string().max(500).optional().nullable(),
      }),
    )
    .min(1, "At least one rating is required")
    .max(500, "Cannot update more than 500 ratings at once"),
});

export type BulkUpdateACHRatingsDto = z.infer<
  typeof BulkUpdateACHRatingsSchema
>;

/**
 * Validates bulk update ACH ratings input
 */
export function validateBulkUpdateACHRatings(
  input: unknown,
): BulkUpdateACHRatingsDto {
  return BulkUpdateACHRatingsSchema.parse(input);
}
