import { z } from "zod";

/**
 * Evidence type classification
 */
export const EvidenceType = {
  DOCUMENT: "DOCUMENT",
  IMAGE: "IMAGE",
  VIDEO: "VIDEO",
  AUDIO: "AUDIO",
  TEXT: "TEXT",
  LINK: "LINK",
} as const;

export type EvidenceType = (typeof EvidenceType)[keyof typeof EvidenceType];

export const EvidenceTypeSchema = z.enum([
  "DOCUMENT",
  "IMAGE",
  "VIDEO",
  "AUDIO",
  "TEXT",
  "LINK",
]);

/**
 * Evidence reliability/credibility assessment
 */
export const EvidenceReliability = {
  UNVERIFIED: "UNVERIFIED",
  LOW: "LOW",
  MEDIUM: "MEDIUM",
  HIGH: "HIGH",
  CONFIRMED: "CONFIRMED",
} as const;

export type EvidenceReliability =
  (typeof EvidenceReliability)[keyof typeof EvidenceReliability];

export const EvidenceReliabilitySchema = z.enum([
  "UNVERIFIED",
  "LOW",
  "MEDIUM",
  "HIGH",
  "CONFIRMED",
]);

/**
 * Chain of custody action types
 */
export const CustodyAction = {
  CREATED: "CREATED",
  VIEWED: "VIEWED",
  MODIFIED: "MODIFIED",
  EXPORTED: "EXPORTED",
  SHARED: "SHARED",
  DELETED: "DELETED",
  RESTORED: "RESTORED",
  TRANSFERRED: "TRANSFERRED",
} as const;

export type CustodyAction = (typeof CustodyAction)[keyof typeof CustodyAction];

export const CustodyActionSchema = z.enum([
  "CREATED",
  "VIEWED",
  "MODIFIED",
  "EXPORTED",
  "SHARED",
  "DELETED",
  "RESTORED",
  "TRANSFERRED",
]);

/**
 * Chain of custody entry for evidence audit trail
 */
export const ChainOfCustodySchema = z.object({
  id: z.string().uuid(),
  evidenceId: z.string().uuid(),
  userId: z.string().uuid(),
  action: CustodyActionSchema,
  timestamp: z.coerce.date(),
  notes: z.string().max(2000).optional(),
  ipAddress: z.string().ip().optional(),
  userAgent: z.string().max(500).optional(),
  previousHash: z.string().optional(),
  currentHash: z.string(),
});

export type ChainOfCustody = z.infer<typeof ChainOfCustodySchema>;

/**
 * Extracted entity from evidence processing
 */
export const ExtractedEntitySchema = z.object({
  type: z.enum([
    "PERSON",
    "ORGANIZATION",
    "LOCATION",
    "DATE",
    "PHONE",
    "EMAIL",
    "URL",
    "MONEY",
    "OTHER",
  ]),
  value: z.string(),
  confidence: z.number().min(0).max(1),
  startOffset: z.number().int().nonnegative().optional(),
  endOffset: z.number().int().nonnegative().optional(),
  context: z.string().max(500).optional(),
});

export type ExtractedEntity = z.infer<typeof ExtractedEntitySchema>;

/**
 * Metadata extracted from evidence processing
 */
export const EvidenceMetadataSchema = z.object({
  extractedText: z.string().optional(),
  extractedEntities: z.array(ExtractedEntitySchema).default([]),
  language: z.string().max(10).optional(),
  wordCount: z.number().int().nonnegative().optional(),
  pageCount: z.number().int().positive().optional(),
  duration: z.number().nonnegative().optional(),
  dimensions: z
    .object({
      width: z.number().int().positive(),
      height: z.number().int().positive(),
    })
    .optional(),
  fileHash: z.string(),
  mimeType: z.string(),
  originalFilename: z.string().optional(),
  encoding: z.string().optional(),
  exifData: z.record(z.string(), z.unknown()).optional(),
  processingStatus: z.enum(["PENDING", "PROCESSING", "COMPLETED", "FAILED"]),
  processingError: z.string().optional(),
  processedAt: z.coerce.date().optional(),
});

export type EvidenceMetadata = z.infer<typeof EvidenceMetadataSchema>;

/**
 * Source information for evidence provenance
 */
export const EvidenceSourceSchema = z.object({
  name: z.string().max(500),
  url: z.string().url().optional(),
  retrievedAt: z.coerce.date().optional(),
  author: z.string().max(200).optional(),
  publishedAt: z.coerce.date().optional(),
  reliability: EvidenceReliabilitySchema.default("UNVERIFIED"),
  notes: z.string().max(2000).optional(),
});

export type EvidenceSource = z.infer<typeof EvidenceSourceSchema>;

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
  storageKey: z.string().optional(),
  storageBucket: z.string().optional(),
  fileSize: z.number().int().nonnegative().optional(),
  source: EvidenceSourceSchema.optional(),
  reliability: EvidenceReliabilitySchema.default("UNVERIFIED"),
  metadata: EvidenceMetadataSchema.optional(),
  tags: z.array(z.string().max(50)).default([]),
  linkedHypotheses: z.array(z.string().uuid()).default([]),
  createdBy: z.string().uuid(),
  organizationId: z.string().uuid(),
  isDeleted: z.boolean().default(false),
  deletedAt: z.coerce.date().optional(),
  deletedBy: z.string().uuid().optional(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export type Evidence = z.infer<typeof EvidenceSchema>;

/**
 * Schema for creating new evidence
 */
export const EvidenceCreateSchema = z.object({
  caseId: z.string().uuid(),
  type: EvidenceTypeSchema,
  title: z.string().min(1).max(500),
  description: z.string().max(5000).optional(),
  content: z.string().optional(),
  storageKey: z.string().optional(),
  storageBucket: z.string().optional(),
  fileSize: z.number().int().nonnegative().optional(),
  source: EvidenceSourceSchema.optional(),
  reliability: EvidenceReliabilitySchema.default("UNVERIFIED"),
  tags: z.array(z.string().max(50)).default([]),
  createdBy: z.string().uuid(),
  organizationId: z.string().uuid(),
});

export type EvidenceCreate = z.infer<typeof EvidenceCreateSchema>;

/**
 * Schema for updating evidence
 */
export const EvidenceUpdateSchema = z.object({
  title: z.string().min(1).max(500).optional(),
  description: z.string().max(5000).optional(),
  content: z.string().optional(),
  source: EvidenceSourceSchema.optional(),
  reliability: EvidenceReliabilitySchema.optional(),
  metadata: EvidenceMetadataSchema.partial().optional(),
  tags: z.array(z.string().max(50)).optional(),
  linkedHypotheses: z.array(z.string().uuid()).optional(),
});

export type EvidenceUpdate = z.infer<typeof EvidenceUpdateSchema>;

/**
 * Evidence with chain of custody for detailed views
 */
export const EvidenceWithCustodySchema = EvidenceSchema.extend({
  chainOfCustody: z.array(ChainOfCustodySchema),
});

export type EvidenceWithCustody = z.infer<typeof EvidenceWithCustodySchema>;
