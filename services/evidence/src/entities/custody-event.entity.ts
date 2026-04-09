/**
 * Custody Event Entity
 *
 * Represents chain of custody events for evidence tracking.
 * Each event records an action taken on evidence with full audit trail.
 */

import { z } from "zod";

/**
 * Chain of custody action types
 */
export const CustodyAction = {
  CREATED: "CREATED",
  VIEWED: "VIEWED",
  DOWNLOADED: "DOWNLOADED",
  MODIFIED: "MODIFIED",
  EXPORTED: "EXPORTED",
  SHARED: "SHARED",
  DELETED: "DELETED",
  RESTORED: "RESTORED",
  TRANSFERRED: "TRANSFERRED",
  VERIFIED: "VERIFIED",
  TAGGED: "TAGGED",
  LINKED: "LINKED",
  UNLINKED: "UNLINKED",
  ARCHIVED: "ARCHIVED",
  QUARANTINED: "QUARANTINED",
} as const;

export type CustodyAction = (typeof CustodyAction)[keyof typeof CustodyAction];

export const CustodyActionSchema = z.enum([
  "CREATED",
  "VIEWED",
  "DOWNLOADED",
  "MODIFIED",
  "EXPORTED",
  "SHARED",
  "DELETED",
  "RESTORED",
  "TRANSFERRED",
  "VERIFIED",
  "TAGGED",
  "LINKED",
  "UNLINKED",
  "ARCHIVED",
  "QUARANTINED",
]);

/**
 * Previous and new state tracking for modifications
 */
export const StateChangeSchema = z.object({
  field: z.string(),
  previousValue: z.unknown().optional(),
  newValue: z.unknown().optional(),
});

export type StateChange = z.infer<typeof StateChangeSchema>;

/**
 * Chain of custody event schema
 */
export const CustodyEventSchema = z.object({
  id: z.string().uuid(),
  evidenceId: z.string().uuid(),
  actorId: z.string().uuid(),
  actorName: z.string().max(200),
  actorRole: z.string().max(100).optional(),
  action: CustodyActionSchema,
  reason: z.string().max(2000).optional(),
  notes: z.string().max(5000).optional(),
  previousState: z.array(StateChangeSchema).optional(),
  newState: z.array(StateChangeSchema).optional(),
  previousHash: z.string().optional(),
  currentHash: z.string(),
  hashVerified: z.boolean().default(true),
  ipAddress: z.string().max(45).optional(),
  userAgent: z.string().max(500).optional(),
  sessionId: z.string().uuid().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
  timestamp: z.string().datetime(),
});

export type CustodyEvent = z.infer<typeof CustodyEventSchema>;

/**
 * SQL table definition for custody events
 */
export const CUSTODY_EVENT_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS custody_events (
  id TEXT PRIMARY KEY NOT NULL,
  evidence_id TEXT NOT NULL,
  actor_id TEXT NOT NULL,
  actor_name TEXT NOT NULL,
  actor_role TEXT,
  action TEXT NOT NULL CHECK (action IN ('CREATED', 'VIEWED', 'DOWNLOADED', 'MODIFIED', 'EXPORTED', 'SHARED', 'DELETED', 'RESTORED', 'TRANSFERRED', 'VERIFIED', 'TAGGED', 'LINKED', 'UNLINKED', 'ARCHIVED', 'QUARANTINED')),
  reason TEXT,
  notes TEXT,
  previous_state TEXT,
  new_state TEXT,
  previous_hash TEXT,
  current_hash TEXT NOT NULL,
  hash_verified INTEGER NOT NULL DEFAULT 1,
  ip_address TEXT,
  user_agent TEXT,
  session_id TEXT,
  metadata TEXT,
  timestamp TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (evidence_id) REFERENCES evidence(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_custody_events_evidence_id ON custody_events(evidence_id);
CREATE INDEX IF NOT EXISTS idx_custody_events_actor_id ON custody_events(actor_id);
CREATE INDEX IF NOT EXISTS idx_custody_events_action ON custody_events(action);
CREATE INDEX IF NOT EXISTS idx_custody_events_timestamp ON custody_events(timestamp);
CREATE INDEX IF NOT EXISTS idx_custody_events_current_hash ON custody_events(current_hash);
`;

/**
 * Map database row to CustodyEvent entity
 */
export function mapRowToCustodyEvent(
  row: Record<string, unknown>,
): CustodyEvent {
  return CustodyEventSchema.parse({
    id: row["id"],
    evidenceId: row["evidence_id"],
    actorId: row["actor_id"],
    actorName: row["actor_name"],
    actorRole: row["actor_role"] ?? undefined,
    action: row["action"],
    reason: row["reason"] ?? undefined,
    notes: row["notes"] ?? undefined,
    previousState: row["previous_state"]
      ? JSON.parse(row["previous_state"] as string)
      : undefined,
    newState: row["new_state"]
      ? JSON.parse(row["new_state"] as string)
      : undefined,
    previousHash: row["previous_hash"] ?? undefined,
    currentHash: row["current_hash"],
    hashVerified: Boolean(row["hash_verified"]),
    ipAddress: row["ip_address"] ?? undefined,
    userAgent: row["user_agent"] ?? undefined,
    sessionId: row["session_id"] ?? undefined,
    metadata: row["metadata"]
      ? JSON.parse(row["metadata"] as string)
      : undefined,
    timestamp: row["timestamp"],
  });
}

/**
 * Map CustodyEvent entity to database row
 */
export function mapCustodyEventToRow(
  event: Partial<CustodyEvent>,
): Record<string, unknown> {
  const row: Record<string, unknown> = {};

  if (event.id !== undefined) row["id"] = event.id;
  if (event.evidenceId !== undefined) row["evidence_id"] = event.evidenceId;
  if (event.actorId !== undefined) row["actor_id"] = event.actorId;
  if (event.actorName !== undefined) row["actor_name"] = event.actorName;
  if (event.actorRole !== undefined)
    row["actor_role"] = event.actorRole ?? null;
  if (event.action !== undefined) row["action"] = event.action;
  if (event.reason !== undefined) row["reason"] = event.reason ?? null;
  if (event.notes !== undefined) row["notes"] = event.notes ?? null;
  if (event.previousState !== undefined)
    row["previous_state"] = event.previousState
      ? JSON.stringify(event.previousState)
      : null;
  if (event.newState !== undefined)
    row["new_state"] = event.newState ? JSON.stringify(event.newState) : null;
  if (event.previousHash !== undefined)
    row["previous_hash"] = event.previousHash ?? null;
  if (event.currentHash !== undefined) row["current_hash"] = event.currentHash;
  if (event.hashVerified !== undefined)
    row["hash_verified"] = event.hashVerified ? 1 : 0;
  if (event.ipAddress !== undefined)
    row["ip_address"] = event.ipAddress ?? null;
  if (event.userAgent !== undefined)
    row["user_agent"] = event.userAgent ?? null;
  if (event.sessionId !== undefined)
    row["session_id"] = event.sessionId ?? null;
  if (event.metadata !== undefined)
    row["metadata"] = event.metadata ? JSON.stringify(event.metadata) : null;
  if (event.timestamp !== undefined) row["timestamp"] = event.timestamp;

  return row;
}

/**
 * Evidence with full custody chain for detailed views
 */
export interface EvidenceWithCustody {
  id: string;
  custodyChain: CustodyEvent[];
  integrityVerified: boolean;
  lastVerifiedAt: string | null;
}
