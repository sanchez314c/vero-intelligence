/**
 * useTimelineZoom Hook
 * Manages zoom state and viewport calculations for timeline visualization
 */

"use client";

import { useState, useCallback, useMemo } from "react";
import {
  addDays,
  addWeeks,
  addMonths,
  addYears,
  addHours,
  subDays,
  subWeeks,
  subMonths,
  subYears,
  subHours,
  startOfDay,
  startOfWeek,
  startOfMonth,
  startOfYear,
  endOfDay,
  endOfWeek,
  endOfMonth,
  endOfYear,
  differenceInHours,
  differenceInDays,
  differenceInWeeks,
  differenceInMonths,
} from "date-fns";
import { ZoomLevel, ZOOM_DURATIONS, type TimelineViewport } from "../types";

interface UseTimelineZoomOptions {
  initialZoomLevel?: ZoomLevel;
  initialCenterDate?: Date;
  minDate?: Date;
  maxDate?: Date;
}

interface UseTimelineZoomReturn {
  viewport: TimelineViewport;
  zoomLevel: ZoomLevel;
  zoomIn: () => void;
  zoomOut: () => void;
  setZoomLevel: (level: ZoomLevel) => void;
  panLeft: () => void;
  panRight: () => void;
  goToDate: (date: Date) => void;
  goToToday: () => void;
  setDateRange: (start: Date, end: Date) => void;
  getVisibleDuration: () => number;
  getTickInterval: () => { value: number; unit: string };
  formatTickLabel: (date: Date) => string;
}

const ZOOM_ORDER: ZoomLevel[] = ["HOUR", "DAY", "WEEK", "MONTH", "YEAR"];

export function useTimelineZoom({
  initialZoomLevel = "WEEK",
  initialCenterDate = new Date(),
  minDate,
  maxDate,
}: UseTimelineZoomOptions = {}): UseTimelineZoomReturn {
  const [zoomLevel, setZoomLevelState] = useState<ZoomLevel>(initialZoomLevel);
  const [centerDate, setCenterDate] = useState<Date>(initialCenterDate);

  const calculateViewport = useCallback(
    (center: Date, zoom: ZoomLevel): TimelineViewport => {
      const duration = ZOOM_DURATIONS[zoom];
      const halfDuration = duration / 2;

      let start = new Date(center.getTime() - halfDuration);
      let end = new Date(center.getTime() + halfDuration);

      // Clamp to min/max dates if provided
      if (minDate && start < minDate) {
        start = minDate;
        end = new Date(start.getTime() + duration);
      }
      if (maxDate && end > maxDate) {
        end = maxDate;
        start = new Date(end.getTime() - duration);
      }

      return {
        startDate: start,
        endDate: end,
        zoomLevel: zoom,
        centerDate: center,
      };
    },
    [minDate, maxDate],
  );

  const viewport = useMemo(
    () => calculateViewport(centerDate, zoomLevel),
    [centerDate, zoomLevel, calculateViewport],
  );

  const zoomIn = useCallback(() => {
    const currentIndex = ZOOM_ORDER.indexOf(zoomLevel);
    if (currentIndex > 0) {
      setZoomLevelState(ZOOM_ORDER[currentIndex - 1]);
    }
  }, [zoomLevel]);

  const zoomOut = useCallback(() => {
    const currentIndex = ZOOM_ORDER.indexOf(zoomLevel);
    if (currentIndex < ZOOM_ORDER.length - 1) {
      setZoomLevelState(ZOOM_ORDER[currentIndex + 1]);
    }
  }, [zoomLevel]);

  const setZoomLevel = useCallback((level: ZoomLevel) => {
    setZoomLevelState(level);
  }, []);

  const panLeft = useCallback(() => {
    setCenterDate((current) => {
      switch (zoomLevel) {
        case "HOUR":
          return subHours(current, 1);
        case "DAY":
          return subDays(current, 1);
        case "WEEK":
          return subWeeks(current, 1);
        case "MONTH":
          return subMonths(current, 1);
        case "YEAR":
          return subYears(current, 1);
        default:
          return subDays(current, 1);
      }
    });
  }, [zoomLevel]);

  const panRight = useCallback(() => {
    setCenterDate((current) => {
      switch (zoomLevel) {
        case "HOUR":
          return addHours(current, 1);
        case "DAY":
          return addDays(current, 1);
        case "WEEK":
          return addWeeks(current, 1);
        case "MONTH":
          return addMonths(current, 1);
        case "YEAR":
          return addYears(current, 1);
        default:
          return addDays(current, 1);
      }
    });
  }, [zoomLevel]);

  const goToDate = useCallback((date: Date) => {
    setCenterDate(date);
  }, []);

  const goToToday = useCallback(() => {
    setCenterDate(new Date());
  }, []);

  const setDateRange = useCallback((start: Date, end: Date) => {
    const center = new Date((start.getTime() + end.getTime()) / 2);
    const duration = end.getTime() - start.getTime();

    // Determine appropriate zoom level based on duration
    let newZoom: ZoomLevel = "DAY";
    if (duration <= ZOOM_DURATIONS.HOUR * 2) {
      newZoom = "HOUR";
    } else if (duration <= ZOOM_DURATIONS.DAY * 2) {
      newZoom = "DAY";
    } else if (duration <= ZOOM_DURATIONS.WEEK * 2) {
      newZoom = "WEEK";
    } else if (duration <= ZOOM_DURATIONS.MONTH * 2) {
      newZoom = "MONTH";
    } else {
      newZoom = "YEAR";
    }

    setCenterDate(center);
    setZoomLevelState(newZoom);
  }, []);

  const getVisibleDuration = useCallback(() => {
    return ZOOM_DURATIONS[zoomLevel];
  }, [zoomLevel]);

  const getTickInterval = useCallback((): { value: number; unit: string } => {
    switch (zoomLevel) {
      case "HOUR":
        return { value: 10, unit: "minutes" };
      case "DAY":
        return { value: 2, unit: "hours" };
      case "WEEK":
        return { value: 1, unit: "day" };
      case "MONTH":
        return { value: 1, unit: "week" };
      case "YEAR":
        return { value: 1, unit: "month" };
      default:
        return { value: 1, unit: "day" };
    }
  }, [zoomLevel]);

  const formatTickLabel = useCallback(
    (date: Date): string => {
      switch (zoomLevel) {
        case "HOUR":
          return date.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          });
        case "DAY":
          return date.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          });
        case "WEEK":
          return date.toLocaleDateString([], {
            weekday: "short",
            day: "numeric",
          });
        case "MONTH":
          return date.toLocaleDateString([], {
            month: "short",
            day: "numeric",
          });
        case "YEAR":
          return date.toLocaleDateString([], {
            month: "short",
            year: "2-digit",
          });
        default:
          return date.toLocaleDateString();
      }
    },
    [zoomLevel],
  );

  return {
    viewport,
    zoomLevel,
    zoomIn,
    zoomOut,
    setZoomLevel,
    panLeft,
    panRight,
    goToDate,
    goToToday,
    setDateRange,
    getVisibleDuration,
    getTickInterval,
    formatTickLabel,
  };
}
