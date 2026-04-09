/**
 * Create Case DTO
 *
 * Data transfer object for case creation requests.
 * Validates all required fields and applies sensible defaults.
 *
 * @module @vero/case-service/dto
 */

import { z } from "zod";
import {
  CaseStatusSchema,
  CasePrioritySchema,
  CaseClassificationSchema,
  CaseMetadataSchema,
} from "../entities/case.entity";

/**
 * Schema for creating a new case
 *
 * Required fields:
 * - title: Case title (1-500 chars)
 * - organizationId: Parent organization UUID
 * - createdById: Creating user UUID
 *
 * Optional fields with defaults:
 * - description: null
 * - status: DRAFT
 * - priority: MEDIUM
 * - classification: UNCLASSIFIED
 * - assignedToId: null
 * - tags: []
 * - metadata: null
 * - dueDate: null
 */
export const CreateCaseDtoSchema = z.object({
  /** Case title - required */
  title: z
    .string()
    .min(1, "Title is required")
    .max(500, "Title must be at most 500 characters")
    .trim(),

  /** Detailed description - optional */
  description: z
    .string()
    .max(10000, "Description must be at most 10000 characters")
    .trim()
    .nullable()
    .optional()
    .default(null),

  /** Initial status - defaults to DRAFT */
  status: CaseStatusSchema.optional().default("DRAFT"),

  /** Priority level - defaults to MEDIUM */
  priority: CasePrioritySchema.optional().default("MEDIUM"),

  /** Security classification - defaults to UNCLASSIFIED */
  classification: CaseClassificationSchema.optional().default("UNCLASSIFIED"),

  /** Parent organization UUID - required */
  organizationId: z.string().uuid("Invalid organization ID"),

  /** Creating user UUID - required */
  createdById: z.string().uuid("Invalid creator ID"),

  /** Assigned user UUID - optional */
  assignedToId: z
    .string()
    .uuid("Invalid assignee ID")
    .nullable()
    .optional()
    .default(null),

  /** Categorization tags - optional */
  tags: z
    .array(z.string().max(50, "Tag must be at most 50 characters").trim())
    .max(20, "Maximum 20 tags allowed")
    .optional()
    .default([]),

  /** Extensible metadata - optional */
  metadata: CaseMetadataSchema.nullable().optional().default(null),

  /** Target completion date - optional */
  dueDate: z.coerce.date().nullable().optional().default(null),
});

export type CreateCaseDto = z.infer<typeof CreateCaseDtoSchema>;

/**
 * Validates create case request data
 *
 * @param data - Raw input data to validate
 * @returns Validated CreateCaseDto
 * @throws ZodError if validation fails
 */
export function validateCreateCaseDto(data: unknown): CreateCaseDto {
  return CreateCaseDtoSchema.parse(data);
}

/**
 * Safely validates create case request data
 *
 * @param data - Raw input data to validate
 * @returns Result object with success status and data or error
 */
export function safeValidateCreateCaseDto(
  data: unknown,
): z.SafeParseReturnType<unknown, CreateCaseDto> {
  return CreateCaseDtoSchema.safeParse(data);
}

/**
 * Partial schema for internal use when applying defaults
 */
export const CreateCaseInputSchema = CreateCaseDtoSchema.partial({
  status: true,
  priority: true,
  classification: true,
  description: true,
  assignedToId: true,
  tags: true,
  metadata: true,
  dueDate: true,
});

export type CreateCaseInput = z.infer<typeof CreateCaseInputSchema>;
