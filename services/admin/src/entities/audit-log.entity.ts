/**
 * @file audit-log.entity.ts
 * @description Audit log entity for tracking all administrative actions
 * @module @vero/admin/entities
 */

import { z } from "zod.js";

/**
 * Audit action types for tracking administrative operations
 */
export const AuditAction = {
  // User actions
  CREATE_USER: "CREATE_USER",
  UPDATE_USER: "UPDATE_USER",
  DELETE_USER: "DELETE_USER",
  DISABLE_USER: "DISABLE_USER",
  ENABLE_USER: "ENABLE_USER",
  ASSIGN_ROLE: "ASSIGN_ROLE",
  FORCE_PASSWORD_RESET: "FORCE_PASSWORD_RESET",

  // Organization actions
  CREATE_ORG: "CREATE_ORG",
  UPDATE_ORG: "UPDATE_ORG",
  DELETE_ORG: "DELETE_ORG",
  ADD_ORG_MEMBER: "ADD_ORG_MEMBER",
  REMOVE_ORG_MEMBER: "REMOVE_ORG_MEMBER",

  // Authentication events
  LOGIN_SUCCESS: "LOGIN_SUCCESS",
  LOGIN_FAILURE: "LOGIN_FAILURE",
  LOGOUT: "LOGOUT",
  TOKEN_REFRESH: "TOKEN_REFRESH",
  PASSWORD_RESET_REQUEST: "PASSWORD_RESET_REQUEST",
  PASSWORD_RESET_COMPLETE: "PASSWORD_RESET_COMPLETE",
  PASSWORD_CHANGE: "PASSWORD_CHANGE",

  // Case actions
  CREATE_CASE: "CREATE_CASE",
  UPDATE_CASE: "UPDATE_CASE",
  DELETE_CASE: "DELETE_CASE",
  ARCHIVE_CASE: "ARCHIVE_CASE",
  ASSIGN_CASE: "ASSIGN_CASE",

  // Evidence actions
  VIEW_EVIDENCE: "VIEW_EVIDENCE",
  CREATE_EVIDENCE: "CREATE_EVIDENCE",
  UPDATE_EVIDENCE: "UPDATE_EVIDENCE",
  DELETE_EVIDENCE: "DELETE_EVIDENCE",
  DOWNLOAD_EVIDENCE: "DOWNLOAD_EVIDENCE",

  // System actions
  SYSTEM_CONFIG_CHANGE: "SYSTEM_CONFIG_CHANGE",
  EXPORT_AUDIT_LOG: "EXPORT_AUDIT_LOG",
  BACKUP_CREATED: "BACKUP_CREATED",
  BACKUP_RESTORED: "BACKUP_RESTORED",
} as const;

export type AuditActionType = (typeof AuditAction)[keyof typeof AuditAction];

/**
 * Resource types that can be audited
 */
export const ResourceType = {
  USER: "USER",
  ORGANIZATION: "ORGANIZATION",
  CASE: "CASE",
  EVIDENCE: "EVIDENCE",
  DOCUMENT: "DOCUMENT",
  SYSTEM: "SYSTEM",
  SESSION: "SESSION",
} as const;

export type ResourceTypeValue =
  (typeof ResourceType)[keyof typeof ResourceType];

/**
 * Audit log entry schema for validation
 */
export const AuditLogSchema = z.object({
  id: z.string().uuid(),
  timestamp: z.coerce.date(),
  actorId: z.string().uuid(),
  actorEmail: z.string().email(),
  action: z.string(),
  resourceType: z.string(),
  resourceId: z.string(),
  previousState: z.record(z.unknown()).optional().nullable(),
  newState: z.record(z.unknown()).optional().nullable(),
  ipAddress: z.string(),
  userAgent: z.string(),
  organizationId: z.string().uuid().optional().nullable(),
  metadata: z.record(z.unknown()).optional().nullable(),
});

/**
 * Audit log entry interface
 */
export interface AuditLog {
  id: string;
  timestamp: Date;
  actorId: string;
  actorEmail: string;
  action: string;
  resourceType: string;
  resourceId: string;
  previousState?: Record<string, unknown> | null;
  newState?: Record<string, unknown> | null;
  ipAddress: string;
  userAgent: string;
  organizationId?: string | null;
  metadata?: Record<string, unknown> | null;
}

/**
 * Database row representation of audit log
 */
export interface AuditLogRow {
  id: string;
  timestamp: string;
  actor_id: string;
  actor_email: string;
  action: string;
  resource_type: string;
  resource_id: string;
  previous_state: string | null;
  new_state: string | null;
  ip_address: string;
  user_agent: string;
  organization_id: string | null;
  metadata: string | null;
}

/**
 * Converts database row to AuditLog entity
 * @param row - Database row
 * @returns AuditLog entity
 */
export function rowToAuditLog(row: AuditLogRow): AuditLog {
  return {
    id: row.id,
    timestamp: new Date(row.timestamp),
    actorId: row.actor_id,
    actorEmail: row.actor_email,
    action: row.action,
    resourceType: row.resource_type,
    resourceId: row.resource_id,
    previousState: row.previous_state ? JSON.parse(row.previous_state) : null,
    newState: row.new_state ? JSON.parse(row.new_state) : null,
    ipAddress: row.ip_address,
    userAgent: row.user_agent,
    organizationId: row.organization_id,
    metadata: row.metadata ? JSON.parse(row.metadata) : null,
  };
}

/**
 * SQL schema for creating the audit_logs table
 */
export const AUDIT_LOG_TABLE_SCHEMA = `
  CREATE TABLE IF NOT EXISTS audit_logs (
    id TEXT PRIMARY KEY,
    timestamp TEXT NOT NULL DEFAULT (datetime('now')),
    actor_id TEXT NOT NULL,
    actor_email TEXT NOT NULL,
    action TEXT NOT NULL,
    resource_type TEXT NOT NULL,
    resource_id TEXT NOT NULL,
    previous_state TEXT,
    new_state TEXT,
    ip_address TEXT NOT NULL,
    user_agent TEXT NOT NULL,
    organization_id TEXT,
    metadata TEXT,

    -- Indexes for common queries
    CONSTRAINT chk_action CHECK (action != ''),
    CONSTRAINT chk_resource_type CHECK (resource_type != '')
  );

  CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs(timestamp DESC);
  CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_id ON audit_logs(actor_id);
  CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);
  CREATE INDEX IF NOT EXISTS idx_audit_logs_resource_type ON audit_logs(resource_type);
  CREATE INDEX IF NOT EXISTS idx_audit_logs_resource_id ON audit_logs(resource_id);
  CREATE INDEX IF NOT EXISTS idx_audit_logs_organization_id ON audit_logs(organization_id);
`;
