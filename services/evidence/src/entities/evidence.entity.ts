/**
 * Evidence Entity
 *
 * Core entity representing evidence items in the VERO investigation platform.
 * Supports comprehensive evidence types with metadata, source attribution, and integrity verification.
 */

import { z } from "zod";

/**
 * Evidence type classification - expanded to cover all investigation evidence types
 */
export const EvidenceType = {
  DOCUMENT: "DOCUMENT",
  IMAGE: "IMAGE",
  VIDEO: "VIDEO",
  AUDIO: "AUDIO",
  EMAIL: "EMAIL",
  SOCIAL_MEDIA: "SOCIAL_MEDIA",
  DATABASE: "DATABASE",
  LOG_FILE: "LOG_FILE",
  TESTIMONY: "TESTIMONY",
  PHYSICAL: "PHYSICAL",
} as const;

export type EvidenceType = (typeof EvidenceType)[keyof typeof EvidenceType];

export const EvidenceTypeSchema = z.enum([
  "DOCUMENT",
  "IMAGE",
  "VIDEO",
  "AUDIO",
  "EMAIL",
  "SOCIAL_MEDIA",
  "DATABASE",
  "LOG_FILE",
  "TESTIMONY",
  "PHYSICAL",
]);

/**
 * Evidence reliability/credibility assessment
 */
export const ReliabilityScore = {
  HIGH: "HIGH",
  MEDIUM: "MEDIUM",
  LOW: "LOW",
  UNKNOWN: "UNKNOWN",
} as const;

export type ReliabilityScore =
  (typeof ReliabilityScore)[keyof typeof ReliabilityScore];

export const ReliabilityScoreSchema = z.enum([
  "HIGH",
  "MEDIUM",
  "LOW",
  "UNKNOWN",
]);

/**
 * Evidence status tracking
 */
export const EvidenceStatus = {
  ACTIVE: "ACTIVE",
  ARCHIVED: "ARCHIVED",
  DELETED: "DELETED",
  PROCESSING: "PROCESSING",
  QUARANTINED: "QUARANTINED",
} as const;

export type EvidenceStatus =
  (typeof EvidenceStatus)[keyof typeof EvidenceStatus];

export const EvidenceStatusSchema = z.enum([
  "ACTIVE",
  "ARCHIVED",
  "DELETED",
  "PROCESSING",
  "QUARANTINED",
]);

/**
 * Source information for evidence provenance tracking
 */
export const EvidenceSourceSchema = z.object({
  name: z.string().max(500),
  url: z.string().url().optional(),
  retrievedAt: z.string().datetime().optional(),
  author: z.string().max(200).optional(),
  publishedAt: z.string().datetime().optional(),
  organization: z.string().max(200).optional(),
  contactInfo: z.string().max(500).optional(),
  notes: z.string().max(2000).optional(),
});

export type EvidenceSource = z.infer<typeof EvidenceSourceSchema>;

/**
 * File metadata extracted from uploaded evidence
 */
export const FileMetadataSchema = z.object({
  originalFilename: z.string(),
  mimeType: z.string(),
  encoding: z.string().optional(),
  fileSize: z.number().int().nonnegative(),
  sha256Hash: z.string(),
  md5Hash: z.string().optional(),
  storagePath: z.string(),
  extractedText: z.string().optional(),
  pageCount: z.number().int().positive().optional(),
  wordCount: z.number().int().nonnegative().optional(),
  duration: z.number().nonnegative().optional(),
  dimensions: z
    .object({
      width: z.number().int().positive(),
      height: z.number().int().positive(),
    })
    .optional(),
  exifData: z.record(z.string(), z.unknown()).optional(),
  processingStatus: z
    .enum(["PENDING", "PROCESSING", "COMPLETED", "FAILED"])
    .default("PENDING"),
  processingError: z.string().optional(),
  processedAt: z.string().datetime().optional(),
});

export type FileMetadata = z.infer<typeof FileMetadataSchema>;

/**
 * Core Evidence entity schema
 */
export const EvidenceSchema = z.object({
  id: z.string().uuid(),
  caseId: z.string().uuid(),
  type: EvidenceTypeSchema,
  title: z.string().min(1).max(500),
  description: z.string().max(5000).optional(),
  content: z.string().optional(),
  source: EvidenceSourceSchema.optional(),
  reliability: ReliabilityScoreSchema.default("UNKNOWN"),
  status: EvidenceStatusSchema.default("ACTIVE"),
  fileMetadata: FileMetadataSchema.optional(),
  tags: z.array(z.string().max(50)).default([]),
  linkedHypotheses: z.array(z.string().uuid()).default([]),
  linkedEntities: z.array(z.string().uuid()).default([]),
  createdBy: z.string().uuid(),
  organizationId: z.string().uuid(),
  isDeleted: z.boolean().default(false),
  deletedAt: z.string().datetime().optional(),
  deletedBy: z.string().uuid().optional(),
  deletedReason: z.string().max(1000).optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type Evidence = z.infer<typeof EvidenceSchema>;

/**
 * SQL table definition for evidence
 */
export const EVIDENCE_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS evidence (
  id TEXT PRIMARY KEY NOT NULL,
  case_id TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('DOCUMENT', 'IMAGE', 'VIDEO', 'AUDIO', 'EMAIL', 'SOCIAL_MEDIA', 'DATABASE', 'LOG_FILE', 'TESTIMONY', 'PHYSICAL')),
  title TEXT NOT NULL,
  description TEXT,
  content TEXT,
  source TEXT,
  reliability TEXT NOT NULL DEFAULT 'UNKNOWN' CHECK (reliability IN ('HIGH', 'MEDIUM', 'LOW', 'UNKNOWN')),
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'ARCHIVED', 'DELETED', 'PROCESSING', 'QUARANTINED')),
  file_metadata TEXT,
  tags TEXT DEFAULT '[]',
  linked_hypotheses TEXT DEFAULT '[]',
  linked_entities TEXT DEFAULT '[]',
  created_by TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  is_deleted INTEGER NOT NULL DEFAULT 0,
  deleted_at TEXT,
  deleted_by TEXT,
  deleted_reason TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_evidence_case_id ON evidence(case_id);
CREATE INDEX IF NOT EXISTS idx_evidence_type ON evidence(type);
CREATE INDEX IF NOT EXISTS idx_evidence_status ON evidence(status);
CREATE INDEX IF NOT EXISTS idx_evidence_reliability ON evidence(reliability);
CREATE INDEX IF NOT EXISTS idx_evidence_created_by ON evidence(created_by);
CREATE INDEX IF NOT EXISTS idx_evidence_organization_id ON evidence(organization_id);
CREATE INDEX IF NOT EXISTS idx_evidence_is_deleted ON evidence(is_deleted);
CREATE INDEX IF NOT EXISTS idx_evidence_created_at ON evidence(created_at);
`;

/**
 * Map database row to Evidence entity
 */
export function mapRowToEvidence(row: Record<string, unknown>): Evidence {
  return EvidenceSchema.parse({
    id: row["id"],
    caseId: row["case_id"],
    type: row["type"],
    title: row["title"],
    description: row["description"] ?? undefined,
    content: row["content"] ?? undefined,
    source: row["source"] ? JSON.parse(row["source"] as string) : undefined,
    reliability: row["reliability"],
    status: row["status"],
    fileMetadata: row["file_metadata"]
      ? JSON.parse(row["file_metadata"] as string)
      : undefined,
    tags: row["tags"] ? JSON.parse(row["tags"] as string) : [],
    linkedHypotheses: row["linked_hypotheses"]
      ? JSON.parse(row["linked_hypotheses"] as string)
      : [],
    linkedEntities: row["linked_entities"]
      ? JSON.parse(row["linked_entities"] as string)
      : [],
    createdBy: row["created_by"],
    organizationId: row["organization_id"],
    isDeleted: Boolean(row["is_deleted"]),
    deletedAt: row["deleted_at"] ?? undefined,
    deletedBy: row["deleted_by"] ?? undefined,
    deletedReason: row["deleted_reason"] ?? undefined,
    createdAt: row["created_at"],
    updatedAt: row["updated_at"],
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
  if (evidence.type !== undefined) row["type"] = evidence.type;
  if (evidence.title !== undefined) row["title"] = evidence.title;
  if (evidence.description !== undefined)
    row["description"] = evidence.description ?? null;
  if (evidence.content !== undefined) row["content"] = evidence.content ?? null;
  if (evidence.source !== undefined)
    row["source"] = evidence.source ? JSON.stringify(evidence.source) : null;
  if (evidence.reliability !== undefined)
    row["reliability"] = evidence.reliability;
  if (evidence.status !== undefined) row["status"] = evidence.status;
  if (evidence.fileMetadata !== undefined)
    row["file_metadata"] = evidence.fileMetadata
      ? JSON.stringify(evidence.fileMetadata)
      : null;
  if (evidence.tags !== undefined) row["tags"] = JSON.stringify(evidence.tags);
  if (evidence.linkedHypotheses !== undefined)
    row["linked_hypotheses"] = JSON.stringify(evidence.linkedHypotheses);
  if (evidence.linkedEntities !== undefined)
    row["linked_entities"] = JSON.stringify(evidence.linkedEntities);
  if (evidence.createdBy !== undefined) row["created_by"] = evidence.createdBy;
  if (evidence.organizationId !== undefined)
    row["organization_id"] = evidence.organizationId;
  if (evidence.isDeleted !== undefined)
    row["is_deleted"] = evidence.isDeleted ? 1 : 0;
  if (evidence.deletedAt !== undefined)
    row["deleted_at"] = evidence.deletedAt ?? null;
  if (evidence.deletedBy !== undefined)
    row["deleted_by"] = evidence.deletedBy ?? null;
  if (evidence.deletedReason !== undefined)
    row["deleted_reason"] = evidence.deletedReason ?? null;
  if (evidence.createdAt !== undefined) row["created_at"] = evidence.createdAt;
  if (evidence.updatedAt !== undefined) row["updated_at"] = evidence.updatedAt;

  return row;
}
