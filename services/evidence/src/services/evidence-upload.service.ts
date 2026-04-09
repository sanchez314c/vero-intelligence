/**
 * Evidence Upload Service
 *
 * Handles file upload, storage, and metadata extraction for evidence files.
 * Stores files in local filesystem at data/evidence/[caseId]/[evidenceId]/
 */

import * as fs from "fs";
import * as path from "path";
import {
  EvidenceHashService,
  evidenceHashService,
} from "./evidence-hash.service";
import { FileMetadata } from "../entities/evidence.entity";

/**
 * Base storage directory for evidence files
 */
const DEFAULT_STORAGE_BASE = "data/evidence";

/**
 * UUID v4 pattern — used to validate path segment IDs before using them in file paths
 */
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Validate that an ID is a safe UUID before using it as a path segment.
 * Prevents path traversal attacks via crafted caseId/evidenceId values.
 */
function validatePathSegment(id: string, name: string): void {
  if (!id || !UUID_PATTERN.test(id)) {
    throw new Error(`Invalid ${name}: must be a valid UUID v4`);
  }
}

/**
 * Maximum file size (100MB)
 */
const MAX_FILE_SIZE = 100 * 1024 * 1024;

/**
 * Allowed MIME types for evidence uploads
 */
const ALLOWED_MIME_TYPES = new Set([
  // Documents
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "text/plain",
  "text/csv",
  "text/html",
  "text/xml",
  "application/json",
  "application/xml",

  // Images
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "image/tiff",
  "image/bmp",
  "image/svg+xml",

  // Audio
  "audio/mpeg",
  "audio/wav",
  "audio/ogg",
  "audio/webm",
  "audio/aac",
  "audio/flac",

  // Video
  "video/mp4",
  "video/webm",
  "video/ogg",
  "video/quicktime",
  "video/x-msvideo",

  // Archives
  "application/zip",
  "application/x-rar-compressed",
  "application/x-7z-compressed",
  "application/gzip",
  "application/x-tar",

  // Email
  "message/rfc822",
  "application/mbox",

  // Database
  "application/x-sqlite3",
  "application/octet-stream",

  // Log files
  "text/x-log",
  "application/x-log",
]);

/**
 * Upload result interface
 */
export interface UploadResult {
  success: boolean;
  fileMetadata?: FileMetadata;
  storagePath?: string;
  error?: string;
}

/**
 * File validation result
 */
export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

/**
 * Evidence Upload Service
 *
 * Manages file storage, retrieval, and metadata extraction.
 */
export class EvidenceUploadService {
  private storageBase: string;
  private hashService: EvidenceHashService;

  constructor(storageBase?: string) {
    this.storageBase =
      storageBase || path.resolve(process.cwd(), DEFAULT_STORAGE_BASE);
    this.hashService = evidenceHashService;
  }

  /**
   * Initialize storage directories
   */
  async initialize(): Promise<void> {
    if (!fs.existsSync(this.storageBase)) {
      fs.mkdirSync(this.storageBase, { recursive: true });
    }
  }

  /**
   * Get storage path for evidence.
   * Validates both IDs are UUIDs to prevent path traversal.
   */
  getStoragePath(caseId: string, evidenceId: string): string {
    validatePathSegment(caseId, "caseId");
    validatePathSegment(evidenceId, "evidenceId");
    const resolved = path.resolve(
      path.join(this.storageBase, caseId, evidenceId),
    );
    // Double-check the resolved path is still under storageBase
    if (!resolved.startsWith(path.resolve(this.storageBase))) {
      throw new Error("Path traversal attempt detected");
    }
    return resolved;
  }

  /**
   * Validate uploaded file
   */
  validateFile(
    buffer: Buffer,
    originalFilename: string,
    mimeType: string,
    allowedTypes?: Set<string>,
  ): ValidationResult {
    const errors: string[] = [];
    const typesToCheck = allowedTypes || ALLOWED_MIME_TYPES;

    // Check file size
    if (buffer.length > MAX_FILE_SIZE) {
      errors.push(
        `File size exceeds maximum allowed (${MAX_FILE_SIZE / (1024 * 1024)}MB)`,
      );
    }

    if (buffer.length === 0) {
      errors.push("File is empty");
    }

    // Check MIME type
    if (!typesToCheck.has(mimeType)) {
      errors.push(`File type '${mimeType}' is not allowed`);
    }

    // Check filename
    if (!originalFilename || originalFilename.trim() === "") {
      errors.push("Filename is required");
    }

    // Check for potentially dangerous filenames
    const dangerousPatterns = [/\.\./, /[<>:"|?*]/, /[\x00-\x1f]/];
    for (const pattern of dangerousPatterns) {
      if (pattern.test(originalFilename)) {
        errors.push("Filename contains invalid characters");
        break;
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Upload and store evidence file
   */
  async uploadFile(
    caseId: string,
    evidenceId: string,
    buffer: Buffer,
    originalFilename: string,
    mimeType: string,
    encoding?: string,
  ): Promise<UploadResult> {
    // Validate file
    const validation = this.validateFile(buffer, originalFilename, mimeType);
    if (!validation.isValid) {
      return {
        success: false,
        error: validation.errors.join("; "),
      };
    }

    try {
      // Create storage directory
      const storagePath = this.getStoragePath(caseId, evidenceId);
      if (!fs.existsSync(storagePath)) {
        fs.mkdirSync(storagePath, { recursive: true });
      }

      // Generate hash
      const hashResult = this.hashService.hashBuffer(buffer);

      // Generate storage filename
      const storageFilename = this.hashService.generateStorageFilename(
        originalFilename,
        hashResult.sha256,
      );
      const fullPath = path.join(storagePath, storageFilename);

      // Write file to disk
      fs.writeFileSync(fullPath, buffer);

      // Extract metadata
      const fileMetadata: FileMetadata = {
        originalFilename,
        mimeType,
        encoding: encoding || "binary",
        fileSize: buffer.length,
        sha256Hash: hashResult.sha256,
        md5Hash: hashResult.md5,
        storagePath: fullPath,
        processingStatus: "PENDING",
      };

      // Extract additional metadata based on file type
      const extractedMetadata = await this.extractFileMetadata(
        buffer,
        mimeType,
        originalFilename,
      );
      Object.assign(fileMetadata, extractedMetadata);

      return {
        success: true,
        fileMetadata,
        storagePath: fullPath,
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      return {
        success: false,
        error: `Failed to upload file: ${errorMessage}`,
      };
    }
  }

  /**
   * Extract metadata from file based on type
   */
  async extractFileMetadata(
    buffer: Buffer,
    mimeType: string,
    originalFilename: string,
  ): Promise<Partial<FileMetadata>> {
    const metadata: Partial<FileMetadata> = {};

    try {
      // Text-based files
      if (
        mimeType.startsWith("text/") ||
        mimeType === "application/json" ||
        mimeType === "application/xml"
      ) {
        const text = buffer.toString("utf-8");
        metadata.extractedText = text.substring(0, 100000); // Limit extracted text
        metadata.wordCount = text
          .split(/\s+/)
          .filter((word) => word.length > 0).length;
      }

      // Image files - extract basic dimensions from headers
      if (mimeType.startsWith("image/")) {
        const dimensions = this.extractImageDimensions(buffer, mimeType);
        if (dimensions) {
          metadata.dimensions = dimensions;
        }
      }

      // PDF files - basic extraction
      if (mimeType === "application/pdf") {
        const pageCount = this.extractPdfPageCount(buffer);
        if (pageCount) {
          metadata.pageCount = pageCount;
        }
      }
    } catch (error) {
      // Metadata extraction is optional, log but don't fail
      console.warn(
        `Metadata extraction warning: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }

    return metadata;
  }

  /**
   * Extract image dimensions from buffer
   */
  private extractImageDimensions(
    buffer: Buffer,
    mimeType: string,
  ): { width: number; height: number } | null {
    try {
      // PNG
      if (mimeType === "image/png" && buffer.length >= 24) {
        if (
          buffer[0] === 0x89 &&
          buffer[1] === 0x50 &&
          buffer[2] === 0x4e &&
          buffer[3] === 0x47
        ) {
          const width = buffer.readUInt32BE(16);
          const height = buffer.readUInt32BE(20);
          return { width, height };
        }
      }

      // JPEG
      if (
        (mimeType === "image/jpeg" || mimeType === "image/jpg") &&
        buffer.length >= 2
      ) {
        if (buffer[0] === 0xff && buffer[1] === 0xd8) {
          let offset = 2;
          while (offset < buffer.length) {
            if (buffer[offset] !== 0xff) break;

            const marker = buffer[offset + 1];
            if (marker === 0xc0 || marker === 0xc2) {
              const height = buffer.readUInt16BE(offset + 5);
              const width = buffer.readUInt16BE(offset + 7);
              return { width, height };
            }

            const length = buffer.readUInt16BE(offset + 2);
            offset += 2 + length;
          }
        }
      }

      // GIF
      if (mimeType === "image/gif" && buffer.length >= 10) {
        if (buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46) {
          const width = buffer.readUInt16LE(6);
          const height = buffer.readUInt16LE(8);
          return { width, height };
        }
      }
    } catch {
      return null;
    }

    return null;
  }

  /**
   * Extract PDF page count (basic extraction)
   */
  private extractPdfPageCount(buffer: Buffer): number | null {
    try {
      const content = buffer.toString("binary");
      const matches = content.match(/\/Type\s*\/Page[^s]/g);
      return matches ? matches.length : null;
    } catch {
      return null;
    }
  }

  /**
   * Read file from storage
   */
  async readFile(storagePath: string): Promise<Buffer | null> {
    try {
      if (!fs.existsSync(storagePath)) {
        return null;
      }
      return fs.readFileSync(storagePath);
    } catch {
      return null;
    }
  }

  /**
   * Delete file from storage
   */
  async deleteFile(storagePath: string): Promise<boolean> {
    try {
      if (fs.existsSync(storagePath)) {
        fs.unlinkSync(storagePath);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  /**
   * Delete all files for an evidence item
   */
  async deleteEvidenceFiles(
    caseId: string,
    evidenceId: string,
  ): Promise<boolean> {
    try {
      const storagePath = this.getStoragePath(caseId, evidenceId);
      if (fs.existsSync(storagePath)) {
        fs.rmSync(storagePath, { recursive: true, force: true });
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  /**
   * Get file statistics
   */
  getFileStats(
    storagePath: string,
  ): { size: number; modified: Date; created: Date } | null {
    try {
      if (!fs.existsSync(storagePath)) {
        return null;
      }
      const stats = fs.statSync(storagePath);
      return {
        size: stats.size,
        modified: stats.mtime,
        created: stats.birthtime,
      };
    } catch {
      return null;
    }
  }

  /**
   * Check if file exists
   */
  fileExists(storagePath: string): boolean {
    return fs.existsSync(storagePath);
  }

  /**
   * Create a readable stream for large file downloads
   */
  createReadStream(storagePath: string): fs.ReadStream | null {
    if (!fs.existsSync(storagePath)) {
      return null;
    }
    return fs.createReadStream(storagePath);
  }

  /**
   * Copy evidence file to new location (for export)
   */
  async copyFile(sourcePath: string, destPath: string): Promise<boolean> {
    try {
      const destDir = path.dirname(destPath);
      if (!fs.existsSync(destDir)) {
        fs.mkdirSync(destDir, { recursive: true });
      }
      fs.copyFileSync(sourcePath, destPath);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Get storage statistics for a case
   */
  getCaseStorageStats(caseId: string): {
    totalFiles: number;
    totalSize: number;
  } {
    const casePath = path.join(this.storageBase, caseId);

    if (!fs.existsSync(casePath)) {
      return { totalFiles: 0, totalSize: 0 };
    }

    let totalFiles = 0;
    let totalSize = 0;

    const walkDir = (dir: string) => {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walkDir(fullPath);
        } else {
          totalFiles++;
          const stats = fs.statSync(fullPath);
          totalSize += stats.size;
        }
      }
    };

    walkDir(casePath);

    return { totalFiles, totalSize };
  }
}

// Export singleton instance
export const evidenceUploadService = new EvidenceUploadService();
