import { z } from "zod";

/**
 * Application Configuration Schema
 * Core settings for the Vero platform
 */
export const appConfigSchema = z.object({
  /** Runtime environment */
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),

  /** Application name identifier */
  APP_NAME: z.string().min(1).default("aletheia"),

  /** Application version from package.json or environment */
  APP_VERSION: z
    .string()
    .regex(/^\d+\.\d+\.\d+(-[\w.]+)?$/, "Version must be semver format")
    .default("1.0.0"),

  /** API server port */
  PORT: z
    .string()
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().min(1).max(65535))
    .default("51000"),

  /** Web frontend development server port */
  WEB_PORT: z
    .string()
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().min(1).max(65535))
    .default("53000"),

  /** API base URL for internal service communication */
  API_BASE_URL: z.string().url().optional().default("http://localhost:51000"),

  /** Log level for application logging */
  LOG_LEVEL: z
    .enum(["error", "warn", "info", "debug", "trace"])
    .default("info"),

  /** Enable verbose debug output */
  DEBUG: z
    .string()
    .transform((val) => val === "true" || val === "1")
    .default("false"),
});

export type AppConfig = z.infer<typeof appConfigSchema>;

/**
 * Parse and validate application configuration from environment
 */
export function loadAppConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const result = appConfigSchema.safeParse({
    NODE_ENV: env["NODE_ENV"],
    APP_NAME: env["APP_NAME"],
    APP_VERSION: env["APP_VERSION"],
    PORT: env["PORT"],
    WEB_PORT: env["WEB_PORT"],
    API_BASE_URL: env["API_BASE_URL"],
    LOG_LEVEL: env["LOG_LEVEL"],
    DEBUG: env["DEBUG"],
  });

  if (!result.success) {
    const errors = result.error.format();
    throw new Error(
      `Invalid application configuration:\n${JSON.stringify(errors, null, 2)}`,
    );
  }

  return result.data;
}

/** Computed properties based on app config */
export function getAppHelpers(config: AppConfig) {
  return {
    isDevelopment: config.NODE_ENV === "development",
    isProduction: config.NODE_ENV === "production",
    isTest: config.NODE_ENV === "test",
    apiUrl: config.API_BASE_URL || `http://localhost:${config.PORT}`,
  };
}
