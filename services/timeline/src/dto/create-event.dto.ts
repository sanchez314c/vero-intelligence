import { z } from "zod";
import { EventPrecision, EventType } from "../entities/timeline-event.entity";

/**
 * Schema for creating a new timeline event
 */
export const CreateEventSchema = z.object({
  /** Case ID this event belongs to */
  caseId: z.string().uuid("Invalid case ID format"),

  /** Short descriptive title */
  title: z.string().min(1, "Title is required").max(255, "Title too long"),

  /** Detailed description of the event */
  description: z.string().max(10000, "Description too long").default(""),

  /** When the event occurred (ISO8601 format with timezone) */
  occurredAt: z.string().refine(
    (val) => {
      const date = new Date(val);
      return !isNaN(date.getTime());
    },
    { message: "Invalid ISO8601 date format" },
  ),

  /** How precisely the time is known */
  precision: z.nativeEnum(EventPrecision).default(EventPrecision.EXACT),

  /** Classification of the event */
  eventType: z.nativeEnum(EventType).default(EventType.OTHER),

  /** Location where the event occurred (optional) */
  location: z.string().max(500, "Location too long").nullable().optional(),

  /** List of participant identifiers */
  participants: z.array(z.string()).default([]),

  /** List of evidence IDs linked to this event */
  evidenceIds: z
    .array(z.string().uuid("Invalid evidence ID format"))
    .default([]),

  /** Confidence score (0-100) in the event's accuracy */
  confidence: z.number().int().min(0).max(100).default(100),

  /** Source of the event information */
  source: z.string().min(1, "Source is required").max(500, "Source too long"),
});

export type CreateEventDto = z.infer<typeof CreateEventSchema>;

/**
 * Schema for creating an event from evidence
 * Used when automatically generating events from evidence analysis
 */
export const CreateEventFromEvidenceSchema = z.object({
  /** Evidence ID to create event from */
  evidenceId: z.string().uuid("Invalid evidence ID format"),

  /** Case ID this event belongs to */
  caseId: z.string().uuid("Invalid case ID format"),

  /** Optional overrides for the generated event */
  overrides: z
    .object({
      title: z.string().min(1).max(255).optional(),
      description: z.string().max(10000).optional(),
      occurredAt: z.string().optional(),
      precision: z.nativeEnum(EventPrecision).optional(),
      eventType: z.nativeEnum(EventType).optional(),
      location: z.string().max(500).nullable().optional(),
      participants: z.array(z.string()).optional(),
      confidence: z.number().int().min(0).max(100).optional(),
      source: z.string().max(500).optional(),
    })
    .optional(),
});

export type CreateEventFromEvidenceDto = z.infer<
  typeof CreateEventFromEvidenceSchema
>;

/**
 * Schema for bulk event creation
 */
export const BulkCreateEventsSchema = z.object({
  events: z
    .array(CreateEventSchema)
    .min(1, "At least one event required")
    .max(100, "Maximum 100 events per batch"),
});

export type BulkCreateEventsDto = z.infer<typeof BulkCreateEventsSchema>;
