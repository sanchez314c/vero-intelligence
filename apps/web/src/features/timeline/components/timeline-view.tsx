/**
 * TimelineView Component
 * Main timeline visualization with horizontal scrolling and event markers
 */

"use client";

import React, {
  useRef,
  useState,
  useCallback,
  useMemo,
  useEffect,
} from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  format,
  isWithinInterval,
  addDays,
  eachDayOfInterval,
  eachHourOfInterval,
  eachWeekOfInterval,
  eachMonthOfInterval,
} from "date-fns";
import { clsx } from "clsx";
import { useTimeline } from "../hooks/use-timeline";
import { useTimelineZoom } from "../hooks/use-timeline-zoom";
import { TimelineEvent } from "./timeline-event";
import { TimelineControls } from "./timeline-controls";
import { EventDetail } from "./event-detail";
import { EventForm } from "./event-form";
import type {
  TimelineEvent as TimelineEventType,
  TimelineFilters,
  ZoomLevel,
  TimelineEventCreate,
} from "../types";
import { EVENT_COLORS, DEFAULT_TIMELINE_FILTERS } from "../types";

interface TimelineViewProps {
  caseId: string;
  className?: string;
}

export function TimelineView({ caseId, className }: TimelineViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, scrollLeft: 0 });
  const [filters, setFilters] = useState<TimelineFilters>(
    DEFAULT_TIMELINE_FILTERS,
  );
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [showEventForm, setShowEventForm] = useState(false);
  const [editingEvent, setEditingEvent] = useState<TimelineEventType | null>(
    null,
  );

  const {
    viewport,
    zoomLevel,
    zoomIn,
    zoomOut,
    setZoomLevel,
    panLeft,
    panRight,
    goToToday,
    goToDate,
    formatTickLabel,
  } = useTimelineZoom();

  const {
    events,
    isLoading,
    createEvent,
    updateEvent,
    deleteEvent,
    isCreating,
  } = useTimeline({
    caseId,
    filters: {
      ...filters,
      startDate: viewport.startDate,
      endDate: viewport.endDate,
    },
  });

  // Filter events within viewport
  const visibleEvents = useMemo(() => {
    return events.filter((event) =>
      isWithinInterval(new Date(event.timestamp), {
        start: viewport.startDate,
        end: viewport.endDate,
      }),
    );
  }, [events, viewport.startDate, viewport.endDate]);

  // Generate tick marks based on zoom level
  const ticks = useMemo(() => {
    const interval = { start: viewport.startDate, end: viewport.endDate };
    switch (zoomLevel) {
      case "HOUR":
        return eachHourOfInterval(interval);
      case "DAY":
        return eachHourOfInterval(interval).filter((_, i) => i % 2 === 0);
      case "WEEK":
        return eachDayOfInterval(interval);
      case "MONTH":
        return eachWeekOfInterval(interval);
      case "YEAR":
        return eachMonthOfInterval(interval);
      default:
        return eachDayOfInterval(interval);
    }
  }, [viewport.startDate, viewport.endDate, zoomLevel]);

  // Calculate position for an event on the timeline
  const getEventPosition = useCallback(
    (timestamp: Date) => {
      const totalDuration =
        viewport.endDate.getTime() - viewport.startDate.getTime();
      const eventOffset =
        new Date(timestamp).getTime() - viewport.startDate.getTime();
      return (eventOffset / totalDuration) * 100;
    },
    [viewport.startDate, viewport.endDate],
  );

  // Group events by vertical position to prevent overlap
  const eventRows = useMemo(() => {
    const rows: { event: TimelineEventType; row: number }[] = [];
    const rowEndTimes: number[] = [];

    const sortedEvents = [...visibleEvents].sort(
      (a, b) =>
        new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
    );

    sortedEvents.forEach((event) => {
      const eventStart = new Date(event.timestamp).getTime();
      const eventEnd = event.endTimestamp
        ? new Date(event.endTimestamp).getTime()
        : eventStart + 3600000; // Default 1 hour duration

      let row = 0;
      for (let i = 0; i < rowEndTimes.length; i++) {
        if (rowEndTimes[i] < eventStart) {
          row = i;
          break;
        }
        row = i + 1;
      }

      rowEndTimes[row] = eventEnd;
      rows.push({ event, row });
    });

    return rows;
  }, [visibleEvents]);

  const maxRows = Math.max(...eventRows.map((r) => r.row), 0) + 1;

  // Mouse drag handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    if (!timelineRef.current) return;
    setIsDragging(true);
    setDragStart({
      x: e.pageX - timelineRef.current.offsetLeft,
      scrollLeft: timelineRef.current.scrollLeft,
    });
  };

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!isDragging || !timelineRef.current) return;
      e.preventDefault();
      const x = e.pageX - timelineRef.current.offsetLeft;
      const walk = (x - dragStart.x) * 2;
      timelineRef.current.scrollLeft = dragStart.scrollLeft - walk;
    },
    [isDragging, dragStart],
  );

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Wheel zoom handler
  const handleWheel = useCallback(
    (e: React.WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        if (e.deltaY < 0) {
          zoomIn();
        } else {
          zoomOut();
        }
      }
    },
    [zoomIn, zoomOut],
  );

  // Handle event creation
  const handleCreateEvent = async (
    data: Omit<TimelineEventCreate, "caseId">,
  ) => {
    await createEvent(data);
    setShowEventForm(false);
  };

  // Handle event update
  const handleUpdateEvent = async (
    eventId: string,
    data: Partial<TimelineEventType>,
  ) => {
    await updateEvent(eventId, data);
    setEditingEvent(null);
  };

  // Handle event deletion
  const handleDeleteEvent = async (eventId: string) => {
    await deleteEvent(eventId);
    setSelectedEventId(null);
  };

  const selectedEvent = events.find((e) => e.id === selectedEventId);

  return (
    <div
      className={clsx(
        "flex flex-col h-full bg-surface-900 rounded-lg",
        className,
      )}
    >
      {/* Controls */}
      <TimelineControls
        zoomLevel={zoomLevel}
        onZoomIn={zoomIn}
        onZoomOut={zoomOut}
        onZoomChange={setZoomLevel}
        onPanLeft={panLeft}
        onPanRight={panRight}
        onToday={goToToday}
        onAddEvent={() => setShowEventForm(true)}
        filters={filters}
        onFiltersChange={setFilters}
        viewport={viewport}
      />

      {/* Timeline Container */}
      <div
        ref={containerRef}
        className="flex-1 overflow-hidden relative"
        onWheel={handleWheel}
      >
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-vero-500" />
          </div>
        ) : (
          <div
            ref={timelineRef}
            className={clsx(
              "h-full overflow-x-auto overflow-y-hidden cursor-grab",
              isDragging && "cursor-grabbing",
            )}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
          >
            <div className="relative min-w-[200%] h-full">
              {/* Tick marks and labels */}
              <div className="absolute top-0 left-0 right-0 h-8 bg-surface-800 border-b border-surface-700 flex">
                {ticks.map((tick, index) => {
                  const position = getEventPosition(tick);
                  return (
                    <div
                      key={index}
                      className="absolute flex flex-col items-center"
                      style={{ left: `${position}%` }}
                    >
                      <div className="w-px h-2 bg-surface-600" />
                      <span className="text-2xs text-surface-400 whitespace-nowrap mt-1">
                        {formatTickLabel(tick)}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Today marker */}
              {isWithinInterval(new Date(), {
                start: viewport.startDate,
                end: viewport.endDate,
              }) && (
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-vero-500 z-10"
                  style={{ left: `${getEventPosition(new Date())}%` }}
                >
                  <div className="absolute -top-1 -left-1.5 w-4 h-4 bg-vero-500 rounded-full" />
                </div>
              )}

              {/* Event rows */}
              <div
                className="absolute top-10 left-0 right-0 bottom-0"
                style={{ minHeight: `${maxRows * 60 + 20}px` }}
              >
                <AnimatePresence>
                  {eventRows.map(({ event, row }) => (
                    <TimelineEvent
                      key={event.id}
                      event={event}
                      position={getEventPosition(new Date(event.timestamp))}
                      row={row}
                      isSelected={selectedEventId === event.id}
                      onClick={() => setSelectedEventId(event.id)}
                      onEdit={() => setEditingEvent(event)}
                    />
                  ))}
                </AnimatePresence>
              </div>

              {/* Grid lines */}
              <div className="absolute top-10 left-0 right-0 bottom-0 pointer-events-none">
                {ticks.map((tick, index) => {
                  const position = getEventPosition(tick);
                  return (
                    <div
                      key={index}
                      className="absolute top-0 bottom-0 w-px bg-surface-800"
                      style={{ left: `${position}%` }}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Event Detail Modal */}
      <AnimatePresence>
        {selectedEvent && (
          <EventDetail
            event={selectedEvent}
            onClose={() => setSelectedEventId(null)}
            onEdit={() => {
              setEditingEvent(selectedEvent);
              setSelectedEventId(null);
            }}
            onDelete={() => handleDeleteEvent(selectedEvent.id)}
          />
        )}
      </AnimatePresence>

      {/* Event Form Modal */}
      <AnimatePresence>
        {(showEventForm || editingEvent) && (
          <EventForm
            event={editingEvent}
            caseId={caseId}
            onSubmit={
              editingEvent
                ? (data) => handleUpdateEvent(editingEvent.id, data)
                : handleCreateEvent
            }
            onClose={() => {
              setShowEventForm(false);
              setEditingEvent(null);
            }}
            isSubmitting={isCreating}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
