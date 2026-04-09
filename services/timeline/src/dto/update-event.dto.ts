import { z } from "zod";
import { EventPrecision, EventType } from "../entities/timeline-event.entity";

/**
 * Schema for updating an existing timeline event.
 * All fields are optional - only provided fields will be updated.
 */
export const UpdateEventSchema = z.object({
  /** Short descriptive title */
  title: z
    .string()
    .min(1, "Title cannot be empty")
    .max(255, "Title too long")
    .optional(),

  /** Detailed description of the event */
  description: z.string().max(10000, "Description too long").optional(),

  /** When the event occurred (ISO8601 format with timezone) */
  occurredAt: z
    .string()
    .refine(
      (val) => {
        const date = new Date(val);
        return !isNaN(date.getTime());
      },
      { message: "Invalid ISO8601 date format" },
    )
    .optional(),

  /** How precisely the time is known */
  precision: z.nativeEnum(EventPrecision).optional(),

  /** Classification of the event */
  eventType: z.nativeEnum(EventType).optional(),

  /** Location where the event occurred */
  location: z.string().max(500, "Location too long").nullable().optional(),

  /** List of participant identifiers */
  participants: z.array(z.string()).optional(),

  /** List of evidence IDs linked to this event */
  evidenceIds: z
    .array(z.string().uuid("Invalid evidence ID format"))
    .optional(),

  /** Confidence score (0-100) in the event's accuracy */
  confidence: z.number().int().min(0).max(100).optional(),

  /** Source of the event information */
  source: z
    .string()
    .min(1, "Source cannot be empty")
    .max(500, "Source too long")
    .optional(),
});

export type UpdateEventDto = z.infer<typeof UpdateEventSchema>;

/**
 * Schema for updating event participants
 */
export const UpdateParticipantsSchema = z.object({
  /** Action to perform on participants */
  action: z.enum(["add", "remove", "replace"]),

  /** Participant IDs to add/remove/replace with */
  participants: z.array(z.string()).min(1, "At least one participant required"),
});

export type UpdateParticipantsDto = z.infer<typeof UpdateParticipantsSchema>;

/**
 * Schema for updating event evidence links
 */
export const UpdateEvidenceLinksSchema = z.object({
  /** Action to perform on evidence links */
  action: z.enum(["add", "remove", "replace"]),

  /** Evidence IDs to add/remove/replace with */
  evidenceIds: z
    .array(z.string().uuid("Invalid evidence ID format"))
    .min(1, "At least one evidence ID required"),
});

export type UpdateEvidenceLinksDto = z.infer<typeof UpdateEvidenceLinksSchema>;

/**
 * Schema for bulk updating events
 */
export const BulkUpdateEventsSchema = z.object({
  updates: z
    .array(
      z.object({
        /** Event ID to update */
        id: z.string().uuid("Invalid event ID format"),
        /** Fields to update */
        data: UpdateEventSchema,
      }),
    )
    .min(1, "At least one update required")
    .max(100, "Maximum 100 updates per batch"),
});

export type BulkUpdateEventsDto = z.infer<typeof BulkUpdateEventsSchema>;
