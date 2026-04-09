/**
 * Chain of Custody DTO
 *
 * Data transfer objects for chain of custody operations.
 */

import { z } from "zod";
import {
  CustodyActionSchema,
  CustodyEvent,
} from "../entities/custody-event.entity";

/**
 * Schema for recording a custody event
 */
export const RecordCustodyEventSchema = z.object({
  evidenceId: z.string().uuid({ message: "Evidence ID must be a valid UUID" }),
  action: CustodyActionSchema,
  reason: z
    .string()
    .max(2000, "Reason must be 2000 characters or less")
    .optional(),
  notes: z
    .string()
    .max(5000, "Notes must be 5000 characters or less")
    .optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export type RecordCustodyEvent = z.infer<typeof RecordCustodyEventSchema>;

/**
 * Context for custody event recording
 */
export interface CustodyEventContext {
  actorId: string;
  actorName: string;
  actorRole?: string;
  ipAddress?: string;
  userAgent?: string;
  sessionId?: string;
}

/**
 * Schema for custody chain query filters
 */
export const CustodyChainFilterSchema = z.object({
  evidenceId: z.string().uuid(),
  actorId: z.string().uuid().optional(),
  actions: z.array(CustodyActionSchema).optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  limit: z.number().int().positive().max(1000).default(100),
  offset: z.number().int().nonnegative().default(0),
});

export type CustodyChainFilter = z.infer<typeof CustodyChainFilterSchema>;

/**
 * Full custody chain response
 */
export interface CustodyChainResponse {
  evidenceId: string;
  evidenceTitle: string;
  currentHash: string;
  integrityVerified: boolean;
  lastVerifiedAt: string | null;
  chain: CustodyEvent[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}

/**
 * Custody event summary for reports
 */
export interface CustodyEventSummary {
  totalEvents: number;
  byAction: Record<string, number>;
  byActor: Record<
    string,
    {
      actorId: string;
      actorName: string;
      eventCount: number;
    }
  >;
  firstEvent: {
    timestamp: string;
    action: string;
    actorName: string;
  } | null;
  lastEvent: {
    timestamp: string;
    action: string;
    actorName: string;
  } | null;
  integrityBreaches: number;
}

/**
 * Schema for custody transfer request
 */
export const CustodyTransferSchema = z.object({
  evidenceId: z.string().uuid({ message: "Evidence ID must be a valid UUID" }),
  toUserId: z.string().uuid({ message: "Target user ID must be a valid UUID" }),
  toUserName: z.string().max(200),
  toUserRole: z.string().max(100).optional(),
  reason: z.string().max(2000).optional(),
  notes: z.string().max(5000).optional(),
});

export type CustodyTransfer = z.infer<typeof CustodyTransferSchema>;

/**
 * Schema for evidence export request (triggers custody event)
 */
export const EvidenceExportSchema = z.object({
  evidenceId: z.string().uuid({ message: "Evidence ID must be a valid UUID" }),
  format: z.enum(["ORIGINAL", "PDF", "ZIP", "JSON"]).default("ORIGINAL"),
  includeMetadata: z.boolean().default(true),
  includeCustodyChain: z.boolean().default(true),
  reason: z.string().max(2000).optional(),
});

export type EvidenceExport = z.infer<typeof EvidenceExportSchema>;

/**
 * Integrity verification result
 */
export interface IntegrityVerificationResult {
  evidenceId: string;
  verified: boolean;
  expectedHash: string;
  actualHash: string | null;
  fileExists: boolean;
  filePath: string | null;
  verifiedAt: string;
  details: {
    hashAlgorithm: string;
    fileSize: number | null;
    lastModified: string | null;
  };
  errors: string[];
}

/**
 * Batch integrity verification result
 */
export interface BatchIntegrityResult {
  totalChecked: number;
  verified: number;
  failed: number;
  missing: number;
  results: IntegrityVerificationResult[];
  completedAt: string;
}

/**
 * Validate and parse custody event input
 */
export function parseRecordCustodyEvent(input: unknown): RecordCustodyEvent {
  return RecordCustodyEventSchema.parse(input);
}

/**
 * Validate and parse custody chain filter
 */
export function parseCustodyChainFilter(input: unknown): CustodyChainFilter {
  return CustodyChainFilterSchema.parse(input);
}

/**
 * Build custody chain WHERE clause
 */
export function buildCustodyChainWhereClause(filter: CustodyChainFilter): {
  sql: string;
  params: unknown[];
} {
  const conditions: string[] = ["evidence_id = ?"];
  const params: unknown[] = [filter.evidenceId];

  if (filter.actorId) {
    conditions.push("actor_id = ?");
    params.push(filter.actorId);
  }

  if (filter.actions && filter.actions.length > 0) {
    const placeholders = filter.actions.map(() => "?").join(", ");
    conditions.push(`action IN (${placeholders})`);
    params.push(...filter.actions);
  }

  if (filter.startDate) {
    conditions.push("timestamp >= ?");
    params.push(filter.startDate);
  }

  if (filter.endDate) {
    conditions.push("timestamp <= ?");
    params.push(filter.endDate);
  }

  return {
    sql: `WHERE ${conditions.join(" AND ")}`,
    params,
  };
}
