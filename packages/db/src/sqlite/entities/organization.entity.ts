/**
 * Organization Entity
 *
 * Represents a tenant organization in the system.
 * Supports multi-tenancy with organization-scoped data.
 */

import { z } from "zod";

export const OrganizationSettingsSchema = z
  .object({
    maxUsers: z.number().int().positive().optional(),
    maxCases: z.number().int().positive().optional(),
    features: z.array(z.string()).optional(),
    branding: z
      .object({
        primaryColor: z.string().optional(),
        logoUrl: z.string().url().optional(),
      })
      .optional(),
    notifications: z
      .object({
        emailEnabled: z.boolean().optional(),
        webhookUrl: z.string().url().optional(),
      })
      .optional(),
  })
  .passthrough();

export type OrganizationSettings = z.infer<typeof OrganizationSettingsSchema>;

export const OrganizationSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(255),
  slug: z
    .string()
    .min(1)
    .max(100)
    .regex(/^[a-z0-9-]+$/),
  settings: OrganizationSettingsSchema.nullable(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
  deletedAt: z.coerce.date().nullable(),
});

export type Organization = z.infer<typeof OrganizationSchema>;

export const CreateOrganizationSchema = OrganizationSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true,
}).extend({
  id: z.string().uuid().optional(),
});

export type CreateOrganization = z.infer<typeof CreateOrganizationSchema>;

export const UpdateOrganizationSchema = OrganizationSchema.partial().omit({
  id: true,
  createdAt: true,
});

export type UpdateOrganization = z.infer<typeof UpdateOrganizationSchema>;

/**
 * SQL table definition for organizations
 */
export const ORGANIZATION_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS organizations (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  settings TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  deleted_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_organizations_slug ON organizations(slug);
CREATE INDEX IF NOT EXISTS idx_organizations_deleted_at ON organizations(deleted_at);
`;

/**
 * Map database row to Organization entity
 */
export function mapRowToOrganization(
  row: Record<string, unknown>,
): Organization {
  return OrganizationSchema.parse({
    id: row["id"],
    name: row["name"],
    slug: row["slug"],
    settings: row["settings"] ? JSON.parse(row["settings"] as string) : null,
    createdAt: row["created_at"],
    updatedAt: row["updated_at"],
    deletedAt: row["deleted_at"],
  });
}

/**
 * Map Organization entity to database row
 */
export function mapOrganizationToRow(
  org: Partial<Organization>,
): Record<string, unknown> {
  const row: Record<string, unknown> = {};

  if (org.id !== undefined) row["id"] = org.id;
  if (org.name !== undefined) row["name"] = org.name;
  if (org.slug !== undefined) row["slug"] = org.slug;
  if (org.settings !== undefined)
    row["settings"] = org.settings ? JSON.stringify(org.settings) : null;
  if (org.createdAt !== undefined)
    row["created_at"] = org.createdAt.toISOString();
  if (org.updatedAt !== undefined)
    row["updated_at"] = org.updatedAt.toISOString();
  if (org.deletedAt !== undefined)
    row["deleted_at"] = org.deletedAt?.toISOString() ?? null;

  return row;
}
