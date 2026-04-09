/**
 * Evidence Hash Service
 *
 * Handles cryptographic hashing and integrity verification for evidence files.
 * Uses SHA-256 as the primary hash algorithm for chain of custody integrity.
 */

import * as crypto from "crypto";
import * as fs from "fs";
import * as path from "path";

/**
 * Hash algorithm configuration
 */
export const HASH_ALGORITHM = "sha256";
export const SECONDARY_HASH_ALGORITHM = "md5";

/**
 * Hash result interface
 */
export interface HashResult {
  sha256: string;
  md5?: string;
  algorithm: string;
  timestamp: string;
}

/**
 * File integrity check result
 */
export interface FileIntegrityResult {
  isValid: boolean;
  expectedHash: string;
  actualHash: string | null;
  algorithm: string;
  filePath: string;
  fileExists: boolean;
  fileSize: number | null;
  lastModified: string | null;
  checkedAt: string;
  errors: string[];
}

/**
 * Evidence Hash Service
 *
 * Provides cryptographic hashing capabilities for evidence integrity verification.
 */
export class EvidenceHashService {
  /**
   * Generate SHA-256 hash from a buffer
   */
  hashBuffer(buffer: Buffer): HashResult {
    const sha256Hash = crypto
      .createHash(HASH_ALGORITHM)
      .update(buffer)
      .digest("hex");
    const md5Hash = crypto
      .createHash(SECONDARY_HASH_ALGORITHM)
      .update(buffer)
      .digest("hex");

    return {
      sha256: sha256Hash,
      md5: md5Hash,
      algorithm: HASH_ALGORITHM,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Generate SHA-256 hash from a file path
   */
  async hashFile(filePath: string): Promise<HashResult> {
    return new Promise((resolve, reject) => {
      const sha256 = crypto.createHash(HASH_ALGORITHM);
      const md5 = crypto.createHash(SECONDARY_HASH_ALGORITHM);

      const stream = fs.createReadStream(filePath);

      stream.on("data", (chunk) => {
        sha256.update(chunk);
        md5.update(chunk);
      });

      stream.on("end", () => {
        resolve({
          sha256: sha256.digest("hex"),
          md5: md5.digest("hex"),
          algorithm: HASH_ALGORITHM,
          timestamp: new Date().toISOString(),
        });
      });

      stream.on("error", (error) => {
        reject(new Error(`Failed to hash file: ${error.message}`));
      });
    });
  }

  /**
   * Generate SHA-256 hash from a string
   */
  hashString(content: string): HashResult {
    const buffer = Buffer.from(content, "utf-8");
    return this.hashBuffer(buffer);
  }

  /**
   * Generate a hash for evidence metadata (for chain of custody)
   */
  hashEvidenceMetadata(metadata: Record<string, unknown>): string {
    const normalizedJson = JSON.stringify(
      metadata,
      Object.keys(metadata).sort(),
    );
    return crypto
      .createHash(HASH_ALGORITHM)
      .update(normalizedJson)
      .digest("hex");
  }

  /**
   * Create a chain hash combining previous hash with current data
   */
  createChainHash(
    previousHash: string | null,
    currentData: Record<string, unknown>,
  ): string {
    const dataHash = this.hashEvidenceMetadata(currentData);
    const combined = previousHash ? `${previousHash}:${dataHash}` : dataHash;
    return crypto.createHash(HASH_ALGORITHM).update(combined).digest("hex");
  }

  /**
   * Verify file integrity against expected hash
   */
  async verifyFileIntegrity(
    filePath: string,
    expectedHash: string,
    algorithm: string = HASH_ALGORITHM,
  ): Promise<FileIntegrityResult> {
    const result: FileIntegrityResult = {
      isValid: false,
      expectedHash,
      actualHash: null,
      algorithm,
      filePath,
      fileExists: false,
      fileSize: null,
      lastModified: null,
      checkedAt: new Date().toISOString(),
      errors: [],
    };

    try {
      // Check if file exists
      if (!fs.existsSync(filePath)) {
        result.errors.push(`File not found: ${filePath}`);
        return result;
      }

      result.fileExists = true;

      // Get file stats
      const stats = fs.statSync(filePath);
      result.fileSize = stats.size;
      result.lastModified = stats.mtime.toISOString();

      // Calculate actual hash
      const hashResult = await this.hashFile(filePath);
      result.actualHash =
        algorithm === "md5" ? hashResult.md5! : hashResult.sha256;

      // Compare hashes
      result.isValid =
        result.actualHash.toLowerCase() === expectedHash.toLowerCase();

      if (!result.isValid) {
        result.errors.push("Hash mismatch: file content has been modified");
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      result.errors.push(`Integrity check failed: ${errorMessage}`);
    }

    return result;
  }

  /**
   * Verify buffer integrity against expected hash
   */
  verifyBufferIntegrity(buffer: Buffer, expectedHash: string): boolean {
    const hashResult = this.hashBuffer(buffer);
    return hashResult.sha256.toLowerCase() === expectedHash.toLowerCase();
  }

  /**
   * Generate a secure random ID for evidence
   */
  generateSecureId(): string {
    return crypto.randomUUID();
  }

  /**
   * Generate a hash-based filename for storage
   */
  generateStorageFilename(originalFilename: string, hash: string): string {
    const ext = path.extname(originalFilename);
    const timestamp = Date.now().toString(36);
    return `${hash.substring(0, 16)}_${timestamp}${ext}`;
  }

  /**
   * Create a verification signature for chain of custody
   */
  createVerificationSignature(
    evidenceId: string,
    hash: string,
    timestamp: string,
    actorId: string,
  ): string {
    const data = `${evidenceId}:${hash}:${timestamp}:${actorId}`;
    return crypto.createHash(HASH_ALGORITHM).update(data).digest("hex");
  }

  /**
   * Verify a chain of custody signature
   */
  verifySignature(
    signature: string,
    evidenceId: string,
    hash: string,
    timestamp: string,
    actorId: string,
  ): boolean {
    const expectedSignature = this.createVerificationSignature(
      evidenceId,
      hash,
      timestamp,
      actorId,
    );
    return signature === expectedSignature;
  }

  /**
   * Batch verify multiple files
   */
  async batchVerifyFiles(
    files: Array<{ filePath: string; expectedHash: string }>,
  ): Promise<FileIntegrityResult[]> {
    const results: FileIntegrityResult[] = [];

    for (const file of files) {
      const result = await this.verifyFileIntegrity(
        file.filePath,
        file.expectedHash,
      );
      results.push(result);
    }

    return results;
  }

  /**
   * Calculate checksum for data export
   */
  calculateExportChecksum(data: unknown): string {
    const jsonString = JSON.stringify(data, null, 2);
    return crypto.createHash(HASH_ALGORITHM).update(jsonString).digest("hex");
  }
}

// Export singleton instance
export const evidenceHashService = new EvidenceHashService();
