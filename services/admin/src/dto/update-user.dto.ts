/**
 * @file update-user.dto.ts
 * @description DTO for updating existing users via admin interface
 * @module @vero/admin/dto
 */

import { z } from "zod.js";
import { UserRoleEnum } from "./create-user.dto.js.js";

/**
 * Update user DTO schema - all fields optional
 */
export const UpdateUserDtoSchema = z
  .object({
    email: z
      .string()
      .email("Invalid email format")
      .min(5, "Email must be at least 5 characters")
      .max(255, "Email must not exceed 255 characters")
      .transform((val) => val.toLowerCase().trim())
      .optional(),

    firstName: z
      .string()
      .min(1, "First name is required")
      .max(100, "First name must not exceed 100 characters")
      .regex(/^[a-zA-Z\s'-]+$/, "First name contains invalid characters")
      .transform((val) => val.trim())
      .optional(),

    lastName: z
      .string()
      .min(1, "Last name is required")
      .max(100, "Last name must not exceed 100 characters")
      .regex(/^[a-zA-Z\s'-]+$/, "Last name contains invalid characters")
      .transform((val) => val.trim())
      .optional(),

    role: UserRoleEnum.optional(),

    organizationId: z
      .string()
      .uuid("Invalid organization ID format")
      .optional(),

    isActive: z.boolean().optional(),

    emailVerified: z.boolean().optional(),

    mfaEnabled: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export type UpdateUserDto = z.infer<typeof UpdateUserDtoSchema>;

/**
 * Validates update user input data
 * @param data - Raw input data
 * @returns Validated UpdateUserDto
 * @throws ZodError if validation fails
 */
export function validateUpdateUserDto(data: unknown): UpdateUserDto {
  return UpdateUserDtoSchema.parse(data);
}

/**
 * Safely validates update user input data
 * @param data - Raw input data
 * @returns Validation result with success flag and data or error
 */
export function safeValidateUpdateUserDto(
  data: unknown,
): z.SafeParseReturnType<unknown, UpdateUserDto> {
  return UpdateUserDtoSchema.safeParse(data);
}

/**
 * Force password reset DTO schema
 */
export const ForcePasswordResetDtoSchema = z.object({
  userId: z.string().uuid("Invalid user ID format"),
  newPassword: z
    .string()
    .min(12, "Password must be at least 12 characters")
    .max(128, "Password must not exceed 128 characters")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter")
    .regex(/[0-9]/, "Password must contain at least one number")
    .regex(
      /[^A-Za-z0-9]/,
      "Password must contain at least one special character",
    )
    .optional(),
  generateTemporary: z.boolean().default(false),
  notifyUser: z.boolean().default(true),
});

export type ForcePasswordResetDto = z.infer<typeof ForcePasswordResetDtoSchema>;

/**
 * Validates force password reset input data
 * @param data - Raw input data
 * @returns Validated ForcePasswordResetDto
 * @throws ZodError if validation fails
 */
export function validateForcePasswordResetDto(
  data: unknown,
): ForcePasswordResetDto {
  return ForcePasswordResetDtoSchema.parse(data);
}

/**
 * Bulk user update DTO schema
 */
export const BulkUserActionDtoSchema = z
  .object({
    userIds: z
      .array(z.string().uuid("Invalid user ID format"))
      .min(1, "At least one user ID is required")
      .max(100, "Maximum 100 users per bulk operation"),
    action: z.enum(["enable", "disable", "delete", "assignRole"]),
    role: UserRoleEnum.optional(),
  })
  .refine((data) => data.action !== "assignRole" || data.role !== undefined, {
    message: "Role must be provided for assignRole action",
  });

export type BulkUserActionDto = z.infer<typeof BulkUserActionDtoSchema>;

/**
 * Validates bulk user action input data
 * @param data - Raw input data
 * @returns Validated BulkUserActionDto
 * @throws ZodError if validation fails
 */
export function validateBulkUserActionDto(data: unknown): BulkUserActionDto {
  return BulkUserActionDtoSchema.parse(data);
}
