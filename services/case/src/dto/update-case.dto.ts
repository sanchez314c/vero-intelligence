/**
 * Update Case DTO
 *
 * Data transfer object for case update requests.
 * All fields are optional - only provided fields will be updated.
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
 * Schema for updating an existing case
 *
 * All fields are optional. Only provided fields will be updated.
 * Status changes should use the dedicated status endpoint.
 * Assignment changes should use the dedicated assign endpoint.
 */
export const UpdateCaseDtoSchema = z
  .object({
    /** Updated case title */
    title: z
      .string()
      .min(1, "Title cannot be empty")
      .max(500, "Title must be at most 500 characters")
      .trim()
      .optional(),

    /** Updated description */
    description: z
      .string()
      .max(10000, "Description must be at most 10000 characters")
      .trim()
      .nullable()
      .optional(),

    /** Updated priority level */
    priority: CasePrioritySchema.optional(),

    /** Updated classification level (requires appropriate permissions) */
    classification: CaseClassificationSchema.optional(),

    /** Updated tags */
    tags: z
      .array(z.string().max(50, "Tag must be at most 50 characters").trim())
      .max(20, "Maximum 20 tags allowed")
      .optional(),

    /** Updated metadata (merged with existing) */
    metadata: CaseMetadataSchema.nullable().optional(),

    /** Updated due date */
    dueDate: z.coerce.date().nullable().optional(),
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one field must be provided for update",
  );

export type UpdateCaseDto = z.infer<typeof UpdateCaseDtoSchema>;

/**
 * Validates update case request data
 *
 * @param data - Raw input data to validate
 * @returns Validated UpdateCaseDto
 * @throws ZodError if validation fails
 */
export function validateUpdateCaseDto(data: unknown): UpdateCaseDto {
  return UpdateCaseDtoSchema.parse(data);
}

/**
 * Safely validates update case request data
 *
 * @param data - Raw input data to validate
 * @returns Result object with success status and data or error
 */
export function safeValidateUpdateCaseDto(
  data: unknown,
): z.SafeParseReturnType<unknown, UpdateCaseDto> {
  return UpdateCaseDtoSchema.safeParse(data);
}

/**
 * Schema for status change requests
 * Status changes require a reason for audit purposes
 */
export const ChangeStatusDtoSchema = z.object({
  /** Target status */
  status: CaseStatusSchema,

  /** Reason for status change (required for audit trail) */
  reason: z
    .string()
    .min(1, "Reason is required for status changes")
    .max(2000, "Reason must be at most 2000 characters")
    .trim(),
});

export type ChangeStatusDto = z.infer<typeof ChangeStatusDtoSchema>;

/**
 * Validates status change request data
 *
 * @param data - Raw input data to validate
 * @returns Validated ChangeStatusDto
 * @throws ZodError if validation fails
 */
export function validateChangeStatusDto(data: unknown): ChangeStatusDto {
  return ChangeStatusDtoSchema.parse(data);
}

/**
 * Safely validates status change request data
 *
 * @param data - Raw input data to validate
 * @returns Result object with success status and data or error
 */
export function safeValidateChangeStatusDto(
  data: unknown,
): z.SafeParseReturnType<unknown, ChangeStatusDto> {
  return ChangeStatusDtoSchema.safeParse(data);
}

/**
 * Schema for assignment requests
 */
export const AssignCaseDtoSchema = z.object({
  /** User to assign case to (null to unassign) */
  assigneeId: z.string().uuid("Invalid assignee ID").nullable(),

  /** Reason for assignment change */
  reason: z
    .string()
    .min(1, "Reason is required for assignment changes")
    .max(2000, "Reason must be at most 2000 characters")
    .trim()
    .optional(),
});

export type AssignCaseDto = z.infer<typeof AssignCaseDtoSchema>;

/**
 * Validates assignment request data
 *
 * @param data - Raw input data to validate
 * @returns Validated AssignCaseDto
 * @throws ZodError if validation fails
 */
export function validateAssignCaseDto(data: unknown): AssignCaseDto {
  return AssignCaseDtoSchema.parse(data);
}

/**
 * Safely validates assignment request data
 *
 * @param data - Raw input data to validate
 * @returns Result object with success status and data or error
 */
export function safeValidateAssignCaseDto(
  data: unknown,
): z.SafeParseReturnType<unknown, AssignCaseDto> {
  return AssignCaseDtoSchema.safeParse(data);
}
