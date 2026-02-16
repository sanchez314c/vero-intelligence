/**
 * SQLite Database Module
 *
 * Main entry point for the SQLite database layer.
 * Exports connection management, entities, utilities, and migrations.
 */

// Connection management
export {
  initializeDatabase,
  getDatabase,
  closeDatabase,
  isDatabaseReady,
  checkpoint,
  getDatabaseStats,
  db,
} from "./connection.js";
export type { DatabaseConfig, DatabaseType } from "./connection.js";

// All entities
export * from "./entities/index.js";

// Query utilities
export {
  findById,
  findOneBy,
  findAll,
  count,
  insert,
  update,
  softDelete,
  hardDelete,
  restore,
  batchInsert,
  rawQuery,
  rawExecute,
  exists,
} from "./utils/query-builder.js";
export type {
  PaginationOptions,
  OrderOptions,
  FindOptions,
  WhereClause,
} from "./utils/query-builder.js";

// Transaction utilities
export {
  withTransaction,
  withBatchTransaction,
  withAsyncTransaction,
  withSavepoint,
  withRetry,
  withReadTransaction,
  isInTransaction,
} from "./utils/transactions.js";
export type {
  TransactionMode,
  TransactionOptions,
} from "./utils/transactions.js";

// Migrations
export {
  runMigration,
  rollbackMigration,
  isMigrationApplied,
  getAppliedMigrations,
  validateSchema,
  MIGRATION_VERSION,
  MIGRATION_NAME,
} from "./migrations/001_initial_schema.js";

// Seeds
export {
  runSeed,
  removeSeed,
  isSeedDataPresent,
  SEED_IDS,
} from "./seeds/dev-seed.js";

/**
 * Initialize database with migrations and optional seeding
 */
export async function setupDatabase(
  options: {
    databasePath?: string;
    runMigrations?: boolean;
    runSeeds?: boolean;
    verbose?: boolean;
  } = {},
): Promise<void> {
  const {
    databasePath,
    runMigrations = true,
    runSeeds = false,
    verbose = false,
  } = options;

  // Import dynamically to avoid circular dependencies
  const { initializeDatabase } = await import("./connection.js");
  const { runMigration } = await import("./migrations/001_initial_schema.js");
  const { runSeed } = await import("./seeds/dev-seed.js");

  if (verbose) {
    console.log("Initializing database...");
  }

  initializeDatabase({ databasePath, verbose });

  if (runMigrations) {
    if (verbose) {
      console.log("Running migrations...");
    }
    runMigration();
  }

  if (runSeeds) {
    if (verbose) {
      console.log("Running seeds...");
    }
    runSeed();
  }

  if (verbose) {
    console.log("Database setup complete.");
  }
}
