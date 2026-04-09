import { z } from "zod";

/**
 * User role enumeration
 */
export const UserRole = {
  ADMIN: "admin",
  MANAGER: "manager",
  ANALYST: "analyst",
  VIEWER: "viewer",
} as const;

export type UserRole = (typeof UserRole)[keyof typeof UserRole];

/**
 * User response schema (sanitized user data without sensitive fields)
 */
export const UserResponseSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  firstName: z.string(),
  lastName: z.string(),
  organizationId: z.string().uuid(),
  organizationName: z.string().optional(),
  role: z.enum(["admin", "manager", "analyst", "viewer"]),
  isActive: z.boolean(),
  emailVerified: z.boolean(),
  mfaEnabled: z.boolean(),
  lastLoginAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type UserResponse = z.infer<typeof UserResponseSchema>;

/**
 * Token response schema
 */
export const TokenResponseSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  expiresIn: z.number().int().positive(),
  tokenType: z.literal("Bearer"),
  user: UserResponseSchema,
});

export type TokenResponse = z.infer<typeof TokenResponseSchema>;

/**
 * Refresh token request schema
 */
export const RefreshTokenDtoSchema = z.object({
  refreshToken: z.string().min(1, "Refresh token is required"),
});

export type RefreshTokenDto = z.infer<typeof RefreshTokenDtoSchema>;

/**
 * Validates refresh token request data
 * @param data - Raw input data to validate
 * @returns Validated RefreshTokenDto
 * @throws ZodError if validation fails
 */
export function validateRefreshTokenDto(data: unknown): RefreshTokenDto {
  return RefreshTokenDtoSchema.parse(data);
}

/**
 * JWT payload schema
 */
export const JwtPayloadSchema = z.object({
  sub: z.string().uuid(),
  email: z.string().email(),
  organizationId: z.string().uuid(),
  role: z.enum(["admin", "manager", "analyst", "viewer"]),
  iat: z.number().int().optional(),
  exp: z.number().int().optional(),
});

export type JwtPayload = z.infer<typeof JwtPayloadSchema>;

/**
 * Forgot password request schema
 */
export const ForgotPasswordDtoSchema = z.object({
  email: z
    .string()
    .email("Invalid email format")
    .min(1, "Email is required")
    .transform((val) => val.toLowerCase().trim()),
});

export type ForgotPasswordDto = z.infer<typeof ForgotPasswordDtoSchema>;

/**
 * Reset password request schema
 */
export const ResetPasswordDtoSchema = z.object({
  token: z.string().min(1, "Reset token is required"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password must be at most 128 characters")
    .refine(
      (val) => /\d/.test(val),
      "Password must contain at least one number",
    )
    .refine(
      (val) => /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(val),
      "Password must contain at least one special character",
    ),
});

export type ResetPasswordDto = z.infer<typeof ResetPasswordDtoSchema>;

/**
 * Change password request schema
 */
export const ChangePasswordDtoSchema = z.object({
  oldPassword: z.string().min(1, "Current password is required"),
  newPassword: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password must be at most 128 characters")
    .refine(
      (val) => /\d/.test(val),
      "Password must contain at least one number",
    )
    .refine(
      (val) => /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(val),
      "Password must contain at least one special character",
    ),
});

export type ChangePasswordDto = z.infer<typeof ChangePasswordDtoSchema>;

/**
 * Validates forgot password request data
 */
export function validateForgotPasswordDto(data: unknown): ForgotPasswordDto {
  return ForgotPasswordDtoSchema.parse(data);
}

/**
 * Validates reset password request data
 */
export function validateResetPasswordDto(data: unknown): ResetPasswordDto {
  return ResetPasswordDtoSchema.parse(data);
}

/**
 * Validates change password request data
 */
export function validateChangePasswordDto(data: unknown): ChangePasswordDto {
  return ChangePasswordDtoSchema.parse(data);
}
