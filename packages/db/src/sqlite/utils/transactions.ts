/**
 * Transaction Utilities
 *
 * Provides transaction wrappers for safe database operations
 * with automatic rollback on errors.
 */

import type { Database as DatabaseType } from "better-sqlite3";
import { getDatabase } from "../connection.js";

export type TransactionMode = "deferred" | "immediate" | "exclusive";

export interface TransactionOptions {
  mode?: TransactionMode;
  timeout?: number;
}

/**
 * Execute a function within a transaction
 * Automatically commits on success, rolls back on error
 */
export function withTransaction<T>(
  fn: (db: DatabaseType) => T,
  options: TransactionOptions = {},
): T {
  const db = getDatabase();
  const mode = options.mode ?? "immediate";

  const transaction = db.transaction((callback: (db: DatabaseType) => T) => {
    return callback(db);
  });

  // Set transaction mode via pragma for better-sqlite3
  if (mode === "exclusive") {
    db.pragma("locking_mode = EXCLUSIVE");
  }

  try {
    return transaction.immediate(fn);
  } finally {
    if (mode === "exclusive") {
      db.pragma("locking_mode = NORMAL");
    }
  }
}

/**
 * Execute multiple operations in a transaction
 * Returns array of results from each operation
 */
export function withBatchTransaction<T>(
  operations: Array<(db: DatabaseType) => T>,
  options: TransactionOptions = {},
): T[] {
  return withTransaction((db) => {
    return operations.map((op) => op(db));
  }, options);
}

/**
 * Execute an async-safe transaction (for when callbacks involve I/O)
 * Note: better-sqlite3 is synchronous, but this wraps for consistency
 */
export async function withAsyncTransaction<T>(
  fn: (db: DatabaseType) => Promise<T>,
  options: TransactionOptions = {},
): Promise<T> {
  const db = getDatabase();
  const mode = options.mode ?? "immediate";

  if (mode === "exclusive") {
    db.pragma("locking_mode = EXCLUSIVE");
  }

  db.exec("BEGIN IMMEDIATE");

  try {
    const result = await fn(db);
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  } finally {
    if (mode === "exclusive") {
      db.pragma("locking_mode = NORMAL");
    }
  }
}

/**
 * Create a savepoint within a transaction
 */
export function withSavepoint<T>(name: string, fn: (db: DatabaseType) => T): T {
  const db = getDatabase();
  const safeName = name.replace(/[^a-zA-Z0-9_]/g, "_");

  db.exec(`SAVEPOINT ${safeName}`);

  try {
    const result = fn(db);
    db.exec(`RELEASE SAVEPOINT ${safeName}`);
    return result;
  } catch (error) {
    db.exec(`ROLLBACK TO SAVEPOINT ${safeName}`);
    throw error;
  }
}

/**
 * Execute a function with retry on SQLITE_BUSY
 */
export function withRetry<T>(
  fn: () => T,
  options: { maxRetries?: number; delay?: number } = {},
): T {
  const maxRetries = options.maxRetries ?? 3;
  const delay = options.delay ?? 100;

  let lastError: Error | undefined;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return fn();
    } catch (error) {
      if (error instanceof Error && error.message.includes("SQLITE_BUSY")) {
        lastError = error;
        // Synchronous sleep using better-sqlite3's busy_timeout doesn't apply here
        // so we use a busy-wait (not ideal, but works for sync code)
        const start = Date.now();
        while (Date.now() - start < delay * (attempt + 1)) {
          // Busy wait
        }
        continue;
      }
      throw error;
    }
  }

  throw lastError ?? new Error("Transaction failed after maximum retries");
}

/**
 * Create a deferred transaction for read operations
 */
export function withReadTransaction<T>(fn: (db: DatabaseType) => T): T {
  const db = getDatabase();
  const transaction = db.transaction((callback: (db: DatabaseType) => T) => {
    return callback(db);
  });
  return transaction.deferred(fn);
}

/**
 * Check if currently inside a transaction
 */
export function isInTransaction(): boolean {
  const db = getDatabase();
  const result = db.pragma("in_transaction", { simple: true });
  return result === 1;
}
