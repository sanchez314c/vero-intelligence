/**
 * Create Hypothesis DTO
 *
 * Data Transfer Object for creating new hypotheses
 */

import { z } from "zod";
import { HypothesisStatusSchema } from "../entities/hypothesis.entity";

/**
 * Schema for creating a new hypothesis
 */
export const CreateHypothesisSchema = z.object({
  caseId: z.string().uuid({ message: "Case ID must be a valid UUID" }),
  statement: z
    .string()
    .min(1, "Statement is required")
    .max(5000, "Statement must be at most 5000 characters"),
  rationale: z
    .string()
    .max(10000, "Rationale must be at most 10000 characters")
    .optional()
    .nullable(),
  status: HypothesisStatusSchema.optional().default("PROPOSED"),
  confidence: z
    .number()
    .int("Confidence must be an integer")
    .min(0, "Confidence must be at least 0")
    .max(100, "Confidence must be at most 100")
    .optional()
    .default(50),
  organizationId: z
    .string()
    .uuid({ message: "Organization ID must be a valid UUID" }),
  createdBy: z.string().uuid({ message: "Created by must be a valid UUID" }),
  tags: z
    .array(z.string().max(50, "Tag must be at most 50 characters"))
    .optional()
    .default([]),
  metadata: z.record(z.string(), z.unknown()).optional().default({}),
});

export type CreateHypothesisDto = z.infer<typeof CreateHypothesisSchema>;

/**
 * Validates create hypothesis input
 * @throws ZodError if validation fails
 */
export function validateCreateHypothesis(input: unknown): CreateHypothesisDto {
  return CreateHypothesisSchema.parse(input);
}

/**
 * Safe parse for create hypothesis input
 * @returns { success: true, data } or { success: false, error }
 */
export function safeValidateCreateHypothesis(
  input: unknown,
): z.SafeParseReturnType<unknown, CreateHypothesisDto> {
  return CreateHypothesisSchema.safeParse(input);
}

/**
 * Schema for creating a hypothesis as a fork of an existing one
 */
export const ForkHypothesisSchema = z.object({
  parentHypothesisId: z
    .string()
    .uuid({ message: "Parent hypothesis ID must be a valid UUID" }),
  statement: z
    .string()
    .min(1, "Statement is required")
    .max(5000, "Statement must be at most 5000 characters")
    .optional(),
  rationale: z
    .string()
    .max(10000, "Rationale must be at most 10000 characters")
    .optional()
    .nullable(),
  changeReason: z
    .string()
    .max(1000, "Change reason must be at most 1000 characters")
    .optional(),
  createdBy: z.string().uuid({ message: "Created by must be a valid UUID" }),
});

export type ForkHypothesisDto = z.infer<typeof ForkHypothesisSchema>;

/**
 * Validates fork hypothesis input
 */
export function validateForkHypothesis(input: unknown): ForkHypothesisDto {
  return ForkHypothesisSchema.parse(input);
}

/**
 * Schema for bulk creating hypotheses
 */
export const BulkCreateHypothesesSchema = z.object({
  caseId: z.string().uuid({ message: "Case ID must be a valid UUID" }),
  organizationId: z
    .string()
    .uuid({ message: "Organization ID must be a valid UUID" }),
  createdBy: z.string().uuid({ message: "Created by must be a valid UUID" }),
  hypotheses: z
    .array(
      z.object({
        statement: z
          .string()
          .min(1, "Statement is required")
          .max(5000, "Statement must be at most 5000 characters"),
        rationale: z.string().max(10000).optional().nullable(),
        confidence: z.number().int().min(0).max(100).optional().default(50),
        tags: z.array(z.string().max(50)).optional().default([]),
      }),
    )
    .min(1, "At least one hypothesis is required")
    .max(50, "Cannot create more than 50 hypotheses at once"),
});

export type BulkCreateHypothesesDto = z.infer<
  typeof BulkCreateHypothesesSchema
>;

/**
 * Validates bulk create hypotheses input
 */
export function validateBulkCreateHypotheses(
  input: unknown,
): BulkCreateHypothesesDto {
  return BulkCreateHypothesesSchema.parse(input);
}
