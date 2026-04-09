/**
 * Create Evidence DTO
 *
 * Data transfer object for creating new evidence items.
 */

import { z } from "zod";
import {
  EvidenceTypeSchema,
  ReliabilityScoreSchema,
  EvidenceSourceSchema,
} from "../entities/evidence.entity";

/**
 * Schema for creating evidence with file upload
 */
export const CreateEvidenceWithFileSchema = z.object({
  caseId: z.string().uuid({ message: "Case ID must be a valid UUID" }),
  type: EvidenceTypeSchema,
  title: z
    .string()
    .min(1, "Title is required")
    .max(500, "Title must be 500 characters or less"),
  description: z
    .string()
    .max(5000, "Description must be 5000 characters or less")
    .optional(),
  content: z.string().optional(),
  source: EvidenceSourceSchema.optional(),
  reliability: ReliabilityScoreSchema.default("UNKNOWN"),
  tags: z.array(z.string().max(50)).default([]),
  linkedHypotheses: z.array(z.string().uuid()).default([]),
  linkedEntities: z.array(z.string().uuid()).default([]),
});

export type CreateEvidenceWithFile = z.infer<
  typeof CreateEvidenceWithFileSchema
>;

/**
 * Schema for creating text-only evidence (testimony, etc.)
 */
export const CreateTextEvidenceSchema = z.object({
  caseId: z.string().uuid({ message: "Case ID must be a valid UUID" }),
  type: EvidenceTypeSchema,
  title: z
    .string()
    .min(1, "Title is required")
    .max(500, "Title must be 500 characters or less"),
  description: z
    .string()
    .max(5000, "Description must be 5000 characters or less")
    .optional(),
  content: z.string().min(1, "Content is required for text evidence"),
  source: EvidenceSourceSchema.optional(),
  reliability: ReliabilityScoreSchema.default("UNKNOWN"),
  tags: z.array(z.string().max(50)).default([]),
  linkedHypotheses: z.array(z.string().uuid()).default([]),
  linkedEntities: z.array(z.string().uuid()).default([]),
});

export type CreateTextEvidence = z.infer<typeof CreateTextEvidenceSchema>;

/**
 * Schema for creating evidence from URL
 */
export const CreateEvidenceFromUrlSchema = z.object({
  caseId: z.string().uuid({ message: "Case ID must be a valid UUID" }),
  type: EvidenceTypeSchema,
  title: z
    .string()
    .min(1, "Title is required")
    .max(500, "Title must be 500 characters or less"),
  description: z
    .string()
    .max(5000, "Description must be 5000 characters or less")
    .optional(),
  sourceUrl: z.string().url("Must be a valid URL"),
  source: EvidenceSourceSchema.optional(),
  reliability: ReliabilityScoreSchema.default("UNKNOWN"),
  tags: z.array(z.string().max(50)).default([]),
  linkedHypotheses: z.array(z.string().uuid()).default([]),
  linkedEntities: z.array(z.string().uuid()).default([]),
});

export type CreateEvidenceFromUrl = z.infer<typeof CreateEvidenceFromUrlSchema>;

/**
 * Combined create evidence input that handles all cases
 */
export const CreateEvidenceInputSchema = z.object({
  caseId: z.string().uuid({ message: "Case ID must be a valid UUID" }),
  type: EvidenceTypeSchema,
  title: z
    .string()
    .min(1, "Title is required")
    .max(500, "Title must be 500 characters or less"),
  description: z
    .string()
    .max(5000, "Description must be 5000 characters or less")
    .optional(),
  content: z.string().optional(),
  source: EvidenceSourceSchema.optional(),
  reliability: ReliabilityScoreSchema.default("UNKNOWN"),
  tags: z.array(z.string().max(50)).default([]),
  linkedHypotheses: z.array(z.string().uuid()).default([]),
  linkedEntities: z.array(z.string().uuid()).default([]),
});

export type CreateEvidenceInput = z.infer<typeof CreateEvidenceInputSchema>;

/**
 * Context for creating evidence (includes actor information)
 */
export interface CreateEvidenceContext {
  actorId: string;
  actorName: string;
  actorRole?: string;
  organizationId: string;
  ipAddress?: string;
  userAgent?: string;
  sessionId?: string;
}

/**
 * File upload information for evidence creation
 */
export interface UploadedFile {
  fieldname: string;
  originalname: string;
  encoding: string;
  mimetype: string;
  buffer: Buffer;
  size: number;
}

/**
 * Validate and parse create evidence input
 */
export function parseCreateEvidenceInput(input: unknown): CreateEvidenceInput {
  return CreateEvidenceInputSchema.parse(input);
}
