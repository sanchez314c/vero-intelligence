/**
 * SQLite Database Connection
 *
 * Initializes better-sqlite3 connection with performance pragmas
 * and WAL mode for improved concurrency.
 */

import Database, { Database as DatabaseType } from "better-sqlite3";
import { z } from "zod";

const DatabaseConfigSchema = z.object({
  databasePath: z.string().min(1),
  verbose: z.boolean().optional().default(false),
  readonly: z.boolean().optional().default(false),
  fileMustExist: z.boolean().optional().default(false),
  timeout: z.number().positive().optional().default(5000),
});

export type DatabaseConfig = z.infer<typeof DatabaseConfigSchema>;

let dbInstance: DatabaseType | null = null;

const DEFAULT_PRAGMAS = [
  "PRAGMA journal_mode = WAL",
  "PRAGMA synchronous = NORMAL",
  "PRAGMA cache_size = -64000", // 64MB cache
  "PRAGMA temp_store = MEMORY",
  "PRAGMA mmap_size = 268435456", // 256MB memory-mapped I/O
  "PRAGMA foreign_keys = ON",
  "PRAGMA busy_timeout = 5000",
  "PRAGMA wal_autocheckpoint = 1000",
] as const;

/**
 * Initialize the SQLite database connection
 */
export function initializeDatabase(
  config?: Partial<DatabaseConfig>,
): DatabaseType {
  if (dbInstance) {
    return dbInstance;
  }

  const databasePath =
    config?.databasePath ??
    process.env["DATABASE_PATH"] ??
    "./data/aletheia.db";

  const validatedConfig = DatabaseConfigSchema.parse({
    databasePath,
    verbose: config?.verbose ?? process.env["DATABASE_VERBOSE"] === "true",
    readonly: config?.readonly ?? false,
    fileMustExist: config?.fileMustExist ?? false,
    timeout: config?.timeout ?? 5000,
  });

  const db = new Database(validatedConfig.databasePath, {
    verbose: validatedConfig.verbose ? console.log : undefined,
    readonly: validatedConfig.readonly,
    fileMustExist: validatedConfig.fileMustExist,
    timeout: validatedConfig.timeout,
  });

  // Apply performance pragmas
  for (const pragma of DEFAULT_PRAGMAS) {
    db.pragma(pragma.replace("PRAGMA ", ""));
  }

  // Set up graceful shutdown — use once() to avoid duplicate listeners on re-init
  process.once("exit", () => {
    try {
      db.close();
    } catch {
      /* already closed */
    }
  });
  process.once("SIGHUP", () => {
    try {
      db.close();
    } catch {
      /* already closed */
    }
    process.exit(128 + 1);
  });
  process.once("SIGINT", () => {
    try {
      db.close();
    } catch {
      /* already closed */
    }
    process.exit(128 + 2);
  });
  process.once("SIGTERM", () => {
    try {
      db.close();
    } catch {
      /* already closed */
    }
    process.exit(128 + 15);
  });

  dbInstance = db;
  return db;
}

/**
 * Get the current database instance
 * Throws if database has not been initialized
 */
export function getDatabase(): DatabaseType {
  if (!dbInstance) {
    throw new Error(
      "Database not initialized. Call initializeDatabase() first.",
    );
  }
  return dbInstance;
}

/**
 * Close the database connection
 */
export function closeDatabase(): void {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

/**
 * Check if database is initialized and accessible
 */
export function isDatabaseReady(): boolean {
  if (!dbInstance) {
    return false;
  }
  try {
    dbInstance.exec("SELECT 1");
    return true;
  } catch {
    return false;
  }
}

/**
 * Execute a checkpoint to flush WAL to main database file
 */
export function checkpoint(
  mode: "PASSIVE" | "FULL" | "RESTART" | "TRUNCATE" = "PASSIVE",
): void {
  const db = getDatabase();
  db.pragma(`wal_checkpoint(${mode})`);
}

/**
 * Get database statistics
 */
export function getDatabaseStats(): Record<string, unknown> {
  const db = getDatabase();
  return {
    pageSize: db.pragma("page_size", { simple: true }),
    pageCount: db.pragma("page_count", { simple: true }),
    freelistCount: db.pragma("freelist_count", { simple: true }),
    journalMode: db.pragma("journal_mode", { simple: true }),
    walCheckpoint: db.pragma("wal_checkpoint", { simple: true }),
    cacheSize: db.pragma("cache_size", { simple: true }),
  };
}

export { dbInstance as db };
export type { DatabaseType };
