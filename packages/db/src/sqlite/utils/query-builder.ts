/**
 * Query Builder Utilities
 *
 * Type-safe query helpers for common database operations
 * with support for pagination and ordering.
 */

import { getDatabase } from "../connection.js";
import { randomUUID } from "crypto";

export interface PaginationOptions {
  limit?: number;
  offset?: number;
}

export interface OrderOptions {
  orderBy?: string;
  orderDirection?: "ASC" | "DESC";
}

export interface FindOptions extends PaginationOptions, OrderOptions {
  includeDeleted?: boolean;
}

export interface WhereClause {
  column: string;
  operator:
    | "="
    | "!="
    | ">"
    | "<"
    | ">="
    | "<="
    | "LIKE"
    | "IN"
    | "IS NULL"
    | "IS NOT NULL";
  value?: unknown;
}

/**
 * Build WHERE clause from conditions
 */
function buildWhereClause(
  conditions: WhereClause[],
  includeDeleted: boolean,
): { sql: string; params: unknown[] } {
  const clauses: string[] = [];
  const params: unknown[] = [];

  for (const condition of conditions) {
    const safeColumn = condition.column.replace(/[^a-zA-Z0-9_]/g, "");

    if (
      condition.operator === "IS NULL" ||
      condition.operator === "IS NOT NULL"
    ) {
      clauses.push(`${safeColumn} ${condition.operator}`);
    } else if (condition.operator === "IN") {
      const values = condition.value as unknown[];
      const placeholders = values.map(() => "?").join(", ");
      clauses.push(`${safeColumn} IN (${placeholders})`);
      params.push(...values);
    } else {
      clauses.push(`${safeColumn} ${condition.operator} ?`);
      params.push(condition.value);
    }
  }

  if (!includeDeleted) {
    clauses.push("deleted_at IS NULL");
  }

  const sql = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
  return { sql, params };
}

/**
 * Build ORDER BY clause
 */
function buildOrderClause(options: OrderOptions): string {
  if (!options.orderBy) {
    return "ORDER BY created_at DESC";
  }
  const safeColumn = options.orderBy.replace(/[^a-zA-Z0-9_]/g, "");
  const direction = options.orderDirection === "ASC" ? "ASC" : "DESC";
  return `ORDER BY ${safeColumn} ${direction}`;
}

/**
 * Build LIMIT/OFFSET clause
 */
function buildPaginationClause(options: PaginationOptions): {
  sql: string;
  params: number[];
} {
  const params: number[] = [];
  let sql = "";

  if (options.limit !== undefined && options.limit > 0) {
    sql += " LIMIT ?";
    params.push(options.limit);

    if (options.offset !== undefined && options.offset > 0) {
      sql += " OFFSET ?";
      params.push(options.offset);
    }
  }

  return { sql, params };
}

/**
 * Find a single record by ID
 */
export function findById<T>(
  table: string,
  id: string,
  mapRow: (row: Record<string, unknown>) => T,
  options: { includeDeleted?: boolean } = {},
): T | null {
  const db = getDatabase();
  const safeTable = table.replace(/[^a-zA-Z0-9_]/g, "");
  const includeDeleted = options.includeDeleted ?? false;

  let sql = `SELECT * FROM ${safeTable} WHERE id = ?`;
  if (!includeDeleted) {
    sql += " AND deleted_at IS NULL";
  }

  const row = db.prepare(sql).get(id) as Record<string, unknown> | undefined;
  return row ? mapRow(row) : null;
}

/**
 * Find a single record by field
 */
export function findOneBy<T>(
  table: string,
  field: string,
  value: unknown,
  mapRow: (row: Record<string, unknown>) => T,
  options: { includeDeleted?: boolean } = {},
): T | null {
  const db = getDatabase();
  const safeTable = table.replace(/[^a-zA-Z0-9_]/g, "");
  const safeField = field.replace(/[^a-zA-Z0-9_]/g, "");
  const includeDeleted = options.includeDeleted ?? false;

  let sql = `SELECT * FROM ${safeTable} WHERE ${safeField} = ?`;
  if (!includeDeleted) {
    sql += " AND deleted_at IS NULL";
  }

  const row = db.prepare(sql).get(value) as Record<string, unknown> | undefined;
  return row ? mapRow(row) : null;
}

/**
 * Find all records matching conditions
 */
export function findAll<T>(
  table: string,
  mapRow: (row: Record<string, unknown>) => T,
  options: FindOptions = {},
  conditions: WhereClause[] = [],
): T[] {
  const db = getDatabase();
  const safeTable = table.replace(/[^a-zA-Z0-9_]/g, "");
  const includeDeleted = options.includeDeleted ?? false;

  const whereResult = buildWhereClause(conditions, includeDeleted);
  const orderClause = buildOrderClause(options);
  const paginationResult = buildPaginationClause(options);

  const sql = `SELECT * FROM ${safeTable} ${whereResult.sql} ${orderClause}${paginationResult.sql}`;
  const params = [...whereResult.params, ...paginationResult.params];

  const rows = db.prepare(sql).all(...params) as Record<string, unknown>[];
  return rows.map(mapRow);
}

/**
 * Count records matching conditions
 */
export function count(
  table: string,
  options: { includeDeleted?: boolean } = {},
  conditions: WhereClause[] = [],
): number {
  const db = getDatabase();
  const safeTable = table.replace(/[^a-zA-Z0-9_]/g, "");
  const includeDeleted = options.includeDeleted ?? false;

  const whereResult = buildWhereClause(conditions, includeDeleted);

  const sql = `SELECT COUNT(*) as count FROM ${safeTable} ${whereResult.sql}`;
  const result = db.prepare(sql).get(...whereResult.params) as {
    count: number;
  };
  return result.count;
}

/**
 * Insert a new record
 */
export function insert<T>(
  table: string,
  data: Record<string, unknown>,
  mapRow: (row: Record<string, unknown>) => T,
): T {
  const db = getDatabase();
  const safeTable = table.replace(/[^a-zA-Z0-9_]/g, "");

  // Generate ID if not provided
  if (!data["id"]) {
    data["id"] = randomUUID();
  }

  // Set timestamps
  const now = new Date().toISOString();
  if (!data["created_at"]) {
    data["created_at"] = now;
  }
  if (!data["updated_at"]) {
    data["updated_at"] = now;
  }

  const columns = Object.keys(data);
  const safeColumns = columns.map((c) => c.replace(/[^a-zA-Z0-9_]/g, ""));
  const placeholders = columns.map(() => "?").join(", ");
  const values = Object.values(data);

  const sql = `INSERT INTO ${safeTable} (${safeColumns.join(", ")}) VALUES (${placeholders})`;
  db.prepare(sql).run(...values);

  // Fetch the inserted record
  const inserted = db
    .prepare(`SELECT * FROM ${safeTable} WHERE id = ?`)
    .get(data["id"]) as Record<string, unknown>;
  return mapRow(inserted);
}

/**
 * Update a record by ID
 */
export function update<T>(
  table: string,
  id: string,
  data: Record<string, unknown>,
  mapRow: (row: Record<string, unknown>) => T,
): T | null {
  const db = getDatabase();
  const safeTable = table.replace(/[^a-zA-Z0-9_]/g, "");

  // Remove id from update data if present
  const updateData = { ...data };
  delete updateData["id"];
  delete updateData["created_at"];

  // Set updated_at
  updateData["updated_at"] = new Date().toISOString();

  const columns = Object.keys(updateData);
  const setClause = columns
    .map((c) => `${c.replace(/[^a-zA-Z0-9_]/g, "")} = ?`)
    .join(", ");
  const values = [...Object.values(updateData), id];

  const sql = `UPDATE ${safeTable} SET ${setClause} WHERE id = ? AND deleted_at IS NULL`;
  const result = db.prepare(sql).run(...values);

  if (result.changes === 0) {
    return null;
  }

  // Fetch the updated record
  const updated = db
    .prepare(`SELECT * FROM ${safeTable} WHERE id = ?`)
    .get(id) as Record<string, unknown>;
  return mapRow(updated);
}

/**
 * Soft delete a record by ID
 */
export function softDelete(table: string, id: string): boolean {
  const db = getDatabase();
  const safeTable = table.replace(/[^a-zA-Z0-9_]/g, "");
  const now = new Date().toISOString();

  const sql = `UPDATE ${safeTable} SET deleted_at = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL`;
  const result = db.prepare(sql).run(now, now, id);

  return result.changes > 0;
}

/**
 * Hard delete a record by ID
 */
export function hardDelete(table: string, id: string): boolean {
  const db = getDatabase();
  const safeTable = table.replace(/[^a-zA-Z0-9_]/g, "");

  const sql = `DELETE FROM ${safeTable} WHERE id = ?`;
  const result = db.prepare(sql).run(id);

  return result.changes > 0;
}

/**
 * Restore a soft-deleted record
 */
export function restore<T>(
  table: string,
  id: string,
  mapRow: (row: Record<string, unknown>) => T,
): T | null {
  const db = getDatabase();
  const safeTable = table.replace(/[^a-zA-Z0-9_]/g, "");
  const now = new Date().toISOString();

  const sql = `UPDATE ${safeTable} SET deleted_at = NULL, updated_at = ? WHERE id = ? AND deleted_at IS NOT NULL`;
  const result = db.prepare(sql).run(now, id);

  if (result.changes === 0) {
    return null;
  }

  const restored = db
    .prepare(`SELECT * FROM ${safeTable} WHERE id = ?`)
    .get(id) as Record<string, unknown>;
  return mapRow(restored);
}

/**
 * Batch insert multiple records
 */
export function batchInsert<T>(
  table: string,
  records: Record<string, unknown>[],
  mapRow: (row: Record<string, unknown>) => T,
): T[] {
  const db = getDatabase();
  const safeTable = table.replace(/[^a-zA-Z0-9_]/g, "");

  if (records.length === 0) {
    return [];
  }

  const now = new Date().toISOString();
  const insertedIds: string[] = [];

  const insertStmt = db.transaction((items: Record<string, unknown>[]) => {
    for (const item of items) {
      // Generate ID if not provided
      if (!item["id"]) {
        item["id"] = randomUUID();
      }

      // Set timestamps
      if (!item["created_at"]) {
        item["created_at"] = now;
      }
      if (!item["updated_at"]) {
        item["updated_at"] = now;
      }

      const columns = Object.keys(item);
      const safeColumns = columns.map((c) => c.replace(/[^a-zA-Z0-9_]/g, ""));
      const placeholders = columns.map(() => "?").join(", ");
      const values = Object.values(item);

      const sql = `INSERT INTO ${safeTable} (${safeColumns.join(", ")}) VALUES (${placeholders})`;
      db.prepare(sql).run(...values);
      insertedIds.push(item["id"] as string);
    }
  });

  insertStmt(records);

  // Fetch all inserted records
  const placeholders = insertedIds.map(() => "?").join(", ");
  const fetchSql = `SELECT * FROM ${safeTable} WHERE id IN (${placeholders})`;
  const rows = db.prepare(fetchSql).all(...insertedIds) as Record<
    string,
    unknown
  >[];

  return rows.map(mapRow);
}

/**
 * Execute raw SQL query (use with caution)
 */
export function rawQuery<T>(
  sql: string,
  params: unknown[] = [],
  mapRow?: (row: Record<string, unknown>) => T,
): T[] {
  const db = getDatabase();
  const rows = db.prepare(sql).all(...params) as Record<string, unknown>[];

  if (mapRow) {
    return rows.map(mapRow);
  }

  return rows as unknown as T[];
}

/**
 * Execute raw SQL statement (for INSERT/UPDATE/DELETE)
 */
export function rawExecute(
  sql: string,
  params: unknown[] = [],
): { changes: number; lastInsertRowid: number | bigint } {
  const db = getDatabase();
  const result = db.prepare(sql).run(...params);
  return {
    changes: result.changes,
    lastInsertRowid: result.lastInsertRowid,
  };
}

/**
 * Check if a record exists
 */
export function exists(
  table: string,
  conditions: WhereClause[],
  options: { includeDeleted?: boolean } = {},
): boolean {
  const db = getDatabase();
  const safeTable = table.replace(/[^a-zA-Z0-9_]/g, "");
  const includeDeleted = options.includeDeleted ?? false;

  const whereResult = buildWhereClause(conditions, includeDeleted);

  const sql = `SELECT 1 FROM ${safeTable} ${whereResult.sql} LIMIT 1`;
  const result = db.prepare(sql).get(...whereResult.params);

  return result !== undefined;
}
