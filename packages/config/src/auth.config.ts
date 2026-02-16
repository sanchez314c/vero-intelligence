import { z } from "zod";

/**
 * Duration string parser for JWT expiry times
 * Supports: 15m, 1h, 7d, 30d, etc.
 */
const durationRegex = /^(\d+)(s|m|h|d|w)$/;

function parseDuration(value: string): number {
  const match = value.match(durationRegex);
  if (!match) {
    throw new Error(
      `Invalid duration format: ${value}. Use format like 15m, 1h, 7d`,
    );
  }

  const amount = parseInt(match[1] as string, 10);
  const unit = match[2] as string;

  const multipliers: Record<string, number> = {
    s: 1000, // seconds
    m: 60 * 1000, // minutes
    h: 60 * 60 * 1000, // hours
    d: 24 * 60 * 60 * 1000, // days
    w: 7 * 24 * 60 * 60 * 1000, // weeks
  };

  return amount * (multipliers[unit] ?? 1000);
}

/**
 * Authentication Configuration Schema
 * JWT, password hashing, and MFA settings
 */
export const authConfigSchema = z.object({
  /** JWT signing secret - REQUIRED, minimum 32 characters for security */
  JWT_SECRET: z
    .string()
    .min(32, "JWT_SECRET must be at least 32 characters for adequate security"),

  /** Access token expiry duration (e.g., 15m, 1h) */
  JWT_ACCESS_EXPIRY: z
    .string()
    .regex(durationRegex, "Invalid duration format. Use 15m, 1h, 7d, etc.")
    .default("15m"),

  /** Refresh token expiry duration (e.g., 7d, 30d) */
  JWT_REFRESH_EXPIRY: z
    .string()
    .regex(durationRegex, "Invalid duration format. Use 15m, 1h, 7d, etc.")
    .default("7d"),

  /** JWT issuer claim */
  JWT_ISSUER: z.string().min(1).default("aletheia"),

  /** JWT audience claim */
  JWT_AUDIENCE: z.string().min(1).default("aletheia-client"),

  /** Bcrypt salt rounds for password hashing */
  PASSWORD_SALT_ROUNDS: z
    .string()
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().min(10).max(16))
    .default("12"),

  /** Minimum password length requirement */
  PASSWORD_MIN_LENGTH: z
    .string()
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().min(8).max(128))
    .default("12"),

  /** Enable multi-factor authentication */
  MFA_ENABLED: z
    .string()
    .transform((val) => val === "true" || val === "1")
    .default("false"),

  /** MFA TOTP secret length */
  MFA_SECRET_LENGTH: z
    .string()
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().min(16).max(64))
    .default("32"),

  /** Session cookie name */
  SESSION_COOKIE_NAME: z.string().min(1).default("aletheia_session"),

  /** Enable secure cookies (HTTPS only) */
  SESSION_SECURE: z
    .string()
    .transform((val) => val === "true" || val === "1")
    .default("false"),

  /** Maximum failed login attempts before lockout */
  MAX_LOGIN_ATTEMPTS: z
    .string()
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().min(3).max(20))
    .default("5"),

  /** Account lockout duration in minutes */
  LOCKOUT_DURATION_MINUTES: z
    .string()
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().min(1).max(1440))
    .default("15"),
});

export type AuthConfig = z.infer<typeof authConfigSchema>;

/**
 * Parse and validate auth configuration from environment
 */
export function loadAuthConfig(
  env: NodeJS.ProcessEnv = process.env,
): AuthConfig {
  // In development/test, allow a fallback JWT_SECRET
  const nodeEnv = env["NODE_ENV"] ?? "development";
  const jwtSecret =
    env["JWT_SECRET"] ??
    (nodeEnv !== "production"
      ? "development-secret-key-minimum-32-chars!"
      : undefined);

  const result = authConfigSchema.safeParse({
    JWT_SECRET: jwtSecret,
    JWT_ACCESS_EXPIRY: env["JWT_ACCESS_EXPIRY"],
    JWT_REFRESH_EXPIRY: env["JWT_REFRESH_EXPIRY"],
    JWT_ISSUER: env["JWT_ISSUER"],
    JWT_AUDIENCE: env["JWT_AUDIENCE"],
    PASSWORD_SALT_ROUNDS: env["PASSWORD_SALT_ROUNDS"],
    PASSWORD_MIN_LENGTH: env["PASSWORD_MIN_LENGTH"],
    MFA_ENABLED: env["MFA_ENABLED"],
    MFA_SECRET_LENGTH: env["MFA_SECRET_LENGTH"],
    SESSION_COOKIE_NAME: env["SESSION_COOKIE_NAME"],
    SESSION_SECURE: env["SESSION_SECURE"],
    MAX_LOGIN_ATTEMPTS: env["MAX_LOGIN_ATTEMPTS"],
    LOCKOUT_DURATION_MINUTES: env["LOCKOUT_DURATION_MINUTES"],
  });

  if (!result.success) {
    const errors = result.error.format();
    throw new Error(
      `Invalid auth configuration:\n${JSON.stringify(errors, null, 2)}`,
    );
  }

  return result.data;
}

/** Get computed auth properties */
export function getAuthHelpers(config: AuthConfig) {
  return {
    accessExpiryMs: parseDuration(config.JWT_ACCESS_EXPIRY),
    refreshExpiryMs: parseDuration(config.JWT_REFRESH_EXPIRY),
    lockoutDurationMs: config.LOCKOUT_DURATION_MINUTES * 60 * 1000,
  };
}

export { parseDuration };
