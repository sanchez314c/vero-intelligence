import { Injectable, Logger } from "@nestjs/common";

import { EventService } from "./event.service";
import { TimelineService } from "./timeline.service";
import {
  TimelineEvent,
  EventType,
  EventPrecision,
} from "../entities/timeline-event.entity";

/**
 * Time gap detected in timeline
 */
export interface TimelineGap {
  /** Start of the gap (last event before gap) */
  gapStart: string;
  /** End of the gap (first event after gap) */
  gapEnd: string;
  /** Duration of gap in days */
  durationDays: number;
  /** Events immediately before the gap */
  eventsBefore: string[];
  /** Events immediately after the gap */
  eventsAfter: string[];
  /** Severity: low (< 7 days), medium (7-30 days), high (> 30 days) */
  severity: "low" | "medium" | "high";
}

/**
 * Activity cluster in timeline
 */
export interface ActivityCluster {
  /** Start of the cluster period */
  periodStart: string;
  /** End of the cluster period */
  periodEnd: string;
  /** Number of events in the cluster */
  eventCount: number;
  /** Average events per day in this cluster */
  eventsPerDay: number;
  /** Event types present in the cluster */
  eventTypes: EventType[];
  /** Event IDs in this cluster */
  eventIds: string[];
  /** Whether this cluster is anomalous (significantly higher activity than average) */
  isAnomalous: boolean;
}

/**
 * Temporal pattern detected in timeline
 */
export interface TemporalPattern {
  /** Type of pattern detected */
  patternType:
    | "recurring"
    | "burst"
    | "decline"
    | "gap_pattern"
    | "time_of_day";
  /** Description of the pattern */
  description: string;
  /** Confidence in the pattern (0-100) */
  confidence: number;
  /** Events involved in the pattern */
  eventIds: string[];
  /** Additional pattern-specific data */
  metadata: Record<string, unknown>;
}

/**
 * Timeline density analysis result
 */
export interface DensityAnalysis {
  /** Overall average events per day */
  overallAverage: number;
  /** Time periods analyzed */
  periods: Array<{
    start: string;
    end: string;
    eventCount: number;
    eventsPerDay: number;
    relativeToAverage: number; // Multiplier compared to overall average
  }>;
  /** Highest density period */
  peakPeriod: {
    start: string;
    end: string;
    eventsPerDay: number;
  } | null;
  /** Lowest density period */
  lowestPeriod: {
    start: string;
    end: string;
    eventsPerDay: number;
  } | null;
}

/**
 * Overlapping events result
 */
export interface OverlappingEvents {
  /** First event */
  event1: TimelineEvent;
  /** Second event */
  event2: TimelineEvent;
  /** Time overlap in minutes (for same-time events) */
  overlapMinutes: number;
  /** Whether the same participants are involved */
  sameParticipants: boolean;
  /** Whether the same location is involved */
  sameLocation: boolean;
  /** Potential conflict score (0-100) */
  conflictScore: number;
}

/**
 * Complete timeline analysis result
 */
export interface TimelineAnalysisResult {
  /** Case ID analyzed */
  caseId: string;
  /** Analysis timestamp */
  analyzedAt: string;
  /** Total events analyzed */
  totalEvents: number;
  /** Timeline span */
  timelineSpan: {
    earliest: string;
    latest: string;
    durationDays: number;
  };
  /** Detected gaps */
  gaps: TimelineGap[];
  /** Activity clusters */
  clusters: ActivityCluster[];
  /** Temporal patterns */
  patterns: TemporalPattern[];
  /** Density analysis */
  density: DensityAnalysis;
  /** Overlapping events */
  overlaps: OverlappingEvents[];
  /** Summary statistics */
  statistics: {
    eventsByType: Record<string, number>;
    averageConfidence: number;
    eventsByPrecision: Record<string, number>;
    uniqueParticipants: number;
    uniqueLocations: number;
  };
}

/**
 * TimelineAnalysisService
 *
 * Provides advanced analysis capabilities for timelines:
 * - Gap detection
 * - Activity clustering
 * - Pattern recognition
 * - Density analysis
 * - Overlap detection
 */
@Injectable()
export class TimelineAnalysisService {
  private readonly logger = new Logger(TimelineAnalysisService.name);

  constructor(
    private readonly eventService: EventService,
    private readonly timelineService: TimelineService,
  ) {}

  /**
   * Perform complete timeline analysis
   */
  async analyzeTimeline(caseId: string): Promise<TimelineAnalysisResult> {
    const events = await this.timelineService.getTimelineForCase(caseId, {
      sortOrder: "asc",
    });

    if (events.length === 0) {
      return this.createEmptyAnalysis(caseId);
    }

    const analyzedAt = new Date().toISOString();
    const earliest = events[0].occurredAt;
    const latest = events[events.length - 1].occurredAt;
    const durationDays = this.calculateDurationDays(earliest, latest);

    const [gaps, clusters, patterns, density, overlaps, statistics] =
      await Promise.all([
        this.detectGaps(events),
        this.detectClusters(events),
        this.detectPatterns(events),
        this.analyzeDensity(events),
        this.findOverlappingEvents(events),
        this.calculateStatistics(events),
      ]);

    return {
      caseId,
      analyzedAt,
      totalEvents: events.length,
      timelineSpan: {
        earliest,
        latest,
        durationDays,
      },
      gaps,
      clusters,
      patterns,
      density,
      overlaps,
      statistics,
    };
  }

  /**
   * Detect gaps in the timeline
   */
  async detectGaps(
    events: TimelineEvent[],
    minGapDays = 7,
  ): Promise<TimelineGap[]> {
    if (events.length < 2) return [];

    const gaps: TimelineGap[] = [];
    const sortedEvents = [...events].sort(
      (a, b) =>
        new Date(a.occurredAt).getTime() - new Date(b.occurredAt).getTime(),
    );

    for (let i = 0; i < sortedEvents.length - 1; i++) {
      const current = sortedEvents[i];
      const next = sortedEvents[i + 1];

      const currentDate = new Date(current.occurredAt);
      const nextDate = new Date(next.occurredAt);
      const gapMs = nextDate.getTime() - currentDate.getTime();
      const gapDays = gapMs / (1000 * 60 * 60 * 24);

      if (gapDays >= minGapDays) {
        // Find events immediately before and after
        const eventsBefore = sortedEvents
          .slice(Math.max(0, i - 2), i + 1)
          .map((e) => e.id);
        const eventsAfter = sortedEvents
          .slice(i + 1, Math.min(sortedEvents.length, i + 4))
          .map((e) => e.id);

        gaps.push({
          gapStart: current.occurredAt,
          gapEnd: next.occurredAt,
          durationDays: Math.round(gapDays),
          eventsBefore,
          eventsAfter,
          severity: this.calculateGapSeverity(gapDays),
        });
      }
    }

    return gaps;
  }

  /**
   * Detect activity clusters in the timeline
   */
  async detectClusters(
    events: TimelineEvent[],
    windowDays = 7,
  ): Promise<ActivityCluster[]> {
    if (events.length < 3) return [];

    const clusters: ActivityCluster[] = [];
    const sortedEvents = [...events].sort(
      (a, b) =>
        new Date(a.occurredAt).getTime() - new Date(b.occurredAt).getTime(),
    );

    // Calculate overall average
    const totalDays = this.calculateDurationDays(
      sortedEvents[0].occurredAt,
      sortedEvents[sortedEvents.length - 1].occurredAt,
    );
    const overallAvg =
      totalDays > 0 ? events.length / totalDays : events.length;

    // Sliding window analysis
    let windowStart = 0;
    while (windowStart < sortedEvents.length) {
      const windowStartDate = new Date(sortedEvents[windowStart].occurredAt);
      const windowEndDate = new Date(
        windowStartDate.getTime() + windowDays * 24 * 60 * 60 * 1000,
      );

      const windowEvents: TimelineEvent[] = [];
      let i = windowStart;
      while (
        i < sortedEvents.length &&
        new Date(sortedEvents[i].occurredAt) <= windowEndDate
      ) {
        windowEvents.push(sortedEvents[i]);
        i++;
      }

      const eventsPerDay = windowEvents.length / windowDays;

      // Only consider clusters with above-average activity
      if (eventsPerDay > overallAvg * 1.5 && windowEvents.length >= 3) {
        const eventTypes = [...new Set(windowEvents.map((e) => e.eventType))];

        clusters.push({
          periodStart: sortedEvents[windowStart].occurredAt,
          periodEnd: windowEvents[windowEvents.length - 1].occurredAt,
          eventCount: windowEvents.length,
          eventsPerDay: Math.round(eventsPerDay * 100) / 100,
          eventTypes,
          eventIds: windowEvents.map((e) => e.id),
          isAnomalous: eventsPerDay > overallAvg * 3,
        });
      }

      // Move window forward
      windowStart = Math.max(windowStart + 1, i - Math.floor(windowDays / 2));
    }

    // Merge overlapping clusters
    return this.mergeClusters(clusters);
  }

  /**
   * Detect temporal patterns in the timeline
   */
  async detectPatterns(events: TimelineEvent[]): Promise<TemporalPattern[]> {
    if (events.length < 5) return [];

    const patterns: TemporalPattern[] = [];

    // Detect recurring patterns (events that happen at regular intervals)
    const recurringPatterns = this.detectRecurringPatterns(events);
    patterns.push(...recurringPatterns);

    // Detect burst patterns (sudden spike in activity)
    const burstPatterns = this.detectBurstPatterns(events);
    patterns.push(...burstPatterns);

    // Detect time-of-day patterns
    const timeOfDayPatterns = this.detectTimeOfDayPatterns(events);
    patterns.push(...timeOfDayPatterns);

    return patterns;
  }

  /**
   * Analyze event density over time
   */
  async analyzeDensity(
    events: TimelineEvent[],
    periodDays = 7,
  ): Promise<DensityAnalysis> {
    if (events.length === 0) {
      return {
        overallAverage: 0,
        periods: [],
        peakPeriod: null,
        lowestPeriod: null,
      };
    }

    const sortedEvents = [...events].sort(
      (a, b) =>
        new Date(a.occurredAt).getTime() - new Date(b.occurredAt).getTime(),
    );

    const earliest = new Date(sortedEvents[0].occurredAt);
    const latest = new Date(sortedEvents[sortedEvents.length - 1].occurredAt);
    const totalDays =
      (latest.getTime() - earliest.getTime()) / (1000 * 60 * 60 * 24);
    const overallAverage =
      totalDays > 0 ? events.length / totalDays : events.length;

    const periods: DensityAnalysis["periods"] = [];
    let currentStart = earliest;

    while (currentStart < latest) {
      const currentEnd = new Date(
        currentStart.getTime() + periodDays * 24 * 60 * 60 * 1000,
      );
      const periodEvents = sortedEvents.filter((e) => {
        const date = new Date(e.occurredAt);
        return date >= currentStart && date < currentEnd;
      });

      const eventsPerDay = periodEvents.length / periodDays;

      periods.push({
        start: currentStart.toISOString(),
        end: currentEnd.toISOString(),
        eventCount: periodEvents.length,
        eventsPerDay: Math.round(eventsPerDay * 100) / 100,
        relativeToAverage:
          overallAverage > 0
            ? Math.round((eventsPerDay / overallAverage) * 100) / 100
            : 0,
      });

      currentStart = currentEnd;
    }

    // Find peak and lowest periods
    let peakPeriod = null;
    let lowestPeriod = null;

    if (periods.length > 0) {
      const nonZeroPeriods = periods.filter((p) => p.eventCount > 0);
      if (nonZeroPeriods.length > 0) {
        const peak = nonZeroPeriods.reduce((max, p) =>
          p.eventsPerDay > max.eventsPerDay ? p : max,
        );
        const lowest = nonZeroPeriods.reduce((min, p) =>
          p.eventsPerDay < min.eventsPerDay ? p : min,
        );

        peakPeriod = {
          start: peak.start,
          end: peak.end,
          eventsPerDay: peak.eventsPerDay,
        };
        lowestPeriod = {
          start: lowest.start,
          end: lowest.end,
          eventsPerDay: lowest.eventsPerDay,
        };
      }
    }

    return {
      overallAverage: Math.round(overallAverage * 100) / 100,
      periods,
      peakPeriod,
      lowestPeriod,
    };
  }

  /**
   * Find overlapping events (events at the same time)
   */
  async findOverlappingEvents(
    events: TimelineEvent[],
  ): Promise<OverlappingEvents[]> {
    const overlaps: OverlappingEvents[] = [];

    for (let i = 0; i < events.length; i++) {
      for (let j = i + 1; j < events.length; j++) {
        const event1 = events[i];
        const event2 = events[j];

        // Only check events with EXACT precision
        if (
          event1.precision !== EventPrecision.EXACT ||
          event2.precision !== EventPrecision.EXACT
        ) {
          continue;
        }

        const date1 = new Date(event1.occurredAt);
        const date2 = new Date(event2.occurredAt);
        const diffMinutes =
          Math.abs(date1.getTime() - date2.getTime()) / (1000 * 60);

        // Consider events within 60 minutes as potentially overlapping
        if (diffMinutes <= 60) {
          const sameParticipants = this.hasOverlappingParticipants(
            event1,
            event2,
          );
          const sameLocation =
            event1.location === event2.location && event1.location !== null;

          const conflictScore = this.calculateConflictScore(
            diffMinutes,
            sameParticipants,
            sameLocation,
          );

          if (conflictScore > 30) {
            overlaps.push({
              event1,
              event2,
              overlapMinutes: Math.round(60 - diffMinutes),
              sameParticipants,
              sameLocation,
              conflictScore,
            });
          }
        }
      }
    }

    return overlaps.sort((a, b) => b.conflictScore - a.conflictScore);
  }

  /**
   * Analyze gaps for a specific case
   */
  async analyzeGaps(caseId: string, minGapDays = 7): Promise<TimelineGap[]> {
    const events = await this.timelineService.getTimelineForCase(caseId, {
      sortOrder: "asc",
    });
    return this.detectGaps(events, minGapDays);
  }

  /**
   * Get activity clusters for a case
   */
  async getClusters(
    caseId: string,
    windowDays = 7,
  ): Promise<ActivityCluster[]> {
    const events = await this.timelineService.getTimelineForCase(caseId, {
      sortOrder: "asc",
    });
    return this.detectClusters(events, windowDays);
  }

  // Private helper methods

  private calculateDurationDays(start: string, end: string): number {
    const startDate = new Date(start);
    const endDate = new Date(end);
    return Math.ceil(
      (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24),
    );
  }

  private calculateGapSeverity(gapDays: number): "low" | "medium" | "high" {
    if (gapDays < 7) return "low";
    if (gapDays < 30) return "medium";
    return "high";
  }

  private mergeClusters(clusters: ActivityCluster[]): ActivityCluster[] {
    if (clusters.length < 2) return clusters;

    const merged: ActivityCluster[] = [];
    let current = clusters[0];

    for (let i = 1; i < clusters.length; i++) {
      const next = clusters[i];

      // Check if clusters overlap
      if (new Date(current.periodEnd) >= new Date(next.periodStart)) {
        // Merge clusters
        const allIds = [...new Set([...current.eventIds, ...next.eventIds])];
        const allTypes = [
          ...new Set([...current.eventTypes, ...next.eventTypes]),
        ];

        current = {
          periodStart: current.periodStart,
          periodEnd:
            next.periodEnd > current.periodEnd
              ? next.periodEnd
              : current.periodEnd,
          eventCount: allIds.length,
          eventsPerDay:
            allIds.length /
            this.calculateDurationDays(
              current.periodStart,
              next.periodEnd > current.periodEnd
                ? next.periodEnd
                : current.periodEnd,
            ),
          eventTypes: allTypes,
          eventIds: allIds,
          isAnomalous: current.isAnomalous || next.isAnomalous,
        };
      } else {
        merged.push(current);
        current = next;
      }
    }

    merged.push(current);
    return merged;
  }

  private detectRecurringPatterns(events: TimelineEvent[]): TemporalPattern[] {
    const patterns: TemporalPattern[] = [];
    const sortedEvents = [...events].sort(
      (a, b) =>
        new Date(a.occurredAt).getTime() - new Date(b.occurredAt).getTime(),
    );

    // Group by event type and look for regular intervals
    const eventsByType = new Map<EventType, TimelineEvent[]>();
    for (const event of sortedEvents) {
      const existing = eventsByType.get(event.eventType) || [];
      existing.push(event);
      eventsByType.set(event.eventType, existing);
    }

    for (const [eventType, typeEvents] of eventsByType) {
      if (typeEvents.length < 3) continue;

      // Calculate intervals between consecutive events
      const intervals: number[] = [];
      for (let i = 1; i < typeEvents.length; i++) {
        const interval =
          (new Date(typeEvents[i].occurredAt).getTime() -
            new Date(typeEvents[i - 1].occurredAt).getTime()) /
          (1000 * 60 * 60 * 24);
        intervals.push(interval);
      }

      // Check for regular intervals (within 20% variance)
      const avgInterval =
        intervals.reduce((a, b) => a + b, 0) / intervals.length;
      const variance =
        intervals.reduce((sum, i) => sum + Math.pow(i - avgInterval, 2), 0) /
        intervals.length;
      const stdDev = Math.sqrt(variance);
      const coeffVar = avgInterval > 0 ? stdDev / avgInterval : 0;

      if (coeffVar < 0.2 && avgInterval > 1) {
        patterns.push({
          patternType: "recurring",
          description: `${eventType} events occur approximately every ${Math.round(avgInterval)} days`,
          confidence: Math.round((1 - coeffVar) * 100),
          eventIds: typeEvents.map((e) => e.id),
          metadata: {
            eventType,
            averageInterval: Math.round(avgInterval * 10) / 10,
            intervalCount: intervals.length,
          },
        });
      }
    }

    return patterns;
  }

  private detectBurstPatterns(events: TimelineEvent[]): TemporalPattern[] {
    const patterns: TemporalPattern[] = [];
    const sortedEvents = [...events].sort(
      (a, b) =>
        new Date(a.occurredAt).getTime() - new Date(b.occurredAt).getTime(),
    );

    // Use 24-hour sliding window
    const windowMs = 24 * 60 * 60 * 1000;

    for (let i = 0; i < sortedEvents.length; i++) {
      const windowStart = new Date(sortedEvents[i].occurredAt).getTime();
      const windowEnd = windowStart + windowMs;

      const windowEvents: TimelineEvent[] = [];
      for (let j = i; j < sortedEvents.length; j++) {
        const eventTime = new Date(sortedEvents[j].occurredAt).getTime();
        if (eventTime <= windowEnd) {
          windowEvents.push(sortedEvents[j]);
        } else {
          break;
        }
      }

      // Detect burst (5+ events in 24 hours)
      if (windowEvents.length >= 5) {
        patterns.push({
          patternType: "burst",
          description: `Activity burst: ${windowEvents.length} events within 24 hours`,
          confidence: Math.min(95, 60 + windowEvents.length * 5),
          eventIds: windowEvents.map((e) => e.id),
          metadata: {
            startTime: sortedEvents[i].occurredAt,
            eventCount: windowEvents.length,
            durationHours: 24,
          },
        });

        // Skip past this burst
        i += windowEvents.length - 1;
      }
    }

    return patterns;
  }

  private detectTimeOfDayPatterns(events: TimelineEvent[]): TemporalPattern[] {
    const patterns: TemporalPattern[] = [];

    // Group events by hour of day
    const hourCounts: Record<number, TimelineEvent[]> = {};
    for (const event of events) {
      if (event.precision !== EventPrecision.EXACT) continue;

      const hour = new Date(event.occurredAt).getUTCHours();
      hourCounts[hour] = hourCounts[hour] || [];
      hourCounts[hour].push(event);
    }

    // Find peak hours (hours with significantly more events)
    const totalEvents = events.filter(
      (e) => e.precision === EventPrecision.EXACT,
    ).length;
    const avgPerHour = totalEvents / 24;

    for (const [hour, hourEvents] of Object.entries(hourCounts)) {
      if (hourEvents.length > avgPerHour * 3 && hourEvents.length >= 3) {
        patterns.push({
          patternType: "time_of_day",
          description: `High activity at ${hour}:00 UTC (${hourEvents.length} events)`,
          confidence: Math.min(
            90,
            Math.round((hourEvents.length / avgPerHour) * 20),
          ),
          eventIds: hourEvents.map((e) => e.id),
          metadata: {
            hour: parseInt(hour),
            eventCount: hourEvents.length,
            percentageOfTotal: Math.round(
              (hourEvents.length / totalEvents) * 100,
            ),
          },
        });
      }
    }

    return patterns;
  }

  private hasOverlappingParticipants(
    event1: TimelineEvent,
    event2: TimelineEvent,
  ): boolean {
    const set1 = new Set(event1.participants);
    return event2.participants.some((p) => set1.has(p));
  }

  private calculateConflictScore(
    diffMinutes: number,
    sameParticipants: boolean,
    sameLocation: boolean,
  ): number {
    let score = 0;

    // Time proximity (0-50 points)
    score += Math.max(0, 50 - diffMinutes);

    // Same participants (30 points)
    if (sameParticipants) score += 30;

    // Same location (20 points)
    if (sameLocation) score += 20;

    return Math.min(100, score);
  }

  private async calculateStatistics(
    events: TimelineEvent[],
  ): Promise<TimelineAnalysisResult["statistics"]> {
    const eventsByType: Record<string, number> = {};
    const eventsByPrecision: Record<string, number> = {};
    const participants = new Set<string>();
    const locations = new Set<string>();
    let totalConfidence = 0;

    for (const event of events) {
      eventsByType[event.eventType] = (eventsByType[event.eventType] || 0) + 1;
      eventsByPrecision[event.precision] =
        (eventsByPrecision[event.precision] || 0) + 1;
      totalConfidence += event.confidence;

      for (const p of event.participants) {
        participants.add(p);
      }
      if (event.location) {
        locations.add(event.location);
      }
    }

    return {
      eventsByType,
      averageConfidence:
        events.length > 0 ? Math.round(totalConfidence / events.length) : 0,
      eventsByPrecision,
      uniqueParticipants: participants.size,
      uniqueLocations: locations.size,
    };
  }

  private createEmptyAnalysis(caseId: string): TimelineAnalysisResult {
    return {
      caseId,
      analyzedAt: new Date().toISOString(),
      totalEvents: 0,
      timelineSpan: {
        earliest: "",
        latest: "",
        durationDays: 0,
      },
      gaps: [],
      clusters: [],
      patterns: [],
      density: {
        overallAverage: 0,
        periods: [],
        peakPeriod: null,
        lowestPeriod: null,
      },
      overlaps: [],
      statistics: {
        eventsByType: {},
        averageConfidence: 0,
        eventsByPrecision: {},
        uniqueParticipants: 0,
        uniqueLocations: 0,
      },
    };
  }
}
