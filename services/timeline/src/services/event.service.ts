import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from "@nestjs/common";
import Database from "better-sqlite3";
import { v4 as uuidv4 } from "uuid";

import {
  TimelineEvent,
  TimelineEventRow,
  rowToTimelineEvent,
  EventPrecision,
  EventType,
} from "../entities/timeline-event.entity";
import {
  EventLink,
  EventLinkRow,
  rowToEventLink,
  LinkTargetType,
  LinkRelationship,
} from "../entities/event-link.entity";
import {
  CreateEventDto,
  CreateEventFromEvidenceDto,
  BulkCreateEventsDto,
} from "../dto/create-event.dto";
import { UpdateEventDto, BulkUpdateEventsDto } from "../dto/update-event.dto";
import { CreateLinkDto, PaginatedResponse } from "../dto/timeline-query.dto";

/**
 * EventService
 *
 * Handles CRUD operations for timeline events and event links.
 * Uses embedded SQLite for persistent storage.
 */
@Injectable()
export class EventService {
  private readonly logger = new Logger(EventService.name);
  private db: Database.Database;
  private initialized = false;

  constructor() {
    this.initializeDatabase();
  }

  /**
   * Initialize SQLite database and create tables
   */
  private initializeDatabase(): void {
    if (this.initialized) return;

    const dbPath = process.env["TIMELINE_DB_PATH"] || ":memory:";
    this.db = new Database(dbPath);

    // Enable WAL mode for better concurrent access
    this.db.pragma("journal_mode = WAL");

    // Create timeline_events table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS timeline_events (
        id TEXT PRIMARY KEY,
        case_id TEXT NOT NULL,
        title TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        occurred_at TEXT NOT NULL,
        precision TEXT NOT NULL DEFAULT 'EXACT',
        event_type TEXT NOT NULL DEFAULT 'OTHER',
        location TEXT,
        participants TEXT NOT NULL DEFAULT '[]',
        evidence_ids TEXT NOT NULL DEFAULT '[]',
        confidence INTEGER NOT NULL DEFAULT 100,
        source TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        created_by TEXT NOT NULL,
        updated_by TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_timeline_events_case_id ON timeline_events(case_id);
      CREATE INDEX IF NOT EXISTS idx_timeline_events_occurred_at ON timeline_events(occurred_at);
      CREATE INDEX IF NOT EXISTS idx_timeline_events_event_type ON timeline_events(event_type);
      CREATE INDEX IF NOT EXISTS idx_timeline_events_case_occurred ON timeline_events(case_id, occurred_at);
    `);

    // Create event_links table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS event_links (
        id TEXT PRIMARY KEY,
        event_id TEXT NOT NULL,
        target_type TEXT NOT NULL,
        target_id TEXT NOT NULL,
        relationship TEXT NOT NULL DEFAULT 'RELATED',
        notes TEXT,
        confidence INTEGER NOT NULL DEFAULT 100,
        created_at TEXT NOT NULL,
        created_by TEXT NOT NULL,
        FOREIGN KEY (event_id) REFERENCES timeline_events(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_event_links_event_id ON event_links(event_id);
      CREATE INDEX IF NOT EXISTS idx_event_links_target ON event_links(target_type, target_id);
    `);

    this.initialized = true;
    this.logger.log("Timeline database initialized");
  }

  /**
   * Create a new timeline event
   */
  async createEvent(
    dto: CreateEventDto,
    userId: string,
  ): Promise<TimelineEvent> {
    const now = new Date().toISOString();
    const event: TimelineEvent = {
      id: uuidv4(),
      caseId: dto.caseId,
      title: dto.title,
      description: dto.description ?? "",
      occurredAt: dto.occurredAt,
      precision: dto.precision ?? EventPrecision.EXACT,
      eventType: dto.eventType ?? EventType.OTHER,
      location: dto.location ?? null,
      participants: dto.participants ?? [],
      evidenceIds: dto.evidenceIds ?? [],
      confidence: dto.confidence ?? 100,
      source: dto.source,
      createdAt: now,
      updatedAt: now,
      createdBy: userId,
      updatedBy: userId,
    };

    const stmt = this.db.prepare(`
      INSERT INTO timeline_events (
        id, case_id, title, description, occurred_at, precision, event_type,
        location, participants, evidence_ids, confidence, source,
        created_at, updated_at, created_by, updated_by
      ) VALUES (
        @id, @case_id, @title, @description, @occurred_at, @precision, @event_type,
        @location, @participants, @evidence_ids, @confidence, @source,
        @created_at, @updated_at, @created_by, @updated_by
      )
    `);

    stmt.run({
      id: event.id,
      case_id: event.caseId,
      title: event.title,
      description: event.description,
      occurred_at: event.occurredAt,
      precision: event.precision,
      event_type: event.eventType,
      location: event.location,
      participants: JSON.stringify(event.participants),
      evidence_ids: JSON.stringify(event.evidenceIds),
      confidence: event.confidence,
      source: event.source,
      created_at: event.createdAt,
      updated_at: event.updatedAt,
      created_by: event.createdBy,
      updated_by: event.updatedBy,
    });

    this.logger.log(`Created event ${event.id} for case ${event.caseId}`);
    return event;
  }

  /**
   * Create event from evidence (auto-generate fields)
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
    const eventType = this.inferEventTypeFromEvidence(evidenceMetadata?.type);
    const precision = this.inferPrecisionFromEvidence(
      evidenceMetadata?.createdAt,
    );

    const createDto: CreateEventDto = {
      caseId: dto.caseId,
      title:
        dto.overrides?.title ??
        evidenceMetadata?.title ??
        `Evidence: ${dto.evidenceId}`,
      description:
        dto.overrides?.description ?? evidenceMetadata?.description ?? "",
      occurredAt:
        dto.overrides?.occurredAt ??
        evidenceMetadata?.createdAt ??
        new Date().toISOString(),
      precision: dto.overrides?.precision ?? precision,
      eventType: dto.overrides?.eventType ?? eventType,
      location: dto.overrides?.location ?? evidenceMetadata?.location ?? null,
      participants: dto.overrides?.participants ?? [],
      evidenceIds: [dto.evidenceId],
      confidence: dto.overrides?.confidence ?? 80,
      source: dto.overrides?.source ?? `Evidence import: ${dto.evidenceId}`,
    };

    return this.createEvent(createDto, userId);
  }

  /**
   * Bulk create events
   */
  async bulkCreateEvents(
    dto: BulkCreateEventsDto,
    userId: string,
  ): Promise<TimelineEvent[]> {
    const events: TimelineEvent[] = [];

    const transaction = this.db.transaction(() => {
      for (const eventDto of dto.events) {
        const event = this.createEventSync(eventDto, userId);
        events.push(event);
      }
    });

    transaction();
    this.logger.log(`Bulk created ${events.length} events`);
    return events;
  }

  /**
   * Synchronous event creation for transactions
   */
  private createEventSync(dto: CreateEventDto, userId: string): TimelineEvent {
    const now = new Date().toISOString();
    const event: TimelineEvent = {
      id: uuidv4(),
      caseId: dto.caseId,
      title: dto.title,
      description: dto.description ?? "",
      occurredAt: dto.occurredAt,
      precision: dto.precision ?? EventPrecision.EXACT,
      eventType: dto.eventType ?? EventType.OTHER,
      location: dto.location ?? null,
      participants: dto.participants ?? [],
      evidenceIds: dto.evidenceIds ?? [],
      confidence: dto.confidence ?? 100,
      source: dto.source,
      createdAt: now,
      updatedAt: now,
      createdBy: userId,
      updatedBy: userId,
    };

    const stmt = this.db.prepare(`
      INSERT INTO timeline_events (
        id, case_id, title, description, occurred_at, precision, event_type,
        location, participants, evidence_ids, confidence, source,
        created_at, updated_at, created_by, updated_by
      ) VALUES (
        @id, @case_id, @title, @description, @occurred_at, @precision, @event_type,
        @location, @participants, @evidence_ids, @confidence, @source,
        @created_at, @updated_at, @created_by, @updated_by
      )
    `);

    stmt.run({
      id: event.id,
      case_id: event.caseId,
      title: event.title,
      description: event.description,
      occurred_at: event.occurredAt,
      precision: event.precision,
      event_type: event.eventType,
      location: event.location,
      participants: JSON.stringify(event.participants),
      evidence_ids: JSON.stringify(event.evidenceIds),
      confidence: event.confidence,
      source: event.source,
      created_at: event.createdAt,
      updated_at: event.updatedAt,
      created_by: event.createdBy,
      updated_by: event.updatedBy,
    });

    return event;
  }

  /**
   * Get event by ID
   */
  async getEventById(id: string): Promise<TimelineEvent> {
    const stmt = this.db.prepare("SELECT * FROM timeline_events WHERE id = ?");
    const row = stmt.get(id) as TimelineEventRow | undefined;

    if (!row) {
      throw new NotFoundException(`Event with ID ${id} not found`);
    }

    return rowToTimelineEvent(row);
  }

  /**
   * Get all events for a case
   */
  async getEventsByCase(
    caseId: string,
    options?: {
      sortBy?: string;
      sortOrder?: "asc" | "desc";
      page?: number;
      limit?: number;
    },
  ): Promise<PaginatedResponse<TimelineEvent>> {
    const sortBy = options?.sortBy ?? "occurred_at";
    const sortOrder = options?.sortOrder ?? "asc";
    const page = options?.page ?? 1;
    const limit = options?.limit ?? 50;
    const offset = (page - 1) * limit;

    // Map sort fields to database columns
    const sortColumn = this.mapSortField(sortBy);

    // Get total count
    const countStmt = this.db.prepare(
      "SELECT COUNT(*) as count FROM timeline_events WHERE case_id = ?",
    );
    const countResult = countStmt.get(caseId) as { count: number };
    const total = countResult.count;

    // Get paginated results
    const stmt = this.db.prepare(`
      SELECT * FROM timeline_events
      WHERE case_id = ?
      ORDER BY ${sortColumn} ${sortOrder.toUpperCase()}
      LIMIT ? OFFSET ?
    `);
    const rows = stmt.all(caseId, limit, offset) as TimelineEventRow[];

    const events = rows.map(rowToTimelineEvent);
    const totalPages = Math.ceil(total / limit);

    return {
      data: events,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrevious: page > 1,
      },
    };
  }

  /**
   * Update an event
   */
  async updateEvent(
    id: string,
    dto: UpdateEventDto,
    userId: string,
  ): Promise<TimelineEvent> {
    const existing = await this.getEventById(id);
    const now = new Date().toISOString();

    // Build update fields
    const updates: string[] = [];
    const params: Record<string, unknown> = { id };

    if (dto.title !== undefined) {
      updates.push("title = @title");
      params["title"] = dto.title;
    }
    if (dto.description !== undefined) {
      updates.push("description = @description");
      params["description"] = dto.description;
    }
    if (dto.occurredAt !== undefined) {
      updates.push("occurred_at = @occurred_at");
      params["occurred_at"] = dto.occurredAt;
    }
    if (dto.precision !== undefined) {
      updates.push("precision = @precision");
      params["precision"] = dto.precision;
    }
    if (dto.eventType !== undefined) {
      updates.push("event_type = @event_type");
      params["event_type"] = dto.eventType;
    }
    if (dto.location !== undefined) {
      updates.push("location = @location");
      params["location"] = dto.location;
    }
    if (dto.participants !== undefined) {
      updates.push("participants = @participants");
      params["participants"] = JSON.stringify(dto.participants);
    }
    if (dto.evidenceIds !== undefined) {
      updates.push("evidence_ids = @evidence_ids");
      params["evidence_ids"] = JSON.stringify(dto.evidenceIds);
    }
    if (dto.confidence !== undefined) {
      updates.push("confidence = @confidence");
      params["confidence"] = dto.confidence;
    }
    if (dto.source !== undefined) {
      updates.push("source = @source");
      params["source"] = dto.source;
    }

    if (updates.length === 0) {
      return existing;
    }

    updates.push("updated_at = @updated_at");
    params["updated_at"] = now;
    updates.push("updated_by = @updated_by");
    params["updated_by"] = userId;

    const stmt = this.db.prepare(`
      UPDATE timeline_events
      SET ${updates.join(", ")}
      WHERE id = @id
    `);

    stmt.run(params);
    this.logger.log(`Updated event ${id}`);

    return this.getEventById(id);
  }

  /**
   * Bulk update events
   */
  async bulkUpdateEvents(
    dto: BulkUpdateEventsDto,
    userId: string,
  ): Promise<TimelineEvent[]> {
    const events: TimelineEvent[] = [];

    const transaction = this.db.transaction(() => {
      for (const update of dto.updates) {
        const event = this.updateEventSync(update.id, update.data, userId);
        events.push(event);
      }
    });

    transaction();
    this.logger.log(`Bulk updated ${events.length} events`);
    return events;
  }

  /**
   * Synchronous update for transactions
   */
  private updateEventSync(
    id: string,
    dto: UpdateEventDto,
    userId: string,
  ): TimelineEvent {
    const stmt = this.db.prepare("SELECT * FROM timeline_events WHERE id = ?");
    const row = stmt.get(id) as TimelineEventRow | undefined;

    if (!row) {
      throw new NotFoundException(`Event with ID ${id} not found`);
    }

    const now = new Date().toISOString();
    const updates: string[] = [];
    const params: Record<string, unknown> = { id };

    if (dto.title !== undefined) {
      updates.push("title = @title");
      params["title"] = dto.title;
    }
    if (dto.description !== undefined) {
      updates.push("description = @description");
      params["description"] = dto.description;
    }
    if (dto.occurredAt !== undefined) {
      updates.push("occurred_at = @occurred_at");
      params["occurred_at"] = dto.occurredAt;
    }
    if (dto.precision !== undefined) {
      updates.push("precision = @precision");
      params["precision"] = dto.precision;
    }
    if (dto.eventType !== undefined) {
      updates.push("event_type = @event_type");
      params["event_type"] = dto.eventType;
    }
    if (dto.location !== undefined) {
      updates.push("location = @location");
      params["location"] = dto.location;
    }
    if (dto.participants !== undefined) {
      updates.push("participants = @participants");
      params["participants"] = JSON.stringify(dto.participants);
    }
    if (dto.evidenceIds !== undefined) {
      updates.push("evidence_ids = @evidence_ids");
      params["evidence_ids"] = JSON.stringify(dto.evidenceIds);
    }
    if (dto.confidence !== undefined) {
      updates.push("confidence = @confidence");
      params["confidence"] = dto.confidence;
    }
    if (dto.source !== undefined) {
      updates.push("source = @source");
      params["source"] = dto.source;
    }

    if (updates.length > 0) {
      updates.push("updated_at = @updated_at");
      params["updated_at"] = now;
      updates.push("updated_by = @updated_by");
      params["updated_by"] = userId;

      const updateStmt = this.db.prepare(`
        UPDATE timeline_events
        SET ${updates.join(", ")}
        WHERE id = @id
      `);
      updateStmt.run(params);
    }

    return rowToTimelineEvent(
      this.db
        .prepare("SELECT * FROM timeline_events WHERE id = ?")
        .get(id) as TimelineEventRow,
    );
  }

  /**
   * Delete an event
   */
  async deleteEvent(id: string): Promise<void> {
    await this.getEventById(id); // Verify exists

    const stmt = this.db.prepare("DELETE FROM timeline_events WHERE id = ?");
    stmt.run(id);

    this.logger.log(`Deleted event ${id}`);
  }

  /**
   * Create a link between an event and another entity
   */
  async createEventLink(
    eventId: string,
    dto: CreateLinkDto,
    userId: string,
  ): Promise<EventLink> {
    await this.getEventById(eventId); // Verify event exists

    const now = new Date().toISOString();
    const link: EventLink = {
      id: uuidv4(),
      eventId,
      targetType: dto.targetType,
      targetId: dto.targetId,
      relationship: dto.relationship ?? LinkRelationship.RELATED,
      notes: dto.notes ?? null,
      confidence: dto.confidence ?? 100,
      createdAt: now,
      createdBy: userId,
    };

    const stmt = this.db.prepare(`
      INSERT INTO event_links (
        id, event_id, target_type, target_id, relationship, notes, confidence, created_at, created_by
      ) VALUES (
        @id, @event_id, @target_type, @target_id, @relationship, @notes, @confidence, @created_at, @created_by
      )
    `);

    stmt.run({
      id: link.id,
      event_id: link.eventId,
      target_type: link.targetType,
      target_id: link.targetId,
      relationship: link.relationship,
      notes: link.notes,
      confidence: link.confidence,
      created_at: link.createdAt,
      created_by: link.createdBy,
    });

    this.logger.log(`Created link ${link.id} for event ${eventId}`);
    return link;
  }

  /**
   * Get links for an event
   */
  async getEventLinks(eventId: string): Promise<EventLink[]> {
    const stmt = this.db.prepare(
      "SELECT * FROM event_links WHERE event_id = ?",
    );
    const rows = stmt.all(eventId) as EventLinkRow[];
    return rows.map(rowToEventLink);
  }

  /**
   * Get links by target
   */
  async getLinksByTarget(
    targetType: LinkTargetType,
    targetId: string,
  ): Promise<EventLink[]> {
    const stmt = this.db.prepare(
      "SELECT * FROM event_links WHERE target_type = ? AND target_id = ?",
    );
    const rows = stmt.all(targetType, targetId) as EventLinkRow[];
    return rows.map(rowToEventLink);
  }

  /**
   * Delete an event link
   */
  async deleteEventLink(linkId: string): Promise<void> {
    const stmt = this.db.prepare("SELECT * FROM event_links WHERE id = ?");
    const row = stmt.get(linkId);

    if (!row) {
      throw new NotFoundException(`Link with ID ${linkId} not found`);
    }

    const deleteStmt = this.db.prepare("DELETE FROM event_links WHERE id = ?");
    deleteStmt.run(linkId);

    this.logger.log(`Deleted link ${linkId}`);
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

  /**
   * Infer event type from evidence type
   */
  private inferEventTypeFromEvidence(evidenceType?: string): EventType {
    if (!evidenceType) return EventType.OTHER;

    const typeMap: Record<string, EventType> = {
      email: EventType.COMMUNICATION,
      document: EventType.DOCUMENT_CREATED,
      photo: EventType.OTHER,
      video: EventType.OTHER,
      audio: EventType.COMMUNICATION,
      message: EventType.COMMUNICATION,
      transaction: EventType.TRANSACTION,
      receipt: EventType.TRANSACTION,
      invoice: EventType.TRANSACTION,
      meeting: EventType.MEETING,
      call: EventType.COMMUNICATION,
      travel: EventType.TRAVEL,
      flight: EventType.TRAVEL,
      incident: EventType.INCIDENT,
      report: EventType.INCIDENT,
    };

    const lowerType = evidenceType.toLowerCase();
    for (const [key, value] of Object.entries(typeMap)) {
      if (lowerType.includes(key)) {
        return value;
      }
    }

    return EventType.OTHER;
  }

  /**
   * Infer precision from evidence timestamp
   */
  private inferPrecisionFromEvidence(timestamp?: string): EventPrecision {
    if (!timestamp) return EventPrecision.APPROXIMATE;

    const date = new Date(timestamp);
    if (isNaN(date.getTime())) return EventPrecision.APPROXIMATE;

    // Check if time component is midnight (likely day-only precision)
    if (
      date.getUTCHours() === 0 &&
      date.getUTCMinutes() === 0 &&
      date.getUTCSeconds() === 0
    ) {
      return EventPrecision.DAY;
    }

    return EventPrecision.EXACT;
  }

  /**
   * Get raw database for advanced queries
   */
  getDatabase(): Database.Database {
    return this.db;
  }

  /**
   * Close database connection
   */
  close(): void {
    if (this.db) {
      this.db.close();
      this.initialized = false;
    }
  }
}
