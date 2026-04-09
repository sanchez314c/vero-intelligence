import { z } from "zod";
import { EventType } from "../entities/timeline-event.entity";

/**
 * Supported export formats
 */
export enum ExportFormat {
  JSON = "json",
  CSV = "csv",
  JSONL = "jsonl",
}

/**
 * Schema for timeline export request
 */
export const TimelineExportSchema = z.object({
  /** Case ID to export timeline for */
  caseId: z.string().uuid("Invalid case ID format"),

  /** Export format */
  format: z.nativeEnum(ExportFormat).default(ExportFormat.JSON),

  /** Start of date range (ISO8601) - optional */
  startDate: z
    .string()
    .refine(
      (val) => {
        const date = new Date(val);
        return !isNaN(date.getTime());
      },
      { message: "Invalid start date format" },
    )
    .optional(),

  /** End of date range (ISO8601) - optional */
  endDate: z
    .string()
    .refine(
      (val) => {
        const date = new Date(val);
        return !isNaN(date.getTime());
      },
      { message: "Invalid end date format" },
    )
    .optional(),

  /** Filter by event types */
  eventTypes: z.array(z.nativeEnum(EventType)).optional(),

  /** Include event links in export */
  includeLinks: z.boolean().default(true),

  /** Include analysis metadata in export */
  includeAnalysis: z.boolean().default(false),

  /** Fields to include in CSV export */
  csvFields: z
    .array(
      z.enum([
        "id",
        "title",
        "description",
        "occurredAt",
        "precision",
        "eventType",
        "location",
        "participants",
        "evidenceIds",
        "confidence",
        "source",
        "createdAt",
        "updatedAt",
      ]),
    )
    .optional(),
});

export type TimelineExportDto = z.infer<typeof TimelineExportSchema>;

/**
 * Export result structure
 */
export interface TimelineExportResult {
  /** Export format used */
  format: ExportFormat;

  /** Case ID exported */
  caseId: string;

  /** Total events exported */
  eventCount: number;

  /** Export timestamp */
  exportedAt: string;

  /** Date range if filtered */
  dateRange?: {
    start: string;
    end: string;
  };

  /** Export data - type depends on format */
  data: string;

  /** MIME type for the export */
  mimeType: string;

  /** Suggested filename */
  filename: string;
}

/**
 * JSON export structure
 */
export interface JsonExportData {
  metadata: {
    caseId: string;
    exportedAt: string;
    eventCount: number;
    dateRange?: {
      start: string;
      end: string;
    };
    eventTypes?: string[];
  };
  events: Array<{
    id: string;
    title: string;
    description: string;
    occurredAt: string;
    precision: string;
    eventType: string;
    location: string | null;
    participants: string[];
    evidenceIds: string[];
    confidence: number;
    source: string;
    createdAt: string;
    updatedAt: string;
    links?: Array<{
      id: string;
      targetType: string;
      targetId: string;
      relationship: string;
      notes: string | null;
      confidence: number;
    }>;
  }>;
  analysis?: {
    totalEvents: number;
    eventsByType: Record<string, number>;
    averageConfidence: number;
    dateSpan: {
      earliest: string;
      latest: string;
      durationDays: number;
    };
    gaps: Array<{
      start: string;
      end: string;
      durationDays: number;
    }>;
  };
}

/**
 * CSV header mapping
 */
export const CSV_FIELD_HEADERS: Record<string, string> = {
  id: "Event ID",
  title: "Title",
  description: "Description",
  occurredAt: "Occurred At",
  precision: "Time Precision",
  eventType: "Event Type",
  location: "Location",
  participants: "Participants",
  evidenceIds: "Evidence IDs",
  confidence: "Confidence",
  source: "Source",
  createdAt: "Created At",
  updatedAt: "Updated At",
};

/**
 * Default CSV fields to export
 */
export const DEFAULT_CSV_FIELDS = [
  "id",
  "title",
  "description",
  "occurredAt",
  "precision",
  "eventType",
  "location",
  "confidence",
  "source",
] as const;
