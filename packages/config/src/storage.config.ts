import { z } from "zod";
import { resolve } from "node:path";

/**
 * Parse size string to bytes
 * Supports: B, KB, MB, GB suffixes
 */
function parseSize(size: string): number {
  const units: Record<string, number> = {
    B: 1,
    KB: 1024,
    MB: 1024 ** 2,
    GB: 1024 ** 3,
  };

  const match = size.toUpperCase().match(/^(\d+(?:\.\d+)?)\s*(B|KB|MB|GB)$/);
  if (!match) {
    throw new Error(
      `Invalid size format: ${size}. Use format like 100MB, 1GB, 512KB`,
    );
  }

  const value = parseFloat(match[1] as string);
  const unit = match[2] as string;

  return Math.floor(value * (units[unit] ?? 1));
}

/**
 * Format bytes to human-readable string
 */
function formatSize(bytes: number): string {
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(2)}GB`;
  if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(2)}MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(2)}KB`;
  return `${bytes}B`;
}

/** Default allowed MIME types for uploads */
const DEFAULT_MIME_TYPES = [
  // Documents
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "text/plain",
  "text/markdown",
  "text/csv",
  "application/json",
  "application/xml",
  "text/xml",
  // Images
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "image/svg+xml",
  "image/bmp",
  "image/tiff",
  // Video
  "video/mp4",
  "video/webm",
  "video/ogg",
  "video/quicktime",
  "video/x-msvideo",
  // Audio
  "audio/mpeg",
  "audio/wav",
  "audio/ogg",
  "audio/webm",
  "audio/aac",
  "audio/flac",
];

/**
 * Storage Configuration Schema
 * File upload and storage settings
 */
export const storageConfigSchema = z.object({
  /** Base path for file storage */
  STORAGE_PATH: z
    .string()
    .min(1)
    .default("./data/uploads")
    .transform((path) => resolve(process.cwd(), path)),

  /** Maximum upload file size (e.g., 100MB, 1GB) */
  MAX_UPLOAD_SIZE: z
    .string()
    .default("100MB")
    .transform((size) => parseSize(size)),

  /** Allowed MIME types (comma-separated or JSON array) */
  ALLOWED_MIME_TYPES: z
    .string()
    .default(DEFAULT_MIME_TYPES.join(","))
    .transform((val) => {
      // Try parsing as JSON array first
      try {
        const parsed = JSON.parse(val);
        if (Array.isArray(parsed)) {
          return parsed.map((t: unknown) => String(t).trim().toLowerCase());
        }
      } catch {
        // Not JSON, treat as comma-separated
      }
      return val.split(",").map((t) => t.trim().toLowerCase());
    }),

  /** Temporary upload directory */
  TEMP_UPLOAD_PATH: z
    .string()
    .min(1)
    .default("./data/uploads/.tmp")
    .transform((path) => resolve(process.cwd(), path)),

  /** Enable file deduplication by content hash */
  STORAGE_DEDUPLICATE: z
    .string()
    .transform((val) => val === "true" || val === "1")
    .default("true"),

  /** Storage cleanup interval in hours */
  STORAGE_CLEANUP_INTERVAL: z
    .string()
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().min(1).max(168))
    .default("24"),

  /** Maximum age of orphaned files in hours before cleanup */
  STORAGE_ORPHAN_MAX_AGE: z
    .string()
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().min(1).max(720))
    .default("72"),

  /** Maximum total storage size (e.g., 10GB, 100GB) */
  STORAGE_MAX_TOTAL: z
    .string()
    .default("10GB")
    .transform((size) => parseSize(size)),

  /** Enable virus scanning for uploads */
  STORAGE_VIRUS_SCAN: z
    .string()
    .transform((val) => val === "true" || val === "1")
    .default("false"),

  /** Storage backend type */
  STORAGE_BACKEND: z.enum(["local", "s3", "gcs"]).default("local"),

  /** S3-compatible bucket name (if using S3 backend) */
  S3_BUCKET: z.string().optional(),

  /** S3-compatible endpoint URL (for MinIO, etc.) */
  S3_ENDPOINT: z.string().url().optional(),

  /** S3 region */
  S3_REGION: z.string().optional().default("us-east-1"),
});

export type StorageConfig = z.infer<typeof storageConfigSchema>;

/**
 * Parse and validate storage configuration from environment
 */
export function loadStorageConfig(
  env: NodeJS.ProcessEnv = process.env,
): StorageConfig {
  const result = storageConfigSchema.safeParse({
    STORAGE_PATH: env["STORAGE_PATH"],
    MAX_UPLOAD_SIZE: env["MAX_UPLOAD_SIZE"],
    ALLOWED_MIME_TYPES: env["ALLOWED_MIME_TYPES"],
    TEMP_UPLOAD_PATH: env["TEMP_UPLOAD_PATH"],
    STORAGE_DEDUPLICATE: env["STORAGE_DEDUPLICATE"],
    STORAGE_CLEANUP_INTERVAL: env["STORAGE_CLEANUP_INTERVAL"],
    STORAGE_ORPHAN_MAX_AGE: env["STORAGE_ORPHAN_MAX_AGE"],
    STORAGE_MAX_TOTAL: env["STORAGE_MAX_TOTAL"],
    STORAGE_VIRUS_SCAN: env["STORAGE_VIRUS_SCAN"],
    STORAGE_BACKEND: env["STORAGE_BACKEND"],
    S3_BUCKET: env["S3_BUCKET"],
    S3_ENDPOINT: env["S3_ENDPOINT"],
    S3_REGION: env["S3_REGION"],
  });

  if (!result.success) {
    const errors = result.error.format();
    throw new Error(
      `Invalid storage configuration:\n${JSON.stringify(errors, null, 2)}`,
    );
  }

  // Validate S3 config if using S3 backend
  if (result.data.STORAGE_BACKEND === "s3" && !result.data.S3_BUCKET) {
    throw new Error("S3_BUCKET is required when using S3 storage backend");
  }

  return result.data;
}

/** Check if a MIME type is allowed */
export function isAllowedMimeType(
  config: StorageConfig,
  mimeType: string,
): boolean {
  return config.ALLOWED_MIME_TYPES.includes(mimeType.toLowerCase());
}

/** Get storage directories for initialization */
export function getStorageDirectories(config: StorageConfig): string[] {
  return [config.STORAGE_PATH, config.TEMP_UPLOAD_PATH];
}

export { parseSize, formatSize, DEFAULT_MIME_TYPES };
