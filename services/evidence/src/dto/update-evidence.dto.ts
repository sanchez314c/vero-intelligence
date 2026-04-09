/**
 * Update Evidence DTO
 *
 * Data transfer object for updating existing evidence items.
 * File content cannot be updated - only metadata.
 */

import { z } from "zod";
import {
  EvidenceTypeSchema,
  ReliabilityScoreSchema,
  EvidenceStatusSchema,
  EvidenceSourceSchema,
} from "../entities/evidence.entity";

/**
 * Schema for updating evidence metadata
 */
export const UpdateEvidenceSchema = z.object({
  title: z
    .string()
    .min(1, "Title cannot be empty")
    .max(500, "Title must be 500 characters or less")
    .optional(),
  description: z
    .string()
    .max(5000, "Description must be 5000 characters or less")
    .optional()
    .nullable(),
  content: z.string().optional().nullable(),
  type: EvidenceTypeSchema.optional(),
  source: EvidenceSourceSchema.optional().nullable(),
  reliability: ReliabilityScoreSchema.optional(),
  status: EvidenceStatusSchema.optional(),
  tags: z.array(z.string().max(50)).optional(),
  linkedHypotheses: z.array(z.string().uuid()).optional(),
  linkedEntities: z.array(z.string().uuid()).optional(),
});

export type UpdateEvidence = z.infer<typeof UpdateEvidenceSchema>;

/**
 * Schema for updating evidence tags only
 */
export const UpdateEvidenceTagsSchema = z.object({
  tags: z.array(z.string().max(50)),
  operation: z.enum(["SET", "ADD", "REMOVE"]).default("SET"),
});

export type UpdateEvidenceTags = z.infer<typeof UpdateEvidenceTagsSchema>;

/**
 * Schema for linking/unlinking hypotheses
 */
export const UpdateEvidenceLinksSchema = z.object({
  linkedHypotheses: z.array(z.string().uuid()).optional(),
  linkedEntities: z.array(z.string().uuid()).optional(),
  operation: z.enum(["SET", "ADD", "REMOVE"]).default("SET"),
});

export type UpdateEvidenceLinks = z.infer<typeof UpdateEvidenceLinksSchema>;

/**
 * Schema for updating evidence reliability
 */
export const UpdateReliabilitySchema = z.object({
  reliability: ReliabilityScoreSchema,
  reason: z.string().max(2000).optional(),
});

export type UpdateReliability = z.infer<typeof UpdateReliabilitySchema>;

/**
 * Schema for archiving evidence
 */
export const ArchiveEvidenceSchema = z.object({
  reason: z.string().max(2000).optional(),
});

export type ArchiveEvidence = z.infer<typeof ArchiveEvidenceSchema>;

/**
 * Context for updating evidence (includes actor information)
 */
export interface UpdateEvidenceContext {
  actorId: string;
  actorName: string;
  actorRole?: string;
  ipAddress?: string;
  userAgent?: string;
  sessionId?: string;
  reason?: string;
}

/**
 * Validate and parse update evidence input
 */
export function parseUpdateEvidenceInput(input: unknown): UpdateEvidence {
  return UpdateEvidenceSchema.parse(input);
}

/**
 * Get state changes between old and new evidence
 */
export function getStateChanges(
  oldEvidence: Record<string, unknown>,
  newEvidence: Record<string, unknown>,
  fields: string[],
): Array<{ field: string; previousValue: unknown; newValue: unknown }> {
  const changes: Array<{
    field: string;
    previousValue: unknown;
    newValue: unknown;
  }> = [];

  for (const field of fields) {
    const oldValue = oldEvidence[field];
    const newValue = newEvidence[field];

    if (JSON.stringify(oldValue) !== JSON.stringify(newValue)) {
      changes.push({
        field,
        previousValue: oldValue,
        newValue: newValue,
      });
    }
  }

  return changes;
}
