import { z } from "zod";

/**
 * User role enumeration for RBAC
 */
export const UserRole = {
  ADMIN: "ADMIN",
  ANALYST: "ANALYST",
  VIEWER: "VIEWER",
} as const;

export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export const UserRoleSchema = z.enum(["ADMIN", "ANALYST", "VIEWER"]);

/**
 * User account status
 */
export const UserStatus = {
  ACTIVE: "ACTIVE",
  INACTIVE: "INACTIVE",
  SUSPENDED: "SUSPENDED",
  PENDING: "PENDING",
} as const;

export type UserStatus = (typeof UserStatus)[keyof typeof UserStatus];

export const UserStatusSchema = z.enum([
  "ACTIVE",
  "INACTIVE",
  "SUSPENDED",
  "PENDING",
]);

/**
 * Organization type classification
 */
export const OrganizationType = {
  ENTERPRISE: "ENTERPRISE",
  GOVERNMENT: "GOVERNMENT",
  ACADEMIC: "ACADEMIC",
  NON_PROFIT: "NON_PROFIT",
  INDIVIDUAL: "INDIVIDUAL",
} as const;

export type OrganizationType =
  (typeof OrganizationType)[keyof typeof OrganizationType];

export const OrganizationTypeSchema = z.enum([
  "ENTERPRISE",
  "GOVERNMENT",
  "ACADEMIC",
  "NON_PROFIT",
  "INDIVIDUAL",
]);

/**
 * Organization subscription tier
 */
export const SubscriptionTier = {
  FREE: "FREE",
  BASIC: "BASIC",
  PROFESSIONAL: "PROFESSIONAL",
  ENTERPRISE: "ENTERPRISE",
} as const;

export type SubscriptionTier =
  (typeof SubscriptionTier)[keyof typeof SubscriptionTier];

export const SubscriptionTierSchema = z.enum([
  "FREE",
  "BASIC",
  "PROFESSIONAL",
  "ENTERPRISE",
]);

/**
 * Organization entity schema
 */
export const OrganizationSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(200),
  slug: z
    .string()
    .min(1)
    .max(100)
    .regex(/^[a-z0-9-]+$/),
  type: OrganizationTypeSchema,
  description: z.string().max(2000).optional(),
  website: z.string().url().optional(),
  logoUrl: z.string().url().optional(),
  subscriptionTier: SubscriptionTierSchema.default("FREE"),
  subscriptionExpiresAt: z.coerce.date().optional(),
  settings: z
    .object({
      allowedDomains: z.array(z.string()).default([]),
      mfaRequired: z.boolean().default(false),
      sessionTimeoutMinutes: z.number().int().positive().default(480),
      maxCases: z.number().int().positive().optional(),
      maxUsersPerCase: z.number().int().positive().optional(),
      maxStorageGb: z.number().positive().optional(),
      aiCreditsPerMonth: z.number().int().nonnegative().optional(),
      aiCreditsUsed: z.number().int().nonnegative().default(0),
      aiCreditsResetAt: z.coerce.date().optional(),
      customBranding: z.boolean().default(false),
      ssoEnabled: z.boolean().default(false),
      ssoProvider: z.string().optional(),
      ssoConfig: z.record(z.string(), z.unknown()).optional(),
    })
    .default({}),
  contactEmail: z.string().email().optional(),
  contactPhone: z.string().optional(),
  billingAddress: z
    .object({
      street: z.string(),
      city: z.string(),
      state: z.string().optional(),
      country: z.string(),
      postalCode: z.string(),
    })
    .optional(),
  isActive: z.boolean().default(true),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export type Organization = z.infer<typeof OrganizationSchema>;

/**
 * Schema for creating an organization
 */
export const OrganizationCreateSchema = z.object({
  name: z.string().min(1).max(200),
  slug: z
    .string()
    .min(1)
    .max(100)
    .regex(/^[a-z0-9-]+$/),
  type: OrganizationTypeSchema,
  description: z.string().max(2000).optional(),
  website: z.string().url().optional(),
  contactEmail: z.string().email().optional(),
  subscriptionTier: SubscriptionTierSchema.default("FREE"),
});

export type OrganizationCreate = z.infer<typeof OrganizationCreateSchema>;

/**
 * Schema for updating an organization
 */
export const OrganizationUpdateSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  description: z.string().max(2000).optional(),
  website: z.string().url().optional(),
  logoUrl: z.string().url().optional(),
  settings: OrganizationSchema.shape.settings.optional(),
  contactEmail: z.string().email().optional(),
  contactPhone: z.string().optional(),
  billingAddress: OrganizationSchema.shape.billingAddress.optional(),
  isActive: z.boolean().optional(),
});

export type OrganizationUpdate = z.infer<typeof OrganizationUpdateSchema>;

/**
 * User preferences schema
 */
export const UserPreferencesSchema = z.object({
  theme: z.enum(["light", "dark", "system"]).default("system"),
  language: z.string().default("en"),
  timezone: z.string().default("UTC"),
  dateFormat: z.string().default("YYYY-MM-DD"),
  timeFormat: z.enum(["12h", "24h"]).default("24h"),
  notifications: z
    .object({
      email: z.boolean().default(true),
      browser: z.boolean().default(true),
      caseUpdates: z.boolean().default(true),
      hypothesisChanges: z.boolean().default(true),
      newEvidence: z.boolean().default(true),
      agentCompletion: z.boolean().default(true),
      weeklyDigest: z.boolean().default(false),
    })
    .default({}),
  defaultCaseView: z.enum(["list", "board", "timeline"]).default("list"),
  graphSettings: z
    .object({
      layoutAlgorithm: z.string().default("force-directed"),
      showLabels: z.boolean().default(true),
      nodeSize: z.enum(["small", "medium", "large"]).default("medium"),
      edgeThickness: z.enum(["thin", "medium", "thick"]).default("medium"),
    })
    .default({}),
});

export type UserPreferences = z.infer<typeof UserPreferencesSchema>;

/**
 * Core User entity schema
 */
export const UserSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  name: z.string().min(1).max(200),
  firstName: z.string().max(100).optional(),
  lastName: z.string().max(100).optional(),
  avatarUrl: z.string().url().optional(),
  organizationId: z.string().uuid(),
  role: UserRoleSchema,
  status: UserStatusSchema.default("PENDING"),
  preferences: UserPreferencesSchema.default({}),
  passwordHash: z.string().optional(),
  passwordChangedAt: z.coerce.date().optional(),
  mfaEnabled: z.boolean().default(false),
  mfaSecret: z.string().optional(),
  mfaBackupCodes: z.array(z.string()).default([]),
  emailVerified: z.boolean().default(false),
  emailVerifiedAt: z.coerce.date().optional(),
  lastLoginAt: z.coerce.date().optional(),
  lastLoginIp: z.string().ip().optional(),
  failedLoginAttempts: z.number().int().nonnegative().default(0),
  lockedUntil: z.coerce.date().optional(),
  invitedBy: z.string().uuid().optional(),
  invitedAt: z.coerce.date().optional(),
  metadata: z.record(z.string(), z.unknown()).default({}),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export type User = z.infer<typeof UserSchema>;

/**
 * Safe user schema without sensitive fields
 */
export const UserPublicSchema = UserSchema.omit({
  passwordHash: true,
  mfaSecret: true,
  mfaBackupCodes: true,
  failedLoginAttempts: true,
  lockedUntil: true,
});

export type UserPublic = z.infer<typeof UserPublicSchema>;

/**
 * Schema for creating a new user
 */
export const UserCreateSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1).max(200),
  firstName: z.string().max(100).optional(),
  lastName: z.string().max(100).optional(),
  organizationId: z.string().uuid(),
  role: UserRoleSchema.default("VIEWER"),
  password: z
    .string()
    .min(8)
    .regex(/[0-9]/, "Password must contain at least one number")
    .regex(
      /[^a-zA-Z0-9]/,
      "Password must contain at least one special character",
    ),
  invitedBy: z.string().uuid().optional(),
});

export type UserCreate = z.infer<typeof UserCreateSchema>;

/**
 * Schema for updating a user
 */
export const UserUpdateSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  firstName: z.string().max(100).optional(),
  lastName: z.string().max(100).optional(),
  avatarUrl: z.string().url().optional(),
  role: UserRoleSchema.optional(),
  status: UserStatusSchema.optional(),
  preferences: UserPreferencesSchema.partial().optional(),
  mfaEnabled: z.boolean().optional(),
  emailVerified: z.boolean().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export type UserUpdate = z.infer<typeof UserUpdateSchema>;

/**
 * Password change schema
 */
export const PasswordChangeSchema = z.object({
  currentPassword: z.string(),
  newPassword: z
    .string()
    .min(8)
    .regex(/[0-9]/, "Password must contain at least one number")
    .regex(
      /[^a-zA-Z0-9]/,
      "Password must contain at least one special character",
    ),
});

export type PasswordChange = z.infer<typeof PasswordChangeSchema>;

/**
 * Session schema for authenticated users
 */
export const SessionSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  organizationId: z.string().uuid(),
  roles: z.array(UserRoleSchema),
  token: z.string(),
  refreshToken: z.string().optional(),
  expiresAt: z.coerce.date(),
  refreshExpiresAt: z.coerce.date().optional(),
  ipAddress: z.string().ip().optional(),
  userAgent: z.string().optional(),
  deviceId: z.string().optional(),
  isActive: z.boolean().default(true),
  lastActivityAt: z.coerce.date(),
  createdAt: z.coerce.date(),
});

export type Session = z.infer<typeof SessionSchema>;

/**
 * Authentication request schema
 */
export const AuthRequestSchema = z.object({
  email: z.string().email(),
  password: z.string(),
  mfaCode: z.string().length(6).optional(),
  rememberMe: z.boolean().default(false),
});

export type AuthRequest = z.infer<typeof AuthRequestSchema>;

/**
 * Authentication response schema
 */
export const AuthResponseSchema = z.object({
  user: UserPublicSchema,
  session: SessionSchema,
  requiresMfa: z.boolean().default(false),
});

export type AuthResponse = z.infer<typeof AuthResponseSchema>;

/**
 * Token refresh request schema
 */
export const TokenRefreshSchema = z.object({
  refreshToken: z.string(),
});

export type TokenRefresh = z.infer<typeof TokenRefreshSchema>;

/**
 * User invitation schema
 */
export const UserInvitationSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  organizationId: z.string().uuid(),
  role: UserRoleSchema,
  invitedBy: z.string().uuid(),
  token: z.string(),
  expiresAt: z.coerce.date(),
  acceptedAt: z.coerce.date().optional(),
  createdAt: z.coerce.date(),
});

export type UserInvitation = z.infer<typeof UserInvitationSchema>;

/**
 * Audit log entry schema
 */
export const AuditLogSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  organizationId: z.string().uuid(),
  action: z.string(),
  resourceType: z.string(),
  resourceId: z.string().uuid().optional(),
  details: z.record(z.string(), z.unknown()).default({}),
  ipAddress: z.string().ip().optional(),
  userAgent: z.string().optional(),
  timestamp: z.coerce.date(),
});

export type AuditLog = z.infer<typeof AuditLogSchema>;
