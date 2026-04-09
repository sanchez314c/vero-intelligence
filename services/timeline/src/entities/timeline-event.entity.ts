/**
 * Timeline Event Entity
 *
 * Represents a single event on a case timeline with temporal precision,
 * classification, and linkage to evidence and entities.
 */

/**
 * Precision level for event timestamps.
 * Indicates how accurately the event time is known.
 */
export enum EventPrecision {
  /** Exact date and time known */
  EXACT = "EXACT",
  /** Only the day is known */
  DAY = "DAY",
  /** Only the week is known */
  WEEK = "WEEK",
  /** Only the month is known */
  MONTH = "MONTH",
  /** Only the year is known */
  YEAR = "YEAR",
  /** Time is approximate/estimated */
  APPROXIMATE = "APPROXIMATE",
}

/**
 * Classification of event types for filtering and analysis.
 */
export enum EventType {
  /** In-person or virtual meeting */
  MEETING = "MEETING",
  /** Email, phone, or other communication */
  COMMUNICATION = "COMMUNICATION",
  /** Financial or other transaction */
  TRANSACTION = "TRANSACTION",
  /** Physical movement or travel */
  TRAVEL = "TRAVEL",
  /** Document was created or modified */
  DOCUMENT_CREATED = "DOCUMENT_CREATED",
  /** Incident or accident occurred */
  INCIDENT = "INCIDENT",
  /** Unclassified event type */
  OTHER = "OTHER",
}

/**
 * Timeline Event Entity
 */
export interface TimelineEvent {
  /** Unique identifier (UUID) */
  id: string;

  /** Case this event belongs to */
  caseId: string;

  /** Short descriptive title */
  title: string;

  /** Detailed description of the event */
  description: string;

  /** When the event occurred (ISO8601 format with timezone) */
  occurredAt: string;

  /** How precisely the time is known */
  precision: EventPrecision;

  /** Classification of the event */
  eventType: EventType;

  /** Location where the event occurred (optional) */
  location: string | null;

  /** List of participant identifiers (person IDs from graph) */
  participants: string[];

  /** List of evidence IDs linked to this event */
  evidenceIds: string[];

  /** Confidence score (0-100) in the event's accuracy */
  confidence: number;

  /** Source of the event information */
  source: string;

  /** ISO8601 timestamp of creation */
  createdAt: string;

  /** ISO8601 timestamp of last update */
  updatedAt: string;

  /** User who created the event */
  createdBy: string;

  /** User who last updated the event */
  updatedBy: string;
}

/**
 * Database row representation for SQLite storage.
 * Arrays are stored as JSON strings.
 */
export interface TimelineEventRow {
  id: string;
  case_id: string;
  title: string;
  description: string;
  occurred_at: string;
  precision: string;
  event_type: string;
  location: string | null;
  participants: string; // JSON array
  evidence_ids: string; // JSON array
  confidence: number;
  source: string;
  created_at: string;
  updated_at: string;
  created_by: string;
  updated_by: string;
}

/**
 * Convert database row to entity
 */
export function rowToTimelineEvent(row: TimelineEventRow): TimelineEvent {
  return {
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
  };
}

/**
 * Convert entity to database row
 */
export function timelineEventToRow(event: TimelineEvent): TimelineEventRow {
  return {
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
  };
}
