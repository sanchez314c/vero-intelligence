import { z } from "zod";
import { resolve } from "node:path";

/**
 * Database Configuration Schema
 * Settings for SQLite, graph storage, search indices, and caching
 */
export const databaseConfigSchema = z.object({
  /** SQLite database file path */
  DATABASE_PATH: z
    .string()
    .min(1)
    .default("./data/aletheia.db")
    .transform((path) => resolve(process.cwd(), path)),

  /** Graph database storage directory */
  GRAPH_PATH: z
    .string()
    .min(1)
    .default("./data/graph")
    .transform((path) => resolve(process.cwd(), path)),

  /** Full-text search index directory */
  SEARCH_INDEX_PATH: z
    .string()
    .min(1)
    .default("./data/search")
    .transform((path) => resolve(process.cwd(), path)),

  /** Application cache directory */
  CACHE_PATH: z
    .string()
    .min(1)
    .default("./data/cache")
    .transform((path) => resolve(process.cwd(), path)),

  /** Maximum number of items in memory cache */
  CACHE_MAX_SIZE: z
    .string()
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().min(100).max(1000000))
    .default("10000"),

  /** Cache time-to-live in milliseconds */
  CACHE_TTL_MS: z
    .string()
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().min(1000))
    .default("3600000"), // 1 hour

  /** Database connection pool size */
  DB_POOL_SIZE: z
    .string()
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().min(1).max(100))
    .default("10"),

  /** Enable database query logging */
  DB_LOGGING: z
    .string()
    .transform((val) => val === "true" || val === "1")
    .default("false"),

  /** SQLite busy timeout in milliseconds */
  DB_BUSY_TIMEOUT: z
    .string()
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().min(100))
    .default("5000"),

  /** Enable SQLite WAL mode for better concurrency */
  DB_WAL_MODE: z
    .string()
    .transform((val) => val !== "false" && val !== "0")
    .default("true"),
});

export type DatabaseConfig = z.infer<typeof databaseConfigSchema>;

/**
 * Parse and validate database configuration from environment
 */
export function loadDatabaseConfig(
  env: NodeJS.ProcessEnv = process.env,
): DatabaseConfig {
  const result = databaseConfigSchema.safeParse({
    DATABASE_PATH: env["DATABASE_PATH"],
    GRAPH_PATH: env["GRAPH_PATH"],
    SEARCH_INDEX_PATH: env["SEARCH_INDEX_PATH"],
    CACHE_PATH: env["CACHE_PATH"],
    CACHE_MAX_SIZE: env["CACHE_MAX_SIZE"],
    CACHE_TTL_MS: env["CACHE_TTL_MS"],
    DB_POOL_SIZE: env["DB_POOL_SIZE"],
    DB_LOGGING: env["DB_LOGGING"],
    DB_BUSY_TIMEOUT: env["DB_BUSY_TIMEOUT"],
    DB_WAL_MODE: env["DB_WAL_MODE"],
  });

  if (!result.success) {
    const errors = result.error.format();
    throw new Error(
      `Invalid database configuration:\n${JSON.stringify(errors, null, 2)}`,
    );
  }

  return result.data;
}

/** Get all data directory paths for initialization */
export function getDataDirectories(config: DatabaseConfig): string[] {
  return [
    config.DATABASE_PATH.replace(/\/[^/]+$/, ""), // Parent dir of DB file
    config.GRAPH_PATH,
    config.SEARCH_INDEX_PATH,
    config.CACHE_PATH,
  ];
}
