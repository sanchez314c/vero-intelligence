/**
 * @file create-user.dto.ts
 * @description DTO for creating new users via admin interface
 * @module @vero/admin/dto
 */

import { z } from "zod.js";

/**
 * User role enum for validation
 */
export const UserRoleEnum = z.enum(["admin", "manager", "analyst", "viewer"]);
export type UserRole = z.infer<typeof UserRoleEnum>;

/**
 * Create user DTO schema with comprehensive validation
 */
export const CreateUserDtoSchema = z.object({
  email: z
    .string()
    .email("Invalid email format")
    .min(5, "Email must be at least 5 characters")
    .max(255, "Email must not exceed 255 characters")
    .transform((val) => val.toLowerCase().trim()),

  firstName: z
    .string()
    .min(1, "First name is required")
    .max(100, "First name must not exceed 100 characters")
    .regex(/^[a-zA-Z\s'-]+$/, "First name contains invalid characters")
    .transform((val) => val.trim()),

  lastName: z
    .string()
    .min(1, "Last name is required")
    .max(100, "Last name must not exceed 100 characters")
    .regex(/^[a-zA-Z\s'-]+$/, "Last name contains invalid characters")
    .transform((val) => val.trim()),

  password: z
    .string()
    .min(12, "Password must be at least 12 characters")
    .max(128, "Password must not exceed 128 characters")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter")
    .regex(/[0-9]/, "Password must contain at least one number")
    .regex(
      /[^A-Za-z0-9]/,
      "Password must contain at least one special character",
    ),

  role: UserRoleEnum,

  organizationId: z.string().uuid("Invalid organization ID format"),

  isActive: z.boolean().default(true),

  emailVerified: z.boolean().default(false),

  sendWelcomeEmail: z.boolean().default(true),

  forcePasswordChange: z.boolean().default(true),
});

export type CreateUserDto = z.infer<typeof CreateUserDtoSchema>;

/**
 * Validates create user input data
 * @param data - Raw input data
 * @returns Validated CreateUserDto
 * @throws ZodError if validation fails
 */
export function validateCreateUserDto(data: unknown): CreateUserDto {
  return CreateUserDtoSchema.parse(data);
}

/**
 * Safely validates create user input data
 * @param data - Raw input data
 * @returns Validation result with success flag and data or error
 */
export function safeValidateCreateUserDto(
  data: unknown,
): z.SafeParseReturnType<unknown, CreateUserDto> {
  return CreateUserDtoSchema.safeParse(data);
}
