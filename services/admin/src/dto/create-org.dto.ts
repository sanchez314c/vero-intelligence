/**
 * @file create-org.dto.ts
 * @description DTOs for organization administration
 * @module @vero/admin/dto
 */

import { z } from "zod.js";

/**
 * Organization settings schema
 */
export const OrganizationSettingsSchema = z.object({
  maxUsers: z.number().int().min(1).max(10000).default(100),
  maxCases: z.number().int().min(1).max(100000).default(1000),
  maxStorageGB: z.number().min(1).max(10000).default(50),
  allowedFileTypes: z
    .array(z.string())
    .default(["pdf", "doc", "docx", "xls", "xlsx", "txt", "csv", "jpg", "png"]),
  retentionDays: z.number().int().min(30).max(3650).default(365),
  mfaRequired: z.boolean().default(false),
  passwordExpiryDays: z.number().int().min(0).max(365).default(90),
  sessionTimeoutMinutes: z.number().int().min(5).max(1440).default(60),
  allowApiAccess: z.boolean().default(true),
  auditLogRetentionDays: z.number().int().min(90).max(3650).default(730),
});

export type OrganizationSettings = z.infer<typeof OrganizationSettingsSchema>;

/**
 * Create organization DTO schema
 */
export const CreateOrgDtoSchema = z.object({
  name: z
    .string()
    .min(2, "Organization name must be at least 2 characters")
    .max(200, "Organization name must not exceed 200 characters")
    .regex(
      /^[a-zA-Z0-9\s&.,'-]+$/,
      "Organization name contains invalid characters",
    )
    .transform((val) => val.trim()),

  description: z
    .string()
    .max(1000, "Description must not exceed 1000 characters")
    .optional()
    .transform((val) => val?.trim()),

  contactEmail: z
    .string()
    .email("Invalid contact email format")
    .transform((val) => val.toLowerCase().trim()),

  contactPhone: z
    .string()
    .regex(/^[+]?[0-9\s()-]{10,20}$/, "Invalid phone number format")
    .optional()
    .transform((val) => val?.replace(/\s/g, "")),

  address: z
    .object({
      street: z.string().max(200).optional(),
      city: z.string().max(100).optional(),
      state: z.string().max(100).optional(),
      postalCode: z.string().max(20).optional(),
      country: z.string().max(100).optional(),
    })
    .optional(),

  settings: OrganizationSettingsSchema.optional(),

  isActive: z.boolean().default(true),

  tier: z
    .enum(["trial", "basic", "professional", "enterprise"])
    .default("trial"),

  trialEndsAt: z.coerce.date().optional(),
});

export type CreateOrgDto = z.infer<typeof CreateOrgDtoSchema>;

/**
 * Validates create organization input data
 * @param data - Raw input data
 * @returns Validated CreateOrgDto
 * @throws ZodError if validation fails
 */
export function validateCreateOrgDto(data: unknown): CreateOrgDto {
  return CreateOrgDtoSchema.parse(data);
}

/**
 * Safely validates create organization input data
 * @param data - Raw input data
 * @returns Validation result with success flag and data or error
 */
export function safeValidateCreateOrgDto(
  data: unknown,
): z.SafeParseReturnType<unknown, CreateOrgDto> {
  return CreateOrgDtoSchema.safeParse(data);
}

/**
 * Update organization DTO schema
 */
export const UpdateOrgDtoSchema = z
  .object({
    name: z
      .string()
      .min(2, "Organization name must be at least 2 characters")
      .max(200, "Organization name must not exceed 200 characters")
      .regex(
        /^[a-zA-Z0-9\s&.,'-]+$/,
        "Organization name contains invalid characters",
      )
      .transform((val) => val.trim())
      .optional(),

    description: z
      .string()
      .max(1000, "Description must not exceed 1000 characters")
      .transform((val) => val?.trim())
      .optional(),

    contactEmail: z
      .string()
      .email("Invalid contact email format")
      .transform((val) => val.toLowerCase().trim())
      .optional(),

    contactPhone: z
      .string()
      .regex(/^[+]?[0-9\s()-]{10,20}$/, "Invalid phone number format")
      .transform((val) => val?.replace(/\s/g, ""))
      .optional(),

    address: z
      .object({
        street: z.string().max(200).optional(),
        city: z.string().max(100).optional(),
        state: z.string().max(100).optional(),
        postalCode: z.string().max(20).optional(),
        country: z.string().max(100).optional(),
      })
      .optional(),

    settings: OrganizationSettingsSchema.partial().optional(),

    isActive: z.boolean().optional(),

    tier: z.enum(["trial", "basic", "professional", "enterprise"]).optional(),

    trialEndsAt: z.coerce.date().optional().nullable(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export type UpdateOrgDto = z.infer<typeof UpdateOrgDtoSchema>;

/**
 * Validates update organization input data
 * @param data - Raw input data
 * @returns Validated UpdateOrgDto
 * @throws ZodError if validation fails
 */
export function validateUpdateOrgDto(data: unknown): UpdateOrgDto {
  return UpdateOrgDtoSchema.parse(data);
}

/**
 * Organization member DTO schema
 */
export const OrgMemberDtoSchema = z.object({
  userId: z.string().uuid("Invalid user ID format"),
  organizationId: z.string().uuid("Invalid organization ID format"),
  role: z.enum(["admin", "manager", "analyst", "viewer"]).default("analyst"),
});

export type OrgMemberDto = z.infer<typeof OrgMemberDtoSchema>;

/**
 * Validates organization member input data
 * @param data - Raw input data
 * @returns Validated OrgMemberDto
 * @throws ZodError if validation fails
 */
export function validateOrgMemberDto(data: unknown): OrgMemberDto {
  return OrgMemberDtoSchema.parse(data);
}

/**
 * Organization response interface
 */
export interface OrganizationResponse {
  id: string;
  name: string;
  description?: string | null;
  contactEmail: string;
  contactPhone?: string | null;
  address?: {
    street?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    country?: string;
  } | null;
  settings: OrganizationSettings;
  isActive: boolean;
  tier: "trial" | "basic" | "professional" | "enterprise";
  trialEndsAt?: Date | null;
  inviteCode: string;
  memberCount: number;
  caseCount: number;
  storageUsedGB: number;
  createdAt: Date;
  updatedAt: Date;
}
