/**
 * Update Hypothesis DTO
 *
 * Data Transfer Object for updating hypotheses with version control
 */

import { z } from "zod";
import { HypothesisStatusSchema } from "../entities/hypothesis.entity";

/**
 * Schema for updating a hypothesis
 * All fields are optional; only provided fields will be updated
 */
export const UpdateHypothesisSchema = z.object({
  statement: z
    .string()
    .min(1, "Statement cannot be empty")
    .max(5000, "Statement must be at most 5000 characters")
    .optional(),
  rationale: z
    .string()
    .max(10000, "Rationale must be at most 10000 characters")
    .nullable()
    .optional(),
  status: HypothesisStatusSchema.optional(),
  confidence: z
    .number()
    .int("Confidence must be an integer")
    .min(0, "Confidence must be at least 0")
    .max(100, "Confidence must be at most 100")
    .optional(),
  tags: z
    .array(z.string().max(50, "Tag must be at most 50 characters"))
    .optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
  updatedBy: z.string().uuid({ message: "Updated by must be a valid UUID" }),
  changeReason: z
    .string()
    .max(1000, "Change reason must be at most 1000 characters")
    .optional(),
});

export type UpdateHypothesisDto = z.infer<typeof UpdateHypothesisSchema>;

/**
 * Validates update hypothesis input
 * @throws ZodError if validation fails
 */
export function validateUpdateHypothesis(input: unknown): UpdateHypothesisDto {
  return UpdateHypothesisSchema.parse(input);
}

/**
 * Safe parse for update hypothesis input
 */
export function safeValidateUpdateHypothesis(
  input: unknown,
): z.SafeParseReturnType<unknown, UpdateHypothesisDto> {
  return UpdateHypothesisSchema.safeParse(input);
}

/**
 * Schema for updating hypothesis status
 */
export const UpdateHypothesisStatusSchema = z.object({
  status: HypothesisStatusSchema,
  updatedBy: z.string().uuid({ message: "Updated by must be a valid UUID" }),
  reason: z
    .string()
    .max(1000, "Reason must be at most 1000 characters")
    .optional(),
});

export type UpdateHypothesisStatusDto = z.infer<
  typeof UpdateHypothesisStatusSchema
>;

/**
 * Validates update status input
 */
export function validateUpdateHypothesisStatus(
  input: unknown,
): UpdateHypothesisStatusDto {
  return UpdateHypothesisStatusSchema.parse(input);
}

/**
 * Schema for updating hypothesis confidence
 */
export const UpdateHypothesisConfidenceSchema = z.object({
  confidence: z
    .number()
    .int("Confidence must be an integer")
    .min(0, "Confidence must be at least 0")
    .max(100, "Confidence must be at most 100"),
  updatedBy: z.string().uuid({ message: "Updated by must be a valid UUID" }),
  reasoning: z
    .string()
    .max(2000, "Reasoning must be at most 2000 characters")
    .optional(),
});

export type UpdateHypothesisConfidenceDto = z.infer<
  typeof UpdateHypothesisConfidenceSchema
>;

/**
 * Validates update confidence input
 */
export function validateUpdateHypothesisConfidence(
  input: unknown,
): UpdateHypothesisConfidenceDto {
  return UpdateHypothesisConfidenceSchema.parse(input);
}

/**
 * Schema for archiving a hypothesis
 */
export const ArchiveHypothesisSchema = z.object({
  archivedBy: z.string().uuid({ message: "Archived by must be a valid UUID" }),
  reason: z
    .string()
    .max(1000, "Reason must be at most 1000 characters")
    .optional(),
});

export type ArchiveHypothesisDto = z.infer<typeof ArchiveHypothesisSchema>;

/**
 * Validates archive hypothesis input
 */
export function validateArchiveHypothesis(
  input: unknown,
): ArchiveHypothesisDto {
  return ArchiveHypothesisSchema.parse(input);
}

/**
 * Schema for bulk updating hypothesis statuses
 */
export const BulkUpdateStatusSchema = z.object({
  hypothesisIds: z
    .array(z.string().uuid())
    .min(1, "At least one hypothesis ID is required")
    .max(100, "Cannot update more than 100 hypotheses at once"),
  status: HypothesisStatusSchema,
  updatedBy: z.string().uuid({ message: "Updated by must be a valid UUID" }),
  reason: z.string().max(1000).optional(),
});

export type BulkUpdateStatusDto = z.infer<typeof BulkUpdateStatusSchema>;

/**
 * Validates bulk update status input
 */
export function validateBulkUpdateStatus(input: unknown): BulkUpdateStatusDto {
  return BulkUpdateStatusSchema.parse(input);
}
