import { z } from "zod";
import { EventPrecision, EventType } from "../entities/timeline-event.entity";
import {
  LinkTargetType,
  LinkRelationship,
} from "../entities/event-link.entity";

/**
 * Schema for querying timeline events
 */
export const TimelineQuerySchema = z.object({
  /** Case ID to query events for */
  caseId: z.string().uuid("Invalid case ID format"),

  /** Filter by event types */
  eventTypes: z.array(z.nativeEnum(EventType)).optional(),

  /** Filter by precision levels */
  precisions: z.array(z.nativeEnum(EventPrecision)).optional(),

  /** Minimum confidence score */
  minConfidence: z.number().int().min(0).max(100).optional(),

  /** Maximum confidence score */
  maxConfidence: z.number().int().min(0).max(100).optional(),

  /** Filter by participant ID */
  participantId: z.string().optional(),

  /** Filter by evidence ID */
  evidenceId: z.string().uuid("Invalid evidence ID format").optional(),

  /** Filter by location (partial match) */
  location: z.string().optional(),

  /** Filter by source (partial match) */
  source: z.string().optional(),

  /** Search in title and description */
  search: z.string().optional(),

  /** Sort field */
  sortBy: z
    .enum(["occurredAt", "createdAt", "updatedAt", "confidence", "title"])
    .default("occurredAt"),

  /** Sort direction */
  sortOrder: z.enum(["asc", "desc"]).default("asc"),

  /** Pagination: page number (1-based) */
  page: z.number().int().min(1).default(1),

  /** Pagination: items per page */
  limit: z.number().int().min(1).max(500).default(50),
});

export type TimelineQueryDto = z.infer<typeof TimelineQuerySchema>;

/**
 * Schema for querying events in a date range
 */
export const DateRangeQuerySchema = z
  .object({
    /** Case ID to query events for */
    caseId: z.string().uuid("Invalid case ID format"),

    /** Start of date range (ISO8601) */
    startDate: z.string().refine(
      (val) => {
        const date = new Date(val);
        return !isNaN(date.getTime());
      },
      { message: "Invalid start date format" },
    ),

    /** End of date range (ISO8601) */
    endDate: z.string().refine(
      (val) => {
        const date = new Date(val);
        return !isNaN(date.getTime());
      },
      { message: "Invalid end date format" },
    ),

    /** Filter by event types */
    eventTypes: z.array(z.nativeEnum(EventType)).optional(),

    /** Include events with approximate times that might fall in range */
    includeApproximate: z.boolean().default(true),

    /** Sort direction */
    sortOrder: z.enum(["asc", "desc"]).default("asc"),
  })
  .refine((data) => new Date(data.startDate) <= new Date(data.endDate), {
    message: "Start date must be before or equal to end date",
    path: ["startDate"],
  });

export type DateRangeQueryDto = z.infer<typeof DateRangeQuerySchema>;

/**
 * Schema for link creation
 */
export const CreateLinkSchema = z.object({
  /** Type of the target entity */
  targetType: z.nativeEnum(LinkTargetType),

  /** ID of the target entity */
  targetId: z.string().min(1, "Target ID is required"),

  /** Relationship between event and target */
  relationship: z
    .nativeEnum(LinkRelationship)
    .default(LinkRelationship.RELATED),

  /** Additional notes about the link */
  notes: z.string().max(1000, "Notes too long").nullable().optional(),

  /** Confidence in the link (0-100) */
  confidence: z.number().int().min(0).max(100).default(100),
});

export type CreateLinkDto = z.infer<typeof CreateLinkSchema>;

/**
 * Schema for querying event links
 */
export const LinkQuerySchema = z.object({
  /** Event ID to query links for */
  eventId: z.string().uuid("Invalid event ID format").optional(),

  /** Filter by target type */
  targetType: z.nativeEnum(LinkTargetType).optional(),

  /** Filter by target ID */
  targetId: z.string().optional(),

  /** Filter by relationship type */
  relationship: z.nativeEnum(LinkRelationship).optional(),

  /** Minimum confidence score */
  minConfidence: z.number().int().min(0).max(100).optional(),
});

export type LinkQueryDto = z.infer<typeof LinkQuerySchema>;

/**
 * Paginated response wrapper
 */
export interface PaginatedResponse<T> {
  /** Data items */
  data: T[];

  /** Pagination metadata */
  pagination: {
    /** Current page (1-based) */
    page: number;

    /** Items per page */
    limit: number;

    /** Total items matching query */
    total: number;

    /** Total pages */
    totalPages: number;

    /** Has next page */
    hasNext: boolean;

    /** Has previous page */
    hasPrevious: boolean;
  };
}
