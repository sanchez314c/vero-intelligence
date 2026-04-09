/**
 * Event Link Entity
 *
 * Represents a link between a timeline event and another entity
 * (evidence, person, location, etc.) in the investigation graph.
 */

/**
 * Type of entity being linked to the event
 */
export enum LinkTargetType {
  /** Link to evidence item */
  EVIDENCE = "EVIDENCE",
  /** Link to person entity */
  PERSON = "PERSON",
  /** Link to location entity */
  LOCATION = "LOCATION",
  /** Link to organization entity */
  ORGANIZATION = "ORGANIZATION",
  /** Link to document entity */
  DOCUMENT = "DOCUMENT",
  /** Link to another timeline event */
  EVENT = "EVENT",
  /** Link to graph node */
  GRAPH_NODE = "GRAPH_NODE",
}

/**
 * Relationship type describing how the entity relates to the event
 */
export enum LinkRelationship {
  /** Entity was the subject of the event */
  SUBJECT = "SUBJECT",
  /** Entity participated in the event */
  PARTICIPANT = "PARTICIPANT",
  /** Entity witnessed the event */
  WITNESS = "WITNESS",
  /** Entity was the location of the event */
  LOCATION = "LOCATION",
  /** Entity provides evidence of the event */
  EVIDENCE = "EVIDENCE",
  /** Entity is referenced by the event */
  REFERENCE = "REFERENCE",
  /** Entity caused the event */
  CAUSE = "CAUSE",
  /** Entity was affected by the event */
  EFFECT = "EFFECT",
  /** General association */
  RELATED = "RELATED",
}

/**
 * Event Link Entity
 */
export interface EventLink {
  /** Unique identifier (UUID) */
  id: string;

  /** ID of the timeline event */
  eventId: string;

  /** Type of the target entity */
  targetType: LinkTargetType;

  /** ID of the target entity */
  targetId: string;

  /** Relationship between event and target */
  relationship: LinkRelationship;

  /** Additional notes about the link */
  notes: string | null;

  /** Confidence in the link (0-100) */
  confidence: number;

  /** ISO8601 timestamp of creation */
  createdAt: string;

  /** User who created the link */
  createdBy: string;
}

/**
 * Database row representation for SQLite storage
 */
export interface EventLinkRow {
  id: string;
  event_id: string;
  target_type: string;
  target_id: string;
  relationship: string;
  notes: string | null;
  confidence: number;
  created_at: string;
  created_by: string;
}

/**
 * Convert database row to entity
 */
export function rowToEventLink(row: EventLinkRow): EventLink {
  return {
    id: row.id,
    eventId: row.event_id,
    targetType: row.target_type as LinkTargetType,
    targetId: row.target_id,
    relationship: row.relationship as LinkRelationship,
    notes: row.notes,
    confidence: row.confidence,
    createdAt: row.created_at,
    createdBy: row.created_by,
  };
}

/**
 * Convert entity to database row
 */
export function eventLinkToRow(link: EventLink): EventLinkRow {
  return {
    id: link.id,
    event_id: link.eventId,
    target_type: link.targetType,
    target_id: link.targetId,
    relationship: link.relationship,
    notes: link.notes,
    confidence: link.confidence,
    created_at: link.createdAt,
    created_by: link.createdBy,
  };
}
