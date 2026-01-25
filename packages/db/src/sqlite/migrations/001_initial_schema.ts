/**
 * Initial Database Schema Migration
 *
 * Creates all core tables with proper foreign keys and indexes.
 * Includes migration tracking for version management.
 */

import { createHash } from "node:crypto";
import type { Database as DatabaseType } from "better-sqlite3";
import { getDatabase } from "../connection.js";
import {
  ORGANIZATION_TABLE_SQL,
  USER_TABLE_SQL,
  CASE_TABLE_SQL,
  EVIDENCE_TABLE_SQL,
  HYPOTHESIS_TABLE_SQL,
  TIMELINE_EVENT_TABLE_SQL,
  AUDIT_LOG_TABLE_SQL,
} from "../entities/index.js";

export const MIGRATION_VERSION = "001";
export const MIGRATION_NAME = "initial_schema";
export const MIGRATION_DESCRIPTION =
  "Creates initial database schema with all core tables";

/**
 * Migration tracking table SQL
 */
const MIGRATIONS_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS _migrations (
  version TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  applied_at TEXT NOT NULL DEFAULT (datetime('now')),
  checksum TEXT
);

CREATE INDEX IF NOT EXISTS idx_migrations_applied_at ON _migrations(applied_at);
`;

/**
 * Check if migration has already been applied
 */
export function isMigrationApplied(
  version: string,
  db?: DatabaseType,
): boolean {
  const database = db ?? getDatabase();

  // Check if _migrations table exists
  const tableExists = database
    .prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name='_migrations'",
    )
    .get();

  if (!tableExists) {
    return false;
  }

  const migration = database
    .prepare("SELECT version FROM _migrations WHERE version = ?")
    .get(version);

  return migration !== undefined;
}

/**
 * Record that a migration has been applied
 */
function recordMigration(
  version: string,
  name: string,
  description: string,
  checksum: string,
  db: DatabaseType,
): void {
  db.prepare(
    `INSERT INTO _migrations (version, name, description, checksum, applied_at)
     VALUES (?, ?, ?, ?, datetime('now'))`,
  ).run(version, name, description, checksum);
}

/**
 * Calculate a SHA-256 checksum for the migration SQL.
 * Replaced the previous djb2 hash (high collision rate, weak integrity guarantees).
 */
function calculateChecksum(sql: string): string {
  return createHash("sha256").update(sql, "utf8").digest("hex");
}

/**
 * Run the initial schema migration
 */
export function runMigration(db?: DatabaseType): void {
  const database = db ?? getDatabase();

  // Check if already applied
  if (isMigrationApplied(MIGRATION_VERSION, database)) {
    console.log(
      `Migration ${MIGRATION_VERSION}_${MIGRATION_NAME} already applied, skipping.`,
    );
    return;
  }

  console.log(`Applying migration ${MIGRATION_VERSION}_${MIGRATION_NAME}...`);

  // Collect all SQL for checksum
  const allSql = [
    MIGRATIONS_TABLE_SQL,
    ORGANIZATION_TABLE_SQL,
    USER_TABLE_SQL,
    CASE_TABLE_SQL,
    EVIDENCE_TABLE_SQL,
    HYPOTHESIS_TABLE_SQL,
    TIMELINE_EVENT_TABLE_SQL,
    AUDIT_LOG_TABLE_SQL,
  ].join("\n");

  const checksum = calculateChecksum(allSql);

  // Execute migration in a transaction
  const migrate = database.transaction(() => {
    // Create migrations tracking table first
    database.exec(MIGRATIONS_TABLE_SQL);

    // Create core tables in dependency order
    console.log("  Creating organizations table...");
    database.exec(ORGANIZATION_TABLE_SQL);

    console.log("  Creating users table...");
    database.exec(USER_TABLE_SQL);

    console.log("  Creating cases table...");
    database.exec(CASE_TABLE_SQL);

    console.log("  Creating evidence table...");
    database.exec(EVIDENCE_TABLE_SQL);

    console.log("  Creating hypotheses table...");
    database.exec(HYPOTHESIS_TABLE_SQL);

    console.log("  Creating timeline_events table...");
    database.exec(TIMELINE_EVENT_TABLE_SQL);

    console.log("  Creating audit_logs table...");
    database.exec(AUDIT_LOG_TABLE_SQL);

    // Record the migration
    recordMigration(
      MIGRATION_VERSION,
      MIGRATION_NAME,
      MIGRATION_DESCRIPTION,
      checksum,
      database,
    );
  });

  migrate();

  console.log(
    `Migration ${MIGRATION_VERSION}_${MIGRATION_NAME} applied successfully.`,
  );
}

/**
 * Rollback the initial schema migration (destructive!)
 */
export function rollbackMigration(db?: DatabaseType): void {
  const database = db ?? getDatabase();

  if (!isMigrationApplied(MIGRATION_VERSION, database)) {
    console.log(
      `Migration ${MIGRATION_VERSION}_${MIGRATION_NAME} not applied, nothing to rollback.`,
    );
    return;
  }

  console.log(
    `Rolling back migration ${MIGRATION_VERSION}_${MIGRATION_NAME}...`,
  );

  const rollback = database.transaction(() => {
    // Drop tables in reverse dependency order
    database.exec("DROP TABLE IF EXISTS audit_logs");
    database.exec("DROP TABLE IF EXISTS timeline_events");
    database.exec("DROP TABLE IF EXISTS hypotheses");
    database.exec("DROP TABLE IF EXISTS evidence");
    database.exec("DROP TABLE IF EXISTS cases");
    database.exec("DROP TABLE IF EXISTS users");
    database.exec("DROP TABLE IF EXISTS organizations");

    // Remove migration record
    database
      .prepare("DELETE FROM _migrations WHERE version = ?")
      .run(MIGRATION_VERSION);
  });

  rollback();

  console.log(
    `Migration ${MIGRATION_VERSION}_${MIGRATION_NAME} rolled back successfully.`,
  );
}

/**
 * Get all applied migrations
 */
export function getAppliedMigrations(db?: DatabaseType): Array<{
  version: string;
  name: string;
  description: string | null;
  appliedAt: string;
  checksum: string | null;
}> {
  const database = db ?? getDatabase();

  // Check if _migrations table exists
  const tableExists = database
    .prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name='_migrations'",
    )
    .get();

  if (!tableExists) {
    return [];
  }

  const rows = database
    .prepare("SELECT * FROM _migrations ORDER BY applied_at ASC")
    .all() as Array<{
    version: string;
    name: string;
    description: string | null;
    applied_at: string;
    checksum: string | null;
  }>;

  return rows.map((row) => ({
    version: row.version,
    name: row.name,
    description: row.description,
    appliedAt: row.applied_at,
    checksum: row.checksum,
  }));
}

/**
 * Validate database schema integrity
 */
export function validateSchema(db?: DatabaseType): {
  valid: boolean;
  errors: string[];
} {
  const database = db ?? getDatabase();
  const errors: string[] = [];

  const expectedTables = [
    "organizations",
    "users",
    "cases",
    "evidence",
    "hypotheses",
    "timeline_events",
    "audit_logs",
    "_migrations",
  ];

  for (const tableName of expectedTables) {
    const tableExists = database
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name=?")
      .get(tableName);

    if (!tableExists) {
      errors.push(`Missing table: ${tableName}`);
    }
  }

  // Verify foreign keys are enabled
  const fkEnabled = database.pragma("foreign_keys", { simple: true });
  if (fkEnabled !== 1) {
    errors.push("Foreign keys are not enabled");
  }

  // Verify WAL mode
  const journalMode = database.pragma("journal_mode", { simple: true });
  if (journalMode !== "wal") {
    errors.push(`Journal mode is ${journalMode}, expected 'wal'`);
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

// Export for direct execution
export default {
  version: MIGRATION_VERSION,
  name: MIGRATION_NAME,
  description: MIGRATION_DESCRIPTION,
  run: runMigration,
  rollback: rollbackMigration,
  isApplied: isMigrationApplied,
};
