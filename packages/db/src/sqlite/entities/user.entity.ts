/**
 * User Entity
 *
 * Represents a user in the system with authentication
 * and authorization properties.
 */

import { z } from "zod";

export const USER_ROLES = ["admin", "analyst", "viewer"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const UserRoleSchema = z.enum(USER_ROLES);

export const UserSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email().max(255),
  passwordHash: z.string().min(1),
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  organizationId: z.string().uuid(),
  role: UserRoleSchema,
  mfaEnabled: z.boolean(),
  mfaSecret: z.string().nullable(),
  lastLoginAt: z.coerce.date().nullable(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
  deletedAt: z.coerce.date().nullable(),
});

export type User = z.infer<typeof UserSchema>;

export const CreateUserSchema = UserSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true,
  lastLoginAt: true,
}).extend({
  id: z.string().uuid().optional(),
  mfaEnabled: z.boolean().optional().default(false),
  mfaSecret: z.string().nullable().optional().default(null),
});

export type CreateUser = z.infer<typeof CreateUserSchema>;

export const UpdateUserSchema = UserSchema.partial().omit({
  id: true,
  createdAt: true,
  passwordHash: true,
});

export type UpdateUser = z.infer<typeof UpdateUserSchema>;

export const UserPublicSchema = UserSchema.omit({
  passwordHash: true,
  mfaSecret: true,
});

export type UserPublic = z.infer<typeof UserPublicSchema>;

/**
 * SQL table definition for users
 */
export const USER_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'analyst', 'viewer')),
  mfa_enabled INTEGER NOT NULL DEFAULT 0,
  mfa_secret TEXT,
  last_login_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  deleted_at TEXT,
  FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_organization_id ON users(organization_id);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_deleted_at ON users(deleted_at);
`;

/**
 * Map database row to User entity
 */
export function mapRowToUser(row: Record<string, unknown>): User {
  return UserSchema.parse({
    id: row["id"],
    email: row["email"],
    passwordHash: row["password_hash"],
    firstName: row["first_name"],
    lastName: row["last_name"],
    organizationId: row["organization_id"],
    role: row["role"],
    mfaEnabled: Boolean(row["mfa_enabled"]),
    mfaSecret: row["mfa_secret"],
    lastLoginAt: row["last_login_at"],
    createdAt: row["created_at"],
    updatedAt: row["updated_at"],
    deletedAt: row["deleted_at"],
  });
}

/**
 * Map User entity to database row
 */
export function mapUserToRow(user: Partial<User>): Record<string, unknown> {
  const row: Record<string, unknown> = {};

  if (user.id !== undefined) row["id"] = user.id;
  if (user.email !== undefined) row["email"] = user.email;
  if (user.passwordHash !== undefined) row["password_hash"] = user.passwordHash;
  if (user.firstName !== undefined) row["first_name"] = user.firstName;
  if (user.lastName !== undefined) row["last_name"] = user.lastName;
  if (user.organizationId !== undefined)
    row["organization_id"] = user.organizationId;
  if (user.role !== undefined) row["role"] = user.role;
  if (user.mfaEnabled !== undefined)
    row["mfa_enabled"] = user.mfaEnabled ? 1 : 0;
  if (user.mfaSecret !== undefined) row["mfa_secret"] = user.mfaSecret;
  if (user.lastLoginAt !== undefined)
    row["last_login_at"] = user.lastLoginAt?.toISOString() ?? null;
  if (user.createdAt !== undefined)
    row["created_at"] = user.createdAt.toISOString();
  if (user.updatedAt !== undefined)
    row["updated_at"] = user.updatedAt.toISOString();
  if (user.deletedAt !== undefined)
    row["deleted_at"] = user.deletedAt?.toISOString() ?? null;

  return row;
}

/**
 * Map User entity to public-safe representation
 */
export function toPublicUser(user: User): UserPublic {
  return UserPublicSchema.parse(user);
}
