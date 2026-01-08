/**
 * @vero/config
 *
 * Shared configuration and environment validation for the Vero platform.
 * Provides type-safe, Zod-validated configuration loading for all services.
 *
 * @example
 * ```typescript
 * import { loadConfig, validateEnv } from '@vero/config';
 *
 * // Validate and load on startup (exits on error)
 * validateEnv();
 *
 * // Or load without exiting
 * const config = loadConfig();
 * console.log(config.app.NODE_ENV);
 * ```
 */

// App configuration
export {
  appConfigSchema,
  loadAppConfig,
  getAppHelpers,
  type AppConfig,
} from "./app.config.js";

// Database configuration
export {
  databaseConfigSchema,
  loadDatabaseConfig,
  getDataDirectories,
  type DatabaseConfig,
} from "./database.config.js";

// Auth configuration
export {
  authConfigSchema,
  loadAuthConfig,
  getAuthHelpers,
  parseDuration,
  type AuthConfig,
} from "./auth.config.js";

// AI configuration
export {
  aiConfigSchema,
  loadAIConfig,
  getModelParameters,
  getRetryDelay,
  type AIConfig,
} from "./ai.config.js";

// Storage configuration
export {
  storageConfigSchema,
  loadStorageConfig,
  isAllowedMimeType,
  getStorageDirectories,
  parseSize,
  formatSize,
  DEFAULT_MIME_TYPES,
  type StorageConfig,
} from "./storage.config.js";

// Environment validation
export {
  validateEnv,
  loadConfig,
  getAllDataDirectories,
  findAndLoadEnvFile,
  maskSecret,
  logConfigSummary,
  type Config,
  type ValidationResult,
} from "./env.validation.js";

// Re-export Zod for consumers that need to extend schemas
export { z } from "zod";
