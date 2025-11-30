/**
 * Timeline Types
 * Type definitions for timeline visualization and event management
 */

import type { NodeType } from "@vero/core";

/**
 * Timeline event type enumeration
 */
export const TimelineEventType = {
  EVIDENCE: "EVIDENCE",
  HYPOTHESIS: "HYPOTHESIS",
  COMMUNICATION: "COMMUNICATION",
  TRANSACTION: "TRANSACTION",
  TRAVEL: "TRAVEL",
  MEETING: "MEETING",
  DOCUMENT: "DOCUMENT",
  INCIDENT: "INCIDENT",
  OBSERVATION: "OBSERVATION",
  OTHER: "OTHER",
} as const;

export type TimelineEventType =
  (typeof TimelineEventType)[keyof typeof TimelineEventType];

/**
 * Timeline event severity/importance
 */
export const EventImportance = {
  CRITICAL: "CRITICAL",
  HIGH: "HIGH",
  MEDIUM: "MEDIUM",
  LOW: "LOW",
  INFO: "INFO",
} as const;

export type EventImportance =
  (typeof EventImportance)[keyof typeof EventImportance];

/**
 * Timeline zoom level
 */
export const ZoomLevel = {
  HOUR: "HOUR",
  DAY: "DAY",
  WEEK: "WEEK",
  MONTH: "MONTH",
  YEAR: "YEAR",
} as const;

export type ZoomLevel = (typeof ZoomLevel)[keyof typeof ZoomLevel];

/**
 * Event type color mapping
 */
export const EVENT_COLORS: Record<TimelineEventType, string> = {
  EVIDENCE: "#6b7280",
  HYPOTHESIS: "#8b5cf6",
  COMMUNICATION: "#3b82f6",
  TRANSACTION: "#22c55e",
  TRAVEL: "#f97316",
  MEETING: "#06b6d4",
  DOCUMENT: "#64748b",
  INCIDENT: "#ef4444",
  OBSERVATION: "#eab308",
  OTHER: "#a1a1aa",
} as const;

/**
 * Event type icon mapping
 */
export const EVENT_ICONS: Record<TimelineEventType, string> = {
  EVIDENCE: "file-text",
  HYPOTHESIS: "lightbulb",
  COMMUNICATION: "message-circle",
  TRANSACTION: "dollar-sign",
  TRAVEL: "plane",
  MEETING: "users",
  DOCUMENT: "file",
  INCIDENT: "alert-triangle",
  OBSERVATION: "eye",
  OTHER: "circle",
} as const;

/**
 * Entity reference within a timeline event
 */
export interface TimelineEntityRef {
  id: string;
  type: NodeType;
  label: string;
}

/**
 * Timeline event data structure
 */
export interface TimelineEvent {
  id: string;
  caseId: string;
  title: string;
  description?: string;
  type: TimelineEventType;
  importance: EventImportance;
  timestamp: Date;
  endTimestamp?: Date;
  location?: string;
  entities: TimelineEntityRef[];
  evidenceIds: string[];
  hypothesisIds: string[];
  tags: string[];
  metadata: Record<string, unknown>;
  isVerified: boolean;
  confidence: number;
  source?: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Timeline event creation payload
 */
export interface TimelineEventCreate {
  caseId: string;
  title: string;
  description?: string;
  type: TimelineEventType;
  importance?: EventImportance;
  timestamp: Date;
  endTimestamp?: Date;
  location?: string;
  entityIds?: string[];
  evidenceIds?: string[];
  hypothesisIds?: string[];
  tags?: string[];
  metadata?: Record<string, unknown>;
  isVerified?: boolean;
  confidence?: number;
  source?: string;
}

/**
 * Timeline event update payload
 */
export interface TimelineEventUpdate {
  title?: string;
  description?: string;
  type?: TimelineEventType;
  importance?: EventImportance;
  timestamp?: Date;
  endTimestamp?: Date;
  location?: string;
  entityIds?: string[];
  evidenceIds?: string[];
  hypothesisIds?: string[];
  tags?: string[];
  metadata?: Record<string, unknown>;
  isVerified?: boolean;
  confidence?: number;
  source?: string;
}

/**
 * Timeline filter options
 */
export interface TimelineFilters {
  eventTypes: TimelineEventType[];
  importance: EventImportance[];
  startDate?: Date;
  endDate?: Date;
  entityIds: string[];
  searchQuery: string;
  showUnverified: boolean;
}

/**
 * Default timeline filters
 */
export const DEFAULT_TIMELINE_FILTERS: TimelineFilters = {
  eventTypes: Object.values(TimelineEventType),
  importance: Object.values(EventImportance),
  entityIds: [],
  searchQuery: "",
  showUnverified: true,
};

/**
 * Timeline viewport state
 */
export interface TimelineViewport {
  startDate: Date;
  endDate: Date;
  zoomLevel: ZoomLevel;
  centerDate: Date;
}

/**
 * Timeline selection state
 */
export interface TimelineSelection {
  selectedEventId: string | null;
  hoveredEventId: string | null;
  multiSelectedEventIds: Set<string>;
}

/**
 * Initial selection state
 */
export const INITIAL_TIMELINE_SELECTION: TimelineSelection = {
  selectedEventId: null,
  hoveredEventId: null,
  multiSelectedEventIds: new Set(),
};

/**
 * Zoom level duration in milliseconds
 */
export const ZOOM_DURATIONS: Record<ZoomLevel, number> = {
  HOUR: 60 * 60 * 1000,
  DAY: 24 * 60 * 60 * 1000,
  WEEK: 7 * 24 * 60 * 60 * 1000,
  MONTH: 30 * 24 * 60 * 60 * 1000,
  YEAR: 365 * 24 * 60 * 60 * 1000,
};

/**
 * API response types
 */
export interface TimelineApiResponse {
  data: TimelineEvent[];
  total: number;
  success: boolean;
  error?: string;
}

export interface TimelineEventResponse {
  data: TimelineEvent;
  success: boolean;
  error?: string;
}
