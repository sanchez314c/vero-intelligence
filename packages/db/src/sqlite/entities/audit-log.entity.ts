/**
 * Audit Log Entity
 *
 * Immutable audit trail for all system operations.
 * Captures who did what, when, and from where.
 */

import { z } from "zod";

export const AUDIT_ACTIONS = [
  // Authentication
  "auth.login",
  "auth.logout",
  "auth.mfa_enabled",
  "auth.mfa_disabled",
  "auth.password_changed",
  "auth.password_reset",

  // User management
  "user.created",
  "user.updated",
  "user.deleted",
  "user.restored",

  // Organization management
  "organization.created",
  "organization.updated",
  "organization.deleted",

  // Case operations
  "case.created",
  "case.updated",
  "case.deleted",
  "case.restored",
  "case.status_changed",
  "case.assigned",

  // Evidence operations
  "evidence.created",
  "evidence.updated",
  "evidence.deleted",
  "evidence.restored",
  "evidence.accessed",

  // Hypothesis operations
  "hypothesis.created",
  "hypothesis.updated",
  "hypothesis.forked",
  "hypothesis.status_changed",

  // Timeline operations
  "timeline_event.created",
  "timeline_event.updated",
  "timeline_event.deleted",

  // System operations
  "system.backup",
  "system.restore",
  "system.export",
  "system.import",
] as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[number] | string;

export const RESOURCE_TYPES = [
  "user",
  "organization",
  "case",
  "evidence",
  "hypothesis",
  "timeline_event",
  "system",
] as const;

export type ResourceType = (typeof RESOURCE_TYPES)[number];

export const AuditLogSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid().nullable(), // Null for system operations
  organizationId: z.string().uuid().nullable(),
  action: z.string().min(1).max(100),
  resourceType: z.string().min(1).max(50),
  resourceId: z.string().nullable(),
  oldValue: z.unknown().nullable(),
  newValue: z.unknown().nullable(),
  ipAddress: z.string().ip().nullable(),
  userAgent: z.string().max(500).nullable(),
  createdAt: z.coerce.date(),
});

export type AuditLog = z.infer<typeof AuditLogSchema>;

export const CreateAuditLogSchema = AuditLogSchema.omit({
  id: true,
  createdAt: true,
}).extend({
  id: z.string().uuid().optional(),
  userId: z.string().uuid().nullable().optional().default(null),
  organizationId: z.string().uuid().nullable().optional().default(null),
  resourceId: z.string().nullable().optional().default(null),
  oldValue: z.unknown().nullable().optional().default(null),
  newValue: z.unknown().nullable().optional().default(null),
  ipAddress: z.string().nullable().optional().default(null),
  userAgent: z.string().max(500).nullable().optional().default(null),
});

export type CreateAuditLog = z.infer<typeof CreateAuditLogSchema>;

/**
 * SQL table definition for audit_logs
 * Note: No foreign keys to preserve audit integrity even if referenced records are deleted
 */
export const AUDIT_LOG_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT,
  organization_id TEXT,
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT,
  old_value TEXT,
  new_value TEXT,
  ip_address TEXT,
  user_agent TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_organization_id ON audit_logs(organization_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_resource_type ON audit_logs(resource_type);
CREATE INDEX IF NOT EXISTS idx_audit_logs_resource_id ON audit_logs(resource_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_audit_logs_composite ON audit_logs(organization_id, resource_type, created_at);
`;

/**
 * Map database row to AuditLog entity
 */
export function mapRowToAuditLog(row: Record<string, unknown>): AuditLog {
  return AuditLogSchema.parse({
    id: row["id"],
    userId: row["user_id"],
    organizationId: row["organization_id"],
    action: row["action"],
    resourceType: row["resource_type"],
    resourceId: row["resource_id"],
    oldValue: row["old_value"] ? JSON.parse(row["old_value"] as string) : null,
    newValue: row["new_value"] ? JSON.parse(row["new_value"] as string) : null,
    ipAddress: row["ip_address"],
    userAgent: row["user_agent"],
    createdAt: row["created_at"],
  });
}

/**
 * Map AuditLog entity to database row
 */
export function mapAuditLogToRow(
  log: Partial<AuditLog>,
): Record<string, unknown> {
  const row: Record<string, unknown> = {};

  if (log.id !== undefined) row["id"] = log.id;
  if (log.userId !== undefined) row["user_id"] = log.userId;
  if (log.organizationId !== undefined)
    row["organization_id"] = log.organizationId;
  if (log.action !== undefined) row["action"] = log.action;
  if (log.resourceType !== undefined) row["resource_type"] = log.resourceType;
  if (log.resourceId !== undefined) row["resource_id"] = log.resourceId;
  if (log.oldValue !== undefined)
    row["old_value"] =
      log.oldValue !== null ? JSON.stringify(log.oldValue) : null;
  if (log.newValue !== undefined)
    row["new_value"] =
      log.newValue !== null ? JSON.stringify(log.newValue) : null;
  if (log.ipAddress !== undefined) row["ip_address"] = log.ipAddress;
  if (log.userAgent !== undefined) row["user_agent"] = log.userAgent;
  if (log.createdAt !== undefined)
    row["created_at"] = log.createdAt.toISOString();

  return row;
}

/**
 * Create audit log entry helper
 */
export function createAuditEntry(
  action: AuditAction,
  resourceType: ResourceType,
  options: {
    userId?: string;
    organizationId?: string;
    resourceId?: string;
    oldValue?: unknown;
    newValue?: unknown;
    ipAddress?: string;
    userAgent?: string;
  } = {},
): CreateAuditLog {
  return {
    action,
    resourceType,
    userId: options.userId ?? null,
    organizationId: options.organizationId ?? null,
    resourceId: options.resourceId ?? null,
    oldValue: options.oldValue ?? null,
    newValue: options.newValue ?? null,
    ipAddress: options.ipAddress ?? null,
    userAgent: options.userAgent ?? null,
  };
}
