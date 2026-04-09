/**
 * @file audit-log.service.ts
 * @description Service for managing audit logs with SQLite persistence
 * @module @vero/admin/services
 */

import { Injectable, OnModuleInit, Logger } from "@nestjs/common.js";
import Database from "better-sqlite3.js";
import { randomUUID } from "crypto.js";
import {
  type AuditLog,
  type AuditLogRow,
  rowToAuditLog,
  AUDIT_LOG_TABLE_SCHEMA,
  AuditAction,
  ResourceType,
} from "../entities/audit-log.entity.js";
import type {
  AuditQueryDto,
  PaginatedAuditLogResponse,
  AuditExportDto,
  CreateAuditEntryDto,
  AuditStatisticsResponse,
} from "../dto/audit-query.dto.js";

/**
 * Database path configuration
 */
const DB_PATH = process.env["AUDIT_DB_PATH"] || "./data/audit.db";

/**
 * AuditLogService handles all audit log operations
 * - Create audit entries for administrative actions
 * - Query audit logs with filtering and pagination
 * - Export audit logs in various formats
 * - Generate audit statistics
 */
@Injectable()
export class AuditLogService implements OnModuleInit {
  private readonly logger = new Logger(AuditLogService.name);
  private db: Database.Database | null = null;

  /**
   * Initialize database on module startup
   */
  async onModuleInit(): Promise<void> {
    await this.initializeDatabase();
  }

  /**
   * Initializes the SQLite database and creates tables
   */
  private async initializeDatabase(): Promise<void> {
    try {
      const dbDir = DB_PATH.substring(0, DB_PATH.lastIndexOf("/"));
      if (dbDir && typeof process !== "undefined") {
        const { mkdirSync, existsSync } = await import("fs");
        if (!existsSync(dbDir)) {
          mkdirSync(dbDir, { recursive: true });
        }
      }

      this.db = new Database(DB_PATH);
      this.db.pragma("journal_mode = WAL");
      this.db.pragma("foreign_keys = ON");
      this.db.exec(AUDIT_LOG_TABLE_SCHEMA);
      this.logger.log("Audit database initialized successfully");
    } catch (error) {
      this.logger.error("Failed to initialize audit database:", error);
      throw error;
    }
  }

  /**
   * Ensures database is initialized
   */
  private ensureDb(): Database.Database {
    if (!this.db) {
      throw new Error("Audit database not initialized");
    }
    return this.db;
  }

  /**
   * Creates a new audit log entry
   * @param entry - Audit entry data
   * @returns Created audit log entry
   */
  async createEntry(entry: CreateAuditEntryDto): Promise<AuditLog> {
    const db = this.ensureDb();
    const id = randomUUID();
    const timestamp = new Date().toISOString();

    const stmt = db.prepare(`
      INSERT INTO audit_logs (
        id, timestamp, actor_id, actor_email, action, resource_type, resource_id,
        previous_state, new_state, ip_address, user_agent, organization_id, metadata
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      id,
      timestamp,
      entry.actorId,
      entry.actorEmail,
      entry.action,
      entry.resourceType,
      entry.resourceId,
      entry.previousState ? JSON.stringify(entry.previousState) : null,
      entry.newState ? JSON.stringify(entry.newState) : null,
      entry.ipAddress,
      entry.userAgent,
      entry.organizationId || null,
      entry.metadata ? JSON.stringify(entry.metadata) : null,
    );

    return {
      id,
      timestamp: new Date(timestamp),
      actorId: entry.actorId,
      actorEmail: entry.actorEmail,
      action: entry.action,
      resourceType: entry.resourceType,
      resourceId: entry.resourceId,
      previousState: entry.previousState || null,
      newState: entry.newState || null,
      ipAddress: entry.ipAddress,
      userAgent: entry.userAgent,
      organizationId: entry.organizationId || null,
      metadata: entry.metadata || null,
    };
  }

  /**
   * Logs a user administration action
   */
  async logUserAction(
    actorId: string,
    actorEmail: string,
    action: string,
    targetUserId: string,
    ipAddress: string,
    userAgent: string,
    previousState?: Record<string, unknown>,
    newState?: Record<string, unknown>,
    organizationId?: string,
  ): Promise<AuditLog> {
    return this.createEntry({
      actorId,
      actorEmail,
      action,
      resourceType: ResourceType.USER,
      resourceId: targetUserId,
      previousState,
      newState,
      ipAddress,
      userAgent,
      organizationId,
    });
  }

  /**
   * Logs an organization administration action
   */
  async logOrgAction(
    actorId: string,
    actorEmail: string,
    action: string,
    orgId: string,
    ipAddress: string,
    userAgent: string,
    previousState?: Record<string, unknown>,
    newState?: Record<string, unknown>,
  ): Promise<AuditLog> {
    return this.createEntry({
      actorId,
      actorEmail,
      action,
      resourceType: ResourceType.ORGANIZATION,
      resourceId: orgId,
      previousState,
      newState,
      ipAddress,
      userAgent,
      organizationId: orgId,
    });
  }

  /**
   * Logs an authentication event
   */
  async logAuthEvent(
    userId: string,
    userEmail: string,
    action: string,
    ipAddress: string,
    userAgent: string,
    success: boolean,
    metadata?: Record<string, unknown>,
  ): Promise<AuditLog> {
    return this.createEntry({
      actorId: userId,
      actorEmail: userEmail,
      action,
      resourceType: ResourceType.SESSION,
      resourceId: userId,
      ipAddress,
      userAgent,
      metadata: { success, ...metadata },
    });
  }

  /**
   * Logs evidence access
   */
  async logEvidenceAccess(
    actorId: string,
    actorEmail: string,
    action: string,
    evidenceId: string,
    ipAddress: string,
    userAgent: string,
    organizationId: string,
    caseId?: string,
  ): Promise<AuditLog> {
    return this.createEntry({
      actorId,
      actorEmail,
      action,
      resourceType: ResourceType.EVIDENCE,
      resourceId: evidenceId,
      ipAddress,
      userAgent,
      organizationId,
      metadata: caseId ? { caseId } : undefined,
    });
  }

  /**
   * Queries audit logs with filtering and pagination
   * @param query - Query parameters
   * @returns Paginated audit log response
   */
  async query(query: AuditQueryDto): Promise<PaginatedAuditLogResponse> {
    const db = this.ensureDb();
    const conditions: string[] = [];
    const params: (string | number | Date)[] = [];

    // Build WHERE conditions
    if (query.startDate) {
      conditions.push("timestamp >= ?");
      params.push(query.startDate.toISOString());
    }
    if (query.endDate) {
      conditions.push("timestamp <= ?");
      params.push(query.endDate.toISOString());
    }
    if (query.actorId) {
      conditions.push("actor_id = ?");
      params.push(query.actorId);
    }
    if (query.actorEmail) {
      conditions.push("actor_email = ?");
      params.push(query.actorEmail);
    }
    if (query.action) {
      conditions.push("action = ?");
      params.push(query.action);
    }
    if (query.actions && query.actions.length > 0) {
      const placeholders = query.actions.map(() => "?").join(", ");
      conditions.push(`action IN (${placeholders})`);
      params.push(...query.actions);
    }
    if (query.resourceType) {
      conditions.push("resource_type = ?");
      params.push(query.resourceType);
    }
    if (query.resourceTypes && query.resourceTypes.length > 0) {
      const placeholders = query.resourceTypes.map(() => "?").join(", ");
      conditions.push(`resource_type IN (${placeholders})`);
      params.push(...query.resourceTypes);
    }
    if (query.resourceId) {
      conditions.push("resource_id = ?");
      params.push(query.resourceId);
    }
    if (query.organizationId) {
      conditions.push("organization_id = ?");
      params.push(query.organizationId);
    }
    if (query.ipAddress) {
      conditions.push("ip_address = ?");
      params.push(query.ipAddress);
    }
    if (query.search) {
      conditions.push(
        "(action LIKE ? OR resource_type LIKE ? OR actor_email LIKE ?)",
      );
      const searchPattern = `%${query.search}%`;
      params.push(searchPattern, searchPattern, searchPattern);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    // Column mapping for sort
    const columnMap: Record<string, string> = {
      timestamp: "timestamp",
      action: "action",
      actorEmail: "actor_email",
      resourceType: "resource_type",
    };
    const sortColumn = columnMap[query.sortBy] || "timestamp";
    const sortOrder = query.sortOrder.toUpperCase();

    // Get total count
    const countStmt = db.prepare(
      `SELECT COUNT(*) as count FROM audit_logs ${whereClause}`,
    );
    const countResult = countStmt.get(...params) as { count: number };
    const total = countResult.count;

    // Calculate pagination
    const offset = (query.page - 1) * query.limit;
    const totalPages = Math.ceil(total / query.limit);

    // Get paginated data
    const dataStmt = db.prepare(`
      SELECT * FROM audit_logs
      ${whereClause}
      ORDER BY ${sortColumn} ${sortOrder}
      LIMIT ? OFFSET ?
    `);

    const rows = dataStmt.all(...params, query.limit, offset) as AuditLogRow[];
    const data = rows.map(rowToAuditLog);

    return {
      data,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages,
        hasNextPage: query.page < totalPages,
        hasPreviousPage: query.page > 1,
      },
      filters: {
        startDate: query.startDate,
        endDate: query.endDate,
        actorId: query.actorId,
        action: query.action,
        resourceType: query.resourceType,
        organizationId: query.organizationId,
      },
    };
  }

  /**
   * Gets a single audit log entry by ID
   * @param id - Audit log ID
   * @returns Audit log entry or null
   */
  async getById(id: string): Promise<AuditLog | null> {
    const db = this.ensureDb();
    const stmt = db.prepare("SELECT * FROM audit_logs WHERE id = ?");
    const row = stmt.get(id) as AuditLogRow | undefined;
    return row ? rowToAuditLog(row) : null;
  }

  /**
   * Exports audit logs based on criteria
   * @param exportDto - Export parameters
   * @returns Array of audit log entries
   */
  async export(exportDto: AuditExportDto): Promise<AuditLog[]> {
    const db = this.ensureDb();
    const conditions: string[] = ["timestamp >= ?", "timestamp <= ?"];
    const params: (string | number)[] = [
      exportDto.startDate.toISOString(),
      exportDto.endDate.toISOString(),
    ];

    if (exportDto.actions && exportDto.actions.length > 0) {
      const placeholders = exportDto.actions.map(() => "?").join(", ");
      conditions.push(`action IN (${placeholders})`);
      params.push(...exportDto.actions);
    }
    if (exportDto.resourceTypes && exportDto.resourceTypes.length > 0) {
      const placeholders = exportDto.resourceTypes.map(() => "?").join(", ");
      conditions.push(`resource_type IN (${placeholders})`);
      params.push(...exportDto.resourceTypes);
    }
    if (exportDto.organizationId) {
      conditions.push("organization_id = ?");
      params.push(exportDto.organizationId);
    }

    const whereClause = `WHERE ${conditions.join(" AND ")}`;

    const stmt = db.prepare(`
      SELECT * FROM audit_logs
      ${whereClause}
      ORDER BY timestamp DESC
      LIMIT ?
    `);

    const rows = stmt.all(...params, exportDto.maxRecords) as AuditLogRow[];
    return rows.map(rowToAuditLog);
  }

  /**
   * Gets audit statistics for a time period
   * @param startDate - Start date
   * @param endDate - End date
   * @param organizationId - Optional organization filter
   * @returns Audit statistics
   */
  async getStatistics(
    startDate: Date,
    endDate: Date,
    organizationId?: string,
  ): Promise<AuditStatisticsResponse> {
    const db = this.ensureDb();
    const baseCondition = organizationId
      ? "WHERE timestamp >= ? AND timestamp <= ? AND organization_id = ?"
      : "WHERE timestamp >= ? AND timestamp <= ?";
    const baseParams = organizationId
      ? [startDate.toISOString(), endDate.toISOString(), organizationId]
      : [startDate.toISOString(), endDate.toISOString()];

    // Total entries
    const totalStmt = db.prepare(
      `SELECT COUNT(*) as count FROM audit_logs ${baseCondition}`,
    );
    const totalResult = totalStmt.get(...baseParams) as { count: number };

    // Entries by action
    const actionStmt = db.prepare(`
      SELECT action, COUNT(*) as count FROM audit_logs
      ${baseCondition}
      GROUP BY action
      ORDER BY count DESC
    `);
    const actionResults = actionStmt.all(...baseParams) as Array<{
      action: string;
      count: number;
    }>;
    const entriesByAction: Record<string, number> = {};
    for (const row of actionResults) {
      entriesByAction[row.action] = row.count;
    }

    // Entries by resource type
    const resourceStmt = db.prepare(`
      SELECT resource_type, COUNT(*) as count FROM audit_logs
      ${baseCondition}
      GROUP BY resource_type
      ORDER BY count DESC
    `);
    const resourceResults = resourceStmt.all(...baseParams) as Array<{
      resource_type: string;
      count: number;
    }>;
    const entriesByResourceType: Record<string, number> = {};
    for (const row of resourceResults) {
      entriesByResourceType[row.resource_type] = row.count;
    }

    // Entries by day
    const dayStmt = db.prepare(`
      SELECT date(timestamp) as date, COUNT(*) as count FROM audit_logs
      ${baseCondition}
      GROUP BY date(timestamp)
      ORDER BY date DESC
      LIMIT 30
    `);
    const dayResults = dayStmt.all(...baseParams) as Array<{
      date: string;
      count: number;
    }>;

    // Top actors
    const actorStmt = db.prepare(`
      SELECT actor_id, actor_email, COUNT(*) as count FROM audit_logs
      ${baseCondition}
      GROUP BY actor_id, actor_email
      ORDER BY count DESC
      LIMIT 10
    `);
    const actorResults = actorStmt.all(...baseParams) as Array<{
      actor_id: string;
      actor_email: string;
      count: number;
    }>;
    const topActors = actorResults.map((row) => ({
      actorId: row.actor_id,
      actorEmail: row.actor_email,
      count: row.count,
    }));

    // Recent failures
    const failureStmt = db.prepare(`
      SELECT * FROM audit_logs
      ${baseCondition} AND action LIKE '%FAILURE%'
      ORDER BY timestamp DESC
      LIMIT 10
    `);
    const failureRows = failureStmt.all(...baseParams) as AuditLogRow[];
    const recentFailures = failureRows.map(rowToAuditLog);

    return {
      totalEntries: totalResult.count,
      entriesByAction,
      entriesByResourceType,
      entriesByDay: dayResults,
      topActors,
      recentFailures,
    };
  }

  /**
   * Purges old audit logs based on retention policy
   * @param retentionDays - Number of days to retain
   * @returns Number of deleted entries
   */
  async purgeOldEntries(retentionDays: number): Promise<number> {
    const db = this.ensureDb();
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - retentionDays);

    const stmt = db.prepare("DELETE FROM audit_logs WHERE timestamp < ?");
    const result = stmt.run(cutoffDate.toISOString());
    this.logger.log(
      `Purged ${result.changes} audit log entries older than ${retentionDays} days`,
    );
    return result.changes;
  }

  /**
   * Closes the database connection
   */
  async close(): Promise<void> {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }
}
