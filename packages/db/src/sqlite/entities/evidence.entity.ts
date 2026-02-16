/**
 * Evidence Entity
 *
 * Represents evidence items attached to investigation cases.
 * Supports various media types with metadata extraction.
 */

import { z } from "zod";

export const EVIDENCE_TYPES = [
  "document",
  "image",
  "video",
  "audio",
  "text",
  "link",
] as const;
export type EvidenceType = (typeof EVIDENCE_TYPES)[number];

export const EvidenceTypeSchema = z.enum(EVIDENCE_TYPES);

export const EvidenceMetadataSchema = z
  .object({
    // Document metadata
    pageCount: z.number().int().positive().optional(),
    wordCount: z.number().int().nonnegative().optional(),
    author: z.string().optional(),

    // Media metadata
    duration: z.number().nonnegative().optional(), // seconds
    width: z.number().int().positive().optional(),
    height: z.number().int().positive().optional(),
    codec: z.string().optional(),

    // Extracted data
    extractedText: z.string().optional(),
    entities: z
      .array(
        z.object({
          type: z.string(),
          value: z.string(),
          confidence: z.number().min(0).max(100).optional(),
        }),
      )
      .optional(),

    // Analysis results
    ocrText: z.string().optional(),
    transcription: z.string().optional(),
    sentiment: z.enum(["positive", "negative", "neutral"]).optional(),

    // Chain of custody
    chainOfCustody: z
      .array(
        z.object({
          timestamp: z.string().datetime(),
          action: z.string(),
          userId: z.string().uuid(),
          notes: z.string().optional(),
        }),
      )
      .optional(),

    // Custom fields
    customFields: z.record(z.unknown()).optional(),
  })
  .passthrough();

export type EvidenceMetadata = z.infer<typeof EvidenceMetadataSchema>;

export const EvidenceSchema = z.object({
  id: z.string().uuid(),
  caseId: z.string().uuid(),
  title: z.string().min(1).max(500),
  description: z.string().nullable(),
  type: EvidenceTypeSchema,
  filePath: z.string().nullable(),
  fileHash: z.string().nullable(), // SHA-256
  fileSize: z.number().int().nonnegative().nullable(),
  mimeType: z.string().nullable(),
  metadata: EvidenceMetadataSchema.nullable(),
  sourceUrl: z.string().url().nullable(),
  sourceCredibility: z.number().int().min(0).max(100).nullable(),
  uploadedById: z.string().uuid(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
  deletedAt: z.coerce.date().nullable(),
});

export type Evidence = z.infer<typeof EvidenceSchema>;

export const CreateEvidenceSchema = EvidenceSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true,
}).extend({
  id: z.string().uuid().optional(),
  description: z.string().nullable().optional().default(null),
  filePath: z.string().nullable().optional().default(null),
  fileHash: z.string().nullable().optional().default(null),
  fileSize: z.number().int().nonnegative().nullable().optional().default(null),
  mimeType: z.string().nullable().optional().default(null),
  metadata: EvidenceMetadataSchema.nullable().optional().default(null),
  sourceUrl: z.string().url().nullable().optional().default(null),
  sourceCredibility: z
    .number()
    .int()
    .min(0)
    .max(100)
    .nullable()
    .optional()
    .default(null),
});

export type CreateEvidence = z.infer<typeof CreateEvidenceSchema>;

export const UpdateEvidenceSchema = EvidenceSchema.partial().omit({
  id: true,
  createdAt: true,
  caseId: true,
  uploadedById: true,
});

export type UpdateEvidence = z.infer<typeof UpdateEvidenceSchema>;

/**
 * SQL table definition for evidence
 */
export const EVIDENCE_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS evidence (
  id TEXT PRIMARY KEY NOT NULL,
  case_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  type TEXT NOT NULL CHECK (type IN ('document', 'image', 'video', 'audio', 'text', 'link')),
  file_path TEXT,
  file_hash TEXT,
  file_size INTEGER,
  mime_type TEXT,
  metadata TEXT,
  source_url TEXT,
  source_credibility INTEGER CHECK (source_credibility IS NULL OR (source_credibility >= 0 AND source_credibility <= 100)),
  uploaded_by_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  deleted_at TEXT,
  FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
  FOREIGN KEY (uploaded_by_id) REFERENCES users(id) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_evidence_case_id ON evidence(case_id);
CREATE INDEX IF NOT EXISTS idx_evidence_type ON evidence(type);
CREATE INDEX IF NOT EXISTS idx_evidence_uploaded_by_id ON evidence(uploaded_by_id);
CREATE INDEX IF NOT EXISTS idx_evidence_file_hash ON evidence(file_hash);
CREATE INDEX IF NOT EXISTS idx_evidence_deleted_at ON evidence(deleted_at);
CREATE INDEX IF NOT EXISTS idx_evidence_created_at ON evidence(created_at);
`;

/**
 * Map database row to Evidence entity
 */
export function mapRowToEvidence(row: Record<string, unknown>): Evidence {
  return EvidenceSchema.parse({
    id: row["id"],
    caseId: row["case_id"],
    title: row["title"],
    description: row["description"],
    type: row["type"],
    filePath: row["file_path"],
    fileHash: row["file_hash"],
    fileSize: row["file_size"],
    mimeType: row["mime_type"],
    metadata: row["metadata"] ? JSON.parse(row["metadata"] as string) : null,
    sourceUrl: row["source_url"],
    sourceCredibility: row["source_credibility"],
    uploadedById: row["uploaded_by_id"],
    createdAt: row["created_at"],
    updatedAt: row["updated_at"],
    deletedAt: row["deleted_at"],
  });
}

/**
 * Map Evidence entity to database row
 */
export function mapEvidenceToRow(
  evidence: Partial<Evidence>,
): Record<string, unknown> {
  const row: Record<string, unknown> = {};

  if (evidence.id !== undefined) row["id"] = evidence.id;
  if (evidence.caseId !== undefined) row["case_id"] = evidence.caseId;
  if (evidence.title !== undefined) row["title"] = evidence.title;
  if (evidence.description !== undefined)
    row["description"] = evidence.description;
  if (evidence.type !== undefined) row["type"] = evidence.type;
  if (evidence.filePath !== undefined) row["file_path"] = evidence.filePath;
  if (evidence.fileHash !== undefined) row["file_hash"] = evidence.fileHash;
  if (evidence.fileSize !== undefined) row["file_size"] = evidence.fileSize;
  if (evidence.mimeType !== undefined) row["mime_type"] = evidence.mimeType;
  if (evidence.metadata !== undefined)
    row["metadata"] = evidence.metadata
      ? JSON.stringify(evidence.metadata)
      : null;
  if (evidence.sourceUrl !== undefined) row["source_url"] = evidence.sourceUrl;
  if (evidence.sourceCredibility !== undefined)
    row["source_credibility"] = evidence.sourceCredibility;
  if (evidence.uploadedById !== undefined)
    row["uploaded_by_id"] = evidence.uploadedById;
  if (evidence.createdAt !== undefined)
    row["created_at"] = evidence.createdAt.toISOString();
  if (evidence.updatedAt !== undefined)
    row["updated_at"] = evidence.updatedAt.toISOString();
  if (evidence.deletedAt !== undefined)
    row["deleted_at"] = evidence.deletedAt?.toISOString() ?? null;

  return row;
}
