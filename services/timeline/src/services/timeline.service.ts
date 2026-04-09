import { Injectable, Logger } from "@nestjs/common";

import { EventService } from "./event.service";
import {
  TimelineEvent,
  EventPrecision,
  EventType,
} from "../entities/timeline-event.entity";
import {
  EventLink,
  LinkTargetType,
  LinkRelationship,
} from "../entities/event-link.entity";
import {
  CreateEventDto,
  CreateEventFromEvidenceDto,
  BulkCreateEventsDto,
} from "../dto/create-event.dto";
import { UpdateEventDto, BulkUpdateEventsDto } from "../dto/update-event.dto";
import {
  TimelineQueryDto,
  DateRangeQueryDto,
  CreateLinkDto,
  LinkQueryDto,
  PaginatedResponse,
} from "../dto/timeline-query.dto";
import {
  TimelineExportDto,
  TimelineExportResult,
  ExportFormat,
  JsonExportData,
  CSV_FIELD_HEADERS,
  DEFAULT_CSV_FIELDS,
} from "../dto/timeline-export.dto";

/**
 * TimelineService
 *
 * Core service for timeline operations including:
 * - Event management
 * - Timeline queries
 * - Export functionality
 */
@Injectable()
export class TimelineService {
  private readonly logger = new Logger(TimelineService.name);

  constructor(private readonly eventService: EventService) {}

  /**
   * Create a new timeline event
   */
  async createEvent(
    dto: CreateEventDto,
    userId: string,
  ): Promise<TimelineEvent> {
    return this.eventService.createEvent(dto, userId);
  }

  /**
   * Create event from evidence
   */
  async createEventFromEvidence(
    dto: CreateEventFromEvidenceDto,
    userId: string,
    evidenceMetadata?: {
      title?: string;
      description?: string;
      createdAt?: string;
      type?: string;
      location?: string;
    },
  ): Promise<TimelineEvent> {
    return this.eventService.createEventFromEvidence(
      dto,
      userId,
      evidenceMetadata,
    );
  }

  /**
   * Bulk create events
   */
  async bulkCreateEvents(
    dto: BulkCreateEventsDto,
    userId: string,
  ): Promise<TimelineEvent[]> {
    return this.eventService.bulkCreateEvents(dto, userId);
  }

  /**
   * Get event by ID
   */
  async getEvent(id: string): Promise<TimelineEvent> {
    return this.eventService.getEventById(id);
  }

  /**
   * Query timeline events with filtering and pagination
   */
  async queryTimeline(
    dto: TimelineQueryDto,
  ): Promise<PaginatedResponse<TimelineEvent>> {
    const db = this.eventService.getDatabase();
    const conditions: string[] = ["case_id = ?"];
    const params: unknown[] = [dto.caseId];

    // Build query conditions
    if (dto.eventTypes && dto.eventTypes.length > 0) {
      const placeholders = dto.eventTypes.map(() => "?").join(", ");
      conditions.push(`event_type IN (${placeholders})`);
      params.push(...dto.eventTypes);
    }

    if (dto.precisions && dto.precisions.length > 0) {
      const placeholders = dto.precisions.map(() => "?").join(", ");
      conditions.push(`precision IN (${placeholders})`);
      params.push(...dto.precisions);
    }

    if (dto.minConfidence !== undefined) {
      conditions.push("confidence >= ?");
      params.push(dto.minConfidence);
    }

    if (dto.maxConfidence !== undefined) {
      conditions.push("confidence <= ?");
      params.push(dto.maxConfidence);
    }

    if (dto.participantId) {
      conditions.push("participants LIKE ?");
      params.push(`%"${dto.participantId}"%`);
    }

    if (dto.evidenceId) {
      conditions.push("evidence_ids LIKE ?");
      params.push(`%"${dto.evidenceId}"%`);
    }

    if (dto.location) {
      conditions.push("location LIKE ?");
      params.push(`%${dto.location}%`);
    }

    if (dto.source) {
      conditions.push("source LIKE ?");
      params.push(`%${dto.source}%`);
    }

    if (dto.search) {
      conditions.push("(title LIKE ? OR description LIKE ?)");
      params.push(`%${dto.search}%`, `%${dto.search}%`);
    }

    const whereClause = conditions.join(" AND ");
    const sortColumn = this.mapSortField(dto.sortBy);
    const sortOrder = dto.sortOrder.toUpperCase();
    const offset = (dto.page - 1) * dto.limit;

    // Get total count
    const countStmt = db.prepare(
      `SELECT COUNT(*) as count FROM timeline_events WHERE ${whereClause}`,
    );
    const countResult = countStmt.get(...params) as { count: number };
    const total = countResult.count;

    // Get paginated results
    const stmt = db.prepare(`
      SELECT * FROM timeline_events
      WHERE ${whereClause}
      ORDER BY ${sortColumn} ${sortOrder}
      LIMIT ? OFFSET ?
    `);
    const rows = stmt.all(...params, dto.limit, offset) as Array<{
      id: string;
      case_id: string;
      title: string;
      description: string;
      occurred_at: string;
      precision: string;
      event_type: string;
      location: string | null;
      participants: string;
      evidence_ids: string;
      confidence: number;
      source: string;
      created_at: string;
      updated_at: string;
      created_by: string;
      updated_by: string;
    }>;

    const events = rows.map((row) => ({
      id: row.id,
      caseId: row.case_id,
      title: row.title,
      description: row.description,
      occurredAt: row.occurred_at,
      precision: row.precision as EventPrecision,
      eventType: row.event_type as EventType,
      location: row.location,
      participants: JSON.parse(row.participants) as string[],
      evidenceIds: JSON.parse(row.evidence_ids) as string[],
      confidence: row.confidence,
      source: row.source,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      createdBy: row.created_by,
      updatedBy: row.updated_by,
    }));

    const totalPages = Math.ceil(total / dto.limit);

    return {
      data: events,
      pagination: {
        page: dto.page,
        limit: dto.limit,
        total,
        totalPages,
        hasNext: dto.page < totalPages,
        hasPrevious: dto.page > 1,
      },
    };
  }

  /**
   * Get events in a date range
   */
  async getEventsInRange(dto: DateRangeQueryDto): Promise<TimelineEvent[]> {
    const db = this.eventService.getDatabase();
    const conditions: string[] = [
      "case_id = ?",
      "occurred_at >= ?",
      "occurred_at <= ?",
    ];
    const params: unknown[] = [dto.caseId, dto.startDate, dto.endDate];

    if (dto.eventTypes && dto.eventTypes.length > 0) {
      const placeholders = dto.eventTypes.map(() => "?").join(", ");
      conditions.push(`event_type IN (${placeholders})`);
      params.push(...dto.eventTypes);
    }

    // Include approximate events if requested
    if (!dto.includeApproximate) {
      conditions.push("precision != 'APPROXIMATE'");
    }

    const whereClause = conditions.join(" AND ");
    const sortOrder = dto.sortOrder.toUpperCase();

    const stmt = db.prepare(`
      SELECT * FROM timeline_events
      WHERE ${whereClause}
      ORDER BY occurred_at ${sortOrder}
    `);
    const rows = stmt.all(...params) as Array<{
      id: string;
      case_id: string;
      title: string;
      description: string;
      occurred_at: string;
      precision: string;
      event_type: string;
      location: string | null;
      participants: string;
      evidence_ids: string;
      confidence: number;
      source: string;
      created_at: string;
      updated_at: string;
      created_by: string;
      updated_by: string;
    }>;

    return rows.map((row) => ({
      id: row.id,
      caseId: row.case_id,
      title: row.title,
      description: row.description,
      occurredAt: row.occurred_at,
      precision: row.precision as EventPrecision,
      eventType: row.event_type as EventType,
      location: row.location,
      participants: JSON.parse(row.participants) as string[],
      evidenceIds: JSON.parse(row.evidence_ids) as string[],
      confidence: row.confidence,
      source: row.source,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      createdBy: row.created_by,
      updatedBy: row.updated_by,
    }));
  }

  /**
   * Get all events for a case
   */
  async getTimelineForCase(
    caseId: string,
    options?: { sortOrder?: "asc" | "desc" },
  ): Promise<TimelineEvent[]> {
    const result = await this.eventService.getEventsByCase(caseId, {
      sortBy: "occurredAt",
      sortOrder: options?.sortOrder ?? "asc",
      limit: 10000, // Get all events
    });
    return result.data;
  }

  /**
   * Update an event
   */
  async updateEvent(
    id: string,
    dto: UpdateEventDto,
    userId: string,
  ): Promise<TimelineEvent> {
    return this.eventService.updateEvent(id, dto, userId);
  }

  /**
   * Bulk update events
   */
  async bulkUpdateEvents(
    dto: BulkUpdateEventsDto,
    userId: string,
  ): Promise<TimelineEvent[]> {
    return this.eventService.bulkUpdateEvents(dto, userId);
  }

  /**
   * Delete an event
   */
  async deleteEvent(id: string): Promise<void> {
    return this.eventService.deleteEvent(id);
  }

  /**
   * Create a link between an event and another entity
   */
  async linkEvent(
    eventId: string,
    dto: CreateLinkDto,
    userId: string,
  ): Promise<EventLink> {
    return this.eventService.createEventLink(eventId, dto, userId);
  }

  /**
   * Get links for an event
   */
  async getEventLinks(eventId: string): Promise<EventLink[]> {
    return this.eventService.getEventLinks(eventId);
  }

  /**
   * Query event links
   */
  async queryLinks(dto: LinkQueryDto): Promise<EventLink[]> {
    if (dto.targetType && dto.targetId) {
      return this.eventService.getLinksByTarget(dto.targetType, dto.targetId);
    }
    if (dto.eventId) {
      return this.eventService.getEventLinks(dto.eventId);
    }
    return [];
  }

  /**
   * Delete an event link
   */
  async deleteEventLink(linkId: string): Promise<void> {
    return this.eventService.deleteEventLink(linkId);
  }

  /**
   * Export timeline to various formats
   */
  async exportTimeline(dto: TimelineExportDto): Promise<TimelineExportResult> {
    // Get events
    const events = await this.getFilteredEventsForExport(dto);

    // Get links if requested
    const linksMap = new Map<string, EventLink[]>();
    if (dto.includeLinks) {
      for (const event of events) {
        const links = await this.eventService.getEventLinks(event.id);
        linksMap.set(event.id, links);
      }
    }

    const exportedAt = new Date().toISOString();

    switch (dto.format) {
      case ExportFormat.JSON:
        return this.exportToJson(dto, events, linksMap, exportedAt);
      case ExportFormat.CSV:
        return this.exportToCsv(dto, events, exportedAt);
      case ExportFormat.JSONL:
        return this.exportToJsonl(dto, events, linksMap, exportedAt);
      default:
        return this.exportToJson(dto, events, linksMap, exportedAt);
    }
  }

  /**
   * Get filtered events for export
   */
  private async getFilteredEventsForExport(
    dto: TimelineExportDto,
  ): Promise<TimelineEvent[]> {
    const db = this.eventService.getDatabase();
    const conditions: string[] = ["case_id = ?"];
    const params: unknown[] = [dto.caseId];

    if (dto.startDate) {
      conditions.push("occurred_at >= ?");
      params.push(dto.startDate);
    }

    if (dto.endDate) {
      conditions.push("occurred_at <= ?");
      params.push(dto.endDate);
    }

    if (dto.eventTypes && dto.eventTypes.length > 0) {
      const placeholders = dto.eventTypes.map(() => "?").join(", ");
      conditions.push(`event_type IN (${placeholders})`);
      params.push(...dto.eventTypes);
    }

    const whereClause = conditions.join(" AND ");

    const stmt = db.prepare(`
      SELECT * FROM timeline_events
      WHERE ${whereClause}
      ORDER BY occurred_at ASC
    `);
    const rows = stmt.all(...params) as Array<{
      id: string;
      case_id: string;
      title: string;
      description: string;
      occurred_at: string;
      precision: string;
      event_type: string;
      location: string | null;
      participants: string;
      evidence_ids: string;
      confidence: number;
      source: string;
      created_at: string;
      updated_at: string;
      created_by: string;
      updated_by: string;
    }>;

    return rows.map((row) => ({
      id: row.id,
      caseId: row.case_id,
      title: row.title,
      description: row.description,
      occurredAt: row.occurred_at,
      precision: row.precision as EventPrecision,
      eventType: row.event_type as EventType,
      location: row.location,
      participants: JSON.parse(row.participants) as string[],
      evidenceIds: JSON.parse(row.evidence_ids) as string[],
      confidence: row.confidence,
      source: row.source,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      createdBy: row.created_by,
      updatedBy: row.updated_by,
    }));
  }

  /**
   * Export to JSON format
   */
  private exportToJson(
    dto: TimelineExportDto,
    events: TimelineEvent[],
    linksMap: Map<string, EventLink[]>,
    exportedAt: string,
  ): TimelineExportResult {
    const exportData: JsonExportData = {
      metadata: {
        caseId: dto.caseId,
        exportedAt,
        eventCount: events.length,
        ...(dto.startDate && dto.endDate
          ? { dateRange: { start: dto.startDate, end: dto.endDate } }
          : {}),
        ...(dto.eventTypes ? { eventTypes: dto.eventTypes } : {}),
      },
      events: events.map((event) => ({
        id: event.id,
        title: event.title,
        description: event.description,
        occurredAt: event.occurredAt,
        precision: event.precision,
        eventType: event.eventType,
        location: event.location,
        participants: event.participants,
        evidenceIds: event.evidenceIds,
        confidence: event.confidence,
        source: event.source,
        createdAt: event.createdAt,
        updatedAt: event.updatedAt,
        ...(dto.includeLinks && linksMap.has(event.id)
          ? {
              links: linksMap.get(event.id)!.map((link) => ({
                id: link.id,
                targetType: link.targetType,
                targetId: link.targetId,
                relationship: link.relationship,
                notes: link.notes,
                confidence: link.confidence,
              })),
            }
          : {}),
      })),
    };

    // Add analysis if requested
    if (dto.includeAnalysis && events.length > 0) {
      const eventsByType: Record<string, number> = {};
      let totalConfidence = 0;
      let earliest = events[0].occurredAt;
      let latest = events[0].occurredAt;

      for (const event of events) {
        eventsByType[event.eventType] =
          (eventsByType[event.eventType] || 0) + 1;
        totalConfidence += event.confidence;
        if (event.occurredAt < earliest) earliest = event.occurredAt;
        if (event.occurredAt > latest) latest = event.occurredAt;
      }

      const durationDays = Math.ceil(
        (new Date(latest).getTime() - new Date(earliest).getTime()) /
          (1000 * 60 * 60 * 24),
      );

      exportData.analysis = {
        totalEvents: events.length,
        eventsByType,
        averageConfidence: Math.round(totalConfidence / events.length),
        dateSpan: {
          earliest,
          latest,
          durationDays,
        },
        gaps: [], // Gaps can be computed separately
      };
    }

    return {
      format: ExportFormat.JSON,
      caseId: dto.caseId,
      eventCount: events.length,
      exportedAt,
      ...(dto.startDate && dto.endDate
        ? { dateRange: { start: dto.startDate, end: dto.endDate } }
        : {}),
      data: JSON.stringify(exportData, null, 2),
      mimeType: "application/json",
      filename: `timeline-${dto.caseId}-${exportedAt.split("T")[0]}.json`,
    };
  }

  /**
   * Export to CSV format
   */
  private exportToCsv(
    dto: TimelineExportDto,
    events: TimelineEvent[],
    exportedAt: string,
  ): TimelineExportResult {
    const fields = dto.csvFields ?? [...DEFAULT_CSV_FIELDS];
    const headers = fields.map((f) => CSV_FIELD_HEADERS[f] || f);

    const rows: string[] = [headers.join(",")];

    for (const event of events) {
      const values = fields.map((field) => {
        const value = this.getEventFieldValue(event, field);
        return this.escapeCsvValue(value);
      });
      rows.push(values.join(","));
    }

    return {
      format: ExportFormat.CSV,
      caseId: dto.caseId,
      eventCount: events.length,
      exportedAt,
      ...(dto.startDate && dto.endDate
        ? { dateRange: { start: dto.startDate, end: dto.endDate } }
        : {}),
      data: rows.join("\n"),
      mimeType: "text/csv",
      filename: `timeline-${dto.caseId}-${exportedAt.split("T")[0]}.csv`,
    };
  }

  /**
   * Export to JSONL format (one JSON object per line)
   */
  private exportToJsonl(
    dto: TimelineExportDto,
    events: TimelineEvent[],
    linksMap: Map<string, EventLink[]>,
    exportedAt: string,
  ): TimelineExportResult {
    const lines: string[] = [];

    for (const event of events) {
      const obj = {
        id: event.id,
        title: event.title,
        description: event.description,
        occurredAt: event.occurredAt,
        precision: event.precision,
        eventType: event.eventType,
        location: event.location,
        participants: event.participants,
        evidenceIds: event.evidenceIds,
        confidence: event.confidence,
        source: event.source,
        createdAt: event.createdAt,
        updatedAt: event.updatedAt,
        ...(dto.includeLinks && linksMap.has(event.id)
          ? {
              links: linksMap.get(event.id)!.map((link) => ({
                id: link.id,
                targetType: link.targetType,
                targetId: link.targetId,
                relationship: link.relationship,
                notes: link.notes,
                confidence: link.confidence,
              })),
            }
          : {}),
      };
      lines.push(JSON.stringify(obj));
    }

    return {
      format: ExportFormat.JSONL,
      caseId: dto.caseId,
      eventCount: events.length,
      exportedAt,
      ...(dto.startDate && dto.endDate
        ? { dateRange: { start: dto.startDate, end: dto.endDate } }
        : {}),
      data: lines.join("\n"),
      mimeType: "application/x-ndjson",
      filename: `timeline-${dto.caseId}-${exportedAt.split("T")[0]}.jsonl`,
    };
  }

  /**
   * Get event field value for CSV export
   */
  private getEventFieldValue(event: TimelineEvent, field: string): string {
    switch (field) {
      case "id":
        return event.id;
      case "title":
        return event.title;
      case "description":
        return event.description;
      case "occurredAt":
        return event.occurredAt;
      case "precision":
        return event.precision;
      case "eventType":
        return event.eventType;
      case "location":
        return event.location ?? "";
      case "participants":
        return event.participants.join(";");
      case "evidenceIds":
        return event.evidenceIds.join(";");
      case "confidence":
        return event.confidence.toString();
      case "source":
        return event.source;
      case "createdAt":
        return event.createdAt;
      case "updatedAt":
        return event.updatedAt;
      default:
        return "";
    }
  }

  /**
   * Escape CSV value
   */
  private escapeCsvValue(value: string): string {
    if (value.includes(",") || value.includes('"') || value.includes("\n")) {
      return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
  }

  /**
   * Map sort field to database column
   */
  private mapSortField(field: string): string {
    const mapping: Record<string, string> = {
      occurredAt: "occurred_at",
      createdAt: "created_at",
      updatedAt: "updated_at",
      confidence: "confidence",
      title: "title",
    };
    return mapping[field] ?? "occurred_at";
  }
}
