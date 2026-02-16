import { config as loadDotenv } from "dotenv";
import { existsSync } from "node:fs";
import { resolve, dirname } from "node:path";

import { loadAppConfig, type AppConfig, getAppHelpers } from "./app.config.js";
import {
  loadDatabaseConfig,
  type DatabaseConfig,
  getDataDirectories,
} from "./database.config.js";
import { loadAuthConfig, type AuthConfig } from "./auth.config.js";
import { loadAIConfig, type AIConfig } from "./ai.config.js";
import {
  loadStorageConfig,
  type StorageConfig,
  getStorageDirectories,
  formatSize,
} from "./storage.config.js";

/**
 * Combined configuration from all modules
 */
export interface Config {
  app: AppConfig;
  database: DatabaseConfig;
  auth: AuthConfig;
  ai: AIConfig;
  storage: StorageConfig;
}

/**
 * Environment validation result
 */
export interface ValidationResult {
  success: boolean;
  config?: Config;
  errors: string[];
  warnings: string[];
}

/**
 * Find and load .env file from current or parent directories
 */
function findAndLoadEnvFile(startDir: string = process.cwd()): string | null {
  const envFiles = [
    ".env",
    ".env.local",
    ".env.development",
    ".env.production",
  ];
  let currentDir = startDir;

  // Traverse up directory tree looking for .env files
  for (let i = 0; i < 5; i++) {
    for (const envFile of envFiles) {
      const envPath = resolve(currentDir, envFile);
      if (existsSync(envPath)) {
        loadDotenv({ path: envPath });
        return envPath;
      }
    }
    const parentDir = dirname(currentDir);
    if (parentDir === currentDir) break;
    currentDir = parentDir;
  }

  // Try NODE_ENV specific file
  const nodeEnv = process.env["NODE_ENV"] ?? "development";
  const envSpecificFile = `.env.${nodeEnv}`;
  const envSpecificPath = resolve(startDir, envSpecificFile);
  if (existsSync(envSpecificPath)) {
    loadDotenv({ path: envSpecificPath });
    return envSpecificPath;
  }

  return null;
}

/**
 * Mask sensitive values for logging
 */
function maskSecret(value: string | undefined): string {
  if (!value) return "(not set)";
  if (value.length <= 8) return "****";
  return `${value.slice(0, 4)}...${value.slice(-4)}`;
}

/**
 * Log configuration summary (with secrets hidden)
 */
function logConfigSummary(config: Config): void {
  const { app, database, auth, ai, storage } = config;
  const appHelpers = getAppHelpers(app);

  console.log("\n========================================");
  console.log("  VERO CONFIGURATION LOADED");
  console.log("========================================\n");

  console.log("[Application]");
  console.log(`  Environment:     ${app.NODE_ENV}`);
  console.log(`  Name:            ${app.APP_NAME}`);
  console.log(`  Version:         ${app.APP_VERSION}`);
  console.log(`  API Port:        ${app.PORT}`);
  console.log(`  Web Port:        ${app.WEB_PORT}`);
  console.log(`  Log Level:       ${app.LOG_LEVEL}`);
  console.log(`  Debug:           ${app.DEBUG}`);

  console.log("\n[Database]");
  console.log(`  Database Path:   ${database.DATABASE_PATH}`);
  console.log(`  Graph Path:      ${database.GRAPH_PATH}`);
  console.log(`  Search Path:     ${database.SEARCH_INDEX_PATH}`);
  console.log(`  Cache Path:      ${database.CACHE_PATH}`);
  console.log(
    `  Cache Max Size:  ${database.CACHE_MAX_SIZE.toLocaleString()} items`,
  );
  console.log(`  WAL Mode:        ${database.DB_WAL_MODE}`);

  console.log("\n[Authentication]");
  console.log(`  JWT Secret:      ${maskSecret(auth.JWT_SECRET)}`);
  console.log(`  Access Expiry:   ${auth.JWT_ACCESS_EXPIRY}`);
  console.log(`  Refresh Expiry:  ${auth.JWT_REFRESH_EXPIRY}`);
  console.log(`  Salt Rounds:     ${auth.PASSWORD_SALT_ROUNDS}`);
  console.log(`  MFA Enabled:     ${auth.MFA_ENABLED}`);
  console.log(`  Secure Cookies:  ${auth.SESSION_SECURE}`);

  console.log("\n[AI Service]");
  console.log(`  API URL:         ${ai.ZAI_API_URL}`);
  console.log(`  API Key:         ${maskSecret(ai.ZAI_API_KEY)}`);
  console.log(`  Model:           ${ai.ZAI_MODEL}`);
  console.log(`  Max Tokens:      ${ai.ZAI_MAX_TOKENS.toLocaleString()}`);
  console.log(`  Temperature:     ${ai.ZAI_TEMPERATURE}`);
  console.log(`  Timeout:         ${ai.ZAI_AGENT_TIMEOUT.toLocaleString()}ms`);
  console.log(`  Streaming:       ${ai.ZAI_STREAMING_ENABLED}`);

  console.log("\n[Storage]");
  console.log(`  Storage Path:    ${storage.STORAGE_PATH}`);
  console.log(`  Max Upload:      ${formatSize(storage.MAX_UPLOAD_SIZE)}`);
  console.log(`  Max Total:       ${formatSize(storage.STORAGE_MAX_TOTAL)}`);
  console.log(`  Backend:         ${storage.STORAGE_BACKEND}`);
  console.log(`  Deduplicate:     ${storage.STORAGE_DEDUPLICATE}`);
  console.log(
    `  MIME Types:      ${storage.ALLOWED_MIME_TYPES.length} allowed`,
  );

  if (appHelpers.isDevelopment) {
    console.log("\n[Development Mode Warnings]");
    if (auth.JWT_SECRET.includes("development")) {
      console.log("  WARNING: Using development JWT secret");
    }
    if (!ai.ZAI_API_KEY) {
      console.log("  WARNING: ZAI_API_KEY not set (AI features disabled)");
    }
  }

  console.log("\n========================================\n");
}

/**
 * Validate all environment variables and load configuration
 */
export function validateEnv(
  options: {
    loadEnvFile?: boolean;
    logSummary?: boolean;
    exitOnError?: boolean;
  } = {},
): ValidationResult {
  const { loadEnvFile = true, logSummary = true, exitOnError = true } = options;

  const errors: string[] = [];
  const warnings: string[] = [];

  // Load .env file if requested
  if (loadEnvFile) {
    const envFile = findAndLoadEnvFile();
    if (envFile) {
      console.log(`Loaded environment from: ${envFile}`);
    } else {
      warnings.push("No .env file found, using environment variables only");
    }
  }

  let config: Config | undefined;

  try {
    // Load all configurations
    const app = loadAppConfig();
    const database = loadDatabaseConfig();
    const auth = loadAuthConfig();
    const ai = loadAIConfig();
    const storage = loadStorageConfig();

    config = { app, database, auth, ai, storage };

    // Additional cross-config validation
    const appHelpers = getAppHelpers(app);

    // Production-specific validations
    if (appHelpers.isProduction) {
      if (auth.JWT_SECRET.includes("development")) {
        errors.push("Production environment cannot use development JWT secret");
      }
      if (!ai.ZAI_API_KEY) {
        errors.push("ZAI_API_KEY is required in production");
      }
      if (!auth.SESSION_SECURE) {
        warnings.push("SESSION_SECURE should be enabled in production");
      }
    }

    // Warning for development-only settings
    if (app.DEBUG && appHelpers.isProduction) {
      warnings.push("DEBUG mode should be disabled in production");
    }

    // Log warnings
    if (warnings.length > 0 && logSummary) {
      console.log("\nConfiguration Warnings:");
      warnings.forEach((w) => console.log(`  - ${w}`));
    }

    // If there are errors, fail
    if (errors.length > 0) {
      console.error("\nConfiguration Errors:");
      errors.forEach((e) => console.error(`  - ${e}`));

      if (exitOnError) {
        process.exit(1);
      }

      return { success: false, errors, warnings };
    }

    // Log summary if requested
    if (logSummary) {
      logConfigSummary(config);
    }

    return { success: true, config, errors: [], warnings };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    errors.push(message);

    console.error("\nConfiguration Error:");
    console.error(message);

    if (exitOnError) {
      process.exit(1);
    }

    return { success: false, errors, warnings };
  }
}

/**
 * Load configuration without exiting on error
 */
export function loadConfig(): Config {
  const result = validateEnv({ exitOnError: false, logSummary: false });

  if (!result.success || !result.config) {
    throw new Error(
      `Configuration validation failed:\n${result.errors.join("\n")}`,
    );
  }

  return result.config;
}

/**
 * Get all directories that need to be created for the application
 */
export function getAllDataDirectories(config: Config): string[] {
  const dirs = new Set<string>();

  getDataDirectories(config.database).forEach((d) => dirs.add(d));
  getStorageDirectories(config.storage).forEach((d) => dirs.add(d));

  return Array.from(dirs);
}

export { findAndLoadEnvFile, maskSecret, logConfigSummary };
