/**
 * Timeline Event Entity
 *
 * Represents events on a case timeline with variable precision
 * and links to evidence and entities.
 */

import { z } from "zod";

export const TIME_PRECISIONS = [
  "exact",
  "day",
  "month",
  "year",
  "approximate",
] as const;
export type TimePrecision = (typeof TIME_PRECISIONS)[number];

export const TimePrecisionSchema = z.enum(TIME_PRECISIONS);

export const TimelineEventSchema = z.object({
  id: z.string().uuid(),
  caseId: z.string().uuid(),
  title: z.string().min(1).max(500),
  description: z.string().nullable(),
  eventDate: z.coerce.date(),
  precision: TimePrecisionSchema,
  linkedEvidenceIds: z.array(z.string().uuid()),
  linkedEntityIds: z.array(z.string().uuid()),
  createdById: z.string().uuid(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export type TimelineEvent = z.infer<typeof TimelineEventSchema>;

export const CreateTimelineEventSchema = TimelineEventSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  id: z.string().uuid().optional(),
  description: z.string().nullable().optional().default(null),
  precision: TimePrecisionSchema.optional().default("exact"),
  linkedEvidenceIds: z.array(z.string().uuid()).optional().default([]),
  linkedEntityIds: z.array(z.string().uuid()).optional().default([]),
});

export type CreateTimelineEvent = z.infer<typeof CreateTimelineEventSchema>;

export const UpdateTimelineEventSchema = TimelineEventSchema.partial().omit({
  id: true,
  caseId: true,
  createdAt: true,
  createdById: true,
});

export type UpdateTimelineEvent = z.infer<typeof UpdateTimelineEventSchema>;

/**
 * SQL table definition for timeline_events
 */
export const TIMELINE_EVENT_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS timeline_events (
  id TEXT PRIMARY KEY NOT NULL,
  case_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  event_date TEXT NOT NULL,
  precision TEXT NOT NULL DEFAULT 'exact' CHECK (precision IN ('exact', 'day', 'month', 'year', 'approximate')),
  linked_evidence_ids TEXT NOT NULL DEFAULT '[]',
  linked_entity_ids TEXT NOT NULL DEFAULT '[]',
  created_by_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by_id) REFERENCES users(id) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_timeline_events_case_id ON timeline_events(case_id);
CREATE INDEX IF NOT EXISTS idx_timeline_events_event_date ON timeline_events(event_date);
CREATE INDEX IF NOT EXISTS idx_timeline_events_created_by_id ON timeline_events(created_by_id);
`;

/**
 * Map database row to TimelineEvent entity
 */
export function mapRowToTimelineEvent(
  row: Record<string, unknown>,
): TimelineEvent {
  return TimelineEventSchema.parse({
    id: row["id"],
    caseId: row["case_id"],
    title: row["title"],
    description: row["description"],
    eventDate: row["event_date"],
    precision: row["precision"],
    linkedEvidenceIds: row["linked_evidence_ids"]
      ? JSON.parse(row["linked_evidence_ids"] as string)
      : [],
    linkedEntityIds: row["linked_entity_ids"]
      ? JSON.parse(row["linked_entity_ids"] as string)
      : [],
    createdById: row["created_by_id"],
    createdAt: row["created_at"],
    updatedAt: row["updated_at"],
  });
}

/**
 * Map TimelineEvent entity to database row
 */
export function mapTimelineEventToRow(
  event: Partial<TimelineEvent>,
): Record<string, unknown> {
  const row: Record<string, unknown> = {};

  if (event.id !== undefined) row["id"] = event.id;
  if (event.caseId !== undefined) row["case_id"] = event.caseId;
  if (event.title !== undefined) row["title"] = event.title;
  if (event.description !== undefined) row["description"] = event.description;
  if (event.eventDate !== undefined)
    row["event_date"] = event.eventDate.toISOString();
  if (event.precision !== undefined) row["precision"] = event.precision;
  if (event.linkedEvidenceIds !== undefined)
    row["linked_evidence_ids"] = JSON.stringify(event.linkedEvidenceIds);
  if (event.linkedEntityIds !== undefined)
    row["linked_entity_ids"] = JSON.stringify(event.linkedEntityIds);
  if (event.createdById !== undefined) row["created_by_id"] = event.createdById;
  if (event.createdAt !== undefined)
    row["created_at"] = event.createdAt.toISOString();
  if (event.updatedAt !== undefined)
    row["updated_at"] = event.updatedAt.toISOString();

  return row;
}

/**
 * Format event date based on precision
 */
export function formatEventDate(event: TimelineEvent): string {
  const date = event.eventDate;

  switch (event.precision) {
    case "exact":
      return date.toISOString();
    case "day":
      return date.toISOString().split("T")[0] ?? date.toISOString();
    case "month":
      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    case "year":
      return String(date.getFullYear());
    case "approximate":
      return `~${date.toISOString().split("T")[0] ?? date.toISOString()}`;
    default:
      return date.toISOString();
  }
}
