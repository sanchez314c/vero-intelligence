/**
 * @fileoverview Index Document DTOs for the Search Service
 * @module @vero/search-service/dto/index-document
 */

import { z } from "zod";

// ============================================================================
// Index Operation Types
// ============================================================================

export const IndexOperationEnum = z.enum(["add", "update", "remove"]);
export type IndexOperation = z.infer<typeof IndexOperationEnum>;

// ============================================================================
// Case Index Document Schema
// ============================================================================

export const CaseIndexDocumentSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(1),
  description: z.string().optional().default(""),
  tags: z
    .union([z.string(), z.array(z.string())])
    .transform((val) => {
      if (Array.isArray(val)) {
        return val.join(" ");
      }
      return val;
    })
    .optional()
    .default(""),
  status: z.enum(["active", "pending", "closed", "archived", "review"]),
  createdAt: z.string().datetime().optional(),
  updatedAt: z.string().datetime().optional(),
});

export type CaseIndexDocument = z.infer<typeof CaseIndexDocumentSchema>;

// ============================================================================
// Evidence Index Document Schema
// ============================================================================

export const EvidenceIndexDocumentSchema = z.object({
  id: z.string().uuid(),
  caseId: z.string().uuid(),
  title: z.string().min(1),
  description: z.string().optional().default(""),
  extractedText: z.string().optional().default(""),
  type: z.enum([
    "document",
    "image",
    "video",
    "audio",
    "communication",
    "financial",
    "other",
  ]),
  source: z.string().optional(),
  tags: z
    .union([z.string(), z.array(z.string())])
    .transform((val) => {
      if (Array.isArray(val)) {
        return val.join(" ");
      }
      return val;
    })
    .optional()
    .default(""),
  createdAt: z.string().datetime().optional(),
});

export type EvidenceIndexDocument = z.infer<typeof EvidenceIndexDocumentSchema>;

// ============================================================================
// Entity Index Document Schema
// ============================================================================

export const EntityTypeEnum = z.enum([
  "person",
  "organization",
  "location",
  "event",
  "document",
  "claim",
]);
export type EntityType = z.infer<typeof EntityTypeEnum>;

export const EntityIndexDocumentSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
  description: z.string().optional().default(""),
  type: EntityTypeEnum,
  aliases: z
    .union([z.string(), z.array(z.string())])
    .transform((val) => {
      if (Array.isArray(val)) {
        return val.join(" ");
      }
      return val;
    })
    .optional()
    .default(""),
  caseIds: z.array(z.string().uuid()).optional().default([]),
});

export type EntityIndexDocument = z.infer<typeof EntityIndexDocumentSchema>;

// ============================================================================
// Batch Index Request Schema
// ============================================================================

export const BatchIndexRequestSchema = z.object({
  /** Operation type */
  operation: IndexOperationEnum,

  /** Index to operate on */
  index: z.enum(["cases", "evidence", "entities"]),

  /** Documents to index (for add/update operations) */
  documents: z
    .array(
      z.union([
        CaseIndexDocumentSchema,
        EvidenceIndexDocumentSchema,
        EntityIndexDocumentSchema,
      ]),
    )
    .optional(),

  /** Document IDs to remove (for remove operation) */
  ids: z.array(z.string().uuid()).optional(),
});

export type BatchIndexRequest = z.infer<typeof BatchIndexRequestSchema>;

// ============================================================================
// Reindex Request Schema
// ============================================================================

export const ReindexRequestSchema = z.object({
  /** Indexes to reindex (default: all) */
  indexes: z.array(z.enum(["cases", "evidence", "entities"])).optional(),

  /** Whether to clear existing index before reindexing */
  clear: z.boolean().default(true),

  /** Source of data for reindexing */
  source: z.enum(["database", "backup"]).default("database"),

  /** Backup path (if source is 'backup') */
  backupPath: z.string().optional(),
});

export type ReindexRequest = z.infer<typeof ReindexRequestSchema>;

// ============================================================================
// Index Stats Schema
// ============================================================================

export const IndexStatsSchema = z.object({
  /** Index name */
  name: z.string(),
  /** Number of documents in index */
  documentCount: z.number().int().nonnegative(),
  /** Approximate size in bytes */
  sizeBytes: z.number().int().nonnegative(),
  /** Last update timestamp */
  lastUpdated: z.string().datetime().optional(),
  /** Last reindex timestamp */
  lastReindexed: z.string().datetime().optional(),
});

export type IndexStats = z.infer<typeof IndexStatsSchema>;

export const AllIndexStatsSchema = z.object({
  cases: IndexStatsSchema,
  evidence: IndexStatsSchema,
  entities: IndexStatsSchema,
  total: z.object({
    documentCount: z.number().int().nonnegative(),
    sizeBytes: z.number().int().nonnegative(),
  }),
  lastSaved: z.string().datetime().optional(),
  lastLoaded: z.string().datetime().optional(),
});

export type AllIndexStats = z.infer<typeof AllIndexStatsSchema>;

// ============================================================================
// Index Response Schemas
// ============================================================================

export const IndexResponseSchema = z.object({
  success: z.boolean(),
  message: z.string(),
  indexed: z.number().int().nonnegative().optional(),
  removed: z.number().int().nonnegative().optional(),
  errors: z
    .array(
      z.object({
        id: z.string(),
        error: z.string(),
      }),
    )
    .optional(),
  timestamp: z.string().datetime(),
});

export type IndexResponse = z.infer<typeof IndexResponseSchema>;

export const ReindexResponseSchema = z.object({
  success: z.boolean(),
  message: z.string(),
  indexes: z.record(
    z.string(),
    z.object({
      documentCount: z.number().int().nonnegative(),
      duration: z.number().nonnegative(),
    }),
  ),
  totalDuration: z.number().nonnegative(),
  timestamp: z.string().datetime(),
});

export type ReindexResponse = z.infer<typeof ReindexResponseSchema>;

// ============================================================================
// Validation Functions
// ============================================================================

export function validateCaseIndexDocument(data: unknown): CaseIndexDocument {
  return CaseIndexDocumentSchema.parse(data);
}

export function validateEvidenceIndexDocument(
  data: unknown,
): EvidenceIndexDocument {
  return EvidenceIndexDocumentSchema.parse(data);
}

export function validateEntityIndexDocument(
  data: unknown,
): EntityIndexDocument {
  return EntityIndexDocumentSchema.parse(data);
}

export function validateBatchIndexRequest(data: unknown): BatchIndexRequest {
  return BatchIndexRequestSchema.parse(data);
}

export function validateReindexRequest(data: unknown): ReindexRequest {
  return ReindexRequestSchema.parse(data);
}
