/**
 * TimelineControls Component
 * Zoom, filter, date range, and navigation controls for timeline
 */

"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { clsx } from "clsx";
import { format } from "date-fns";
import {
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Filter,
  Plus,
  X,
  Check,
} from "lucide-react";
import type {
  ZoomLevel,
  TimelineFilters,
  TimelineViewport,
  TimelineEventType,
} from "../types";
import { EVENT_COLORS, DEFAULT_TIMELINE_FILTERS } from "../types";

interface TimelineControlsProps {
  zoomLevel: ZoomLevel;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomChange: (level: ZoomLevel) => void;
  onPanLeft: () => void;
  onPanRight: () => void;
  onToday: () => void;
  onAddEvent: () => void;
  filters: TimelineFilters;
  onFiltersChange: (filters: TimelineFilters) => void;
  viewport: TimelineViewport;
}

const ZOOM_LEVELS: { value: ZoomLevel; label: string }[] = [
  { value: "HOUR", label: "Hour" },
  { value: "DAY", label: "Day" },
  { value: "WEEK", label: "Week" },
  { value: "MONTH", label: "Month" },
  { value: "YEAR", label: "Year" },
];

const EVENT_TYPES: TimelineEventType[] = [
  "EVIDENCE",
  "HYPOTHESIS",
  "COMMUNICATION",
  "TRANSACTION",
  "TRAVEL",
  "MEETING",
  "DOCUMENT",
  "INCIDENT",
  "OBSERVATION",
  "OTHER",
];

export function TimelineControls({
  zoomLevel,
  onZoomIn,
  onZoomOut,
  onZoomChange,
  onPanLeft,
  onPanRight,
  onToday,
  onAddEvent,
  filters,
  onFiltersChange,
  viewport,
}: TimelineControlsProps) {
  const [showFilters, setShowFilters] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);

  const toggleEventType = (type: TimelineEventType) => {
    const newTypes = filters.eventTypes.includes(type)
      ? filters.eventTypes.filter((t) => t !== type)
      : [...filters.eventTypes, type];
    onFiltersChange({ ...filters, eventTypes: newTypes });
  };

  const resetFilters = () => {
    onFiltersChange(DEFAULT_TIMELINE_FILTERS);
  };

  const activeFilterCount =
    EVENT_TYPES.length -
    filters.eventTypes.length +
    (filters.searchQuery ? 1 : 0) +
    (filters.entityIds.length > 0 ? 1 : 0);

  return (
    <div className="flex items-center justify-between px-4 py-3 bg-surface-800 border-b border-surface-700">
      {/* Left section - Navigation */}
      <div className="flex items-center gap-2">
        <button
          onClick={onPanLeft}
          className="p-2 rounded-lg bg-surface-700 hover:bg-surface-600 transition-colors"
          title="Pan left"
        >
          <ChevronLeft className="w-4 h-4 text-surface-300" />
        </button>

        <button
          onClick={onToday}
          className="px-3 py-1.5 rounded-lg bg-vero-600 hover:bg-vero-500 text-white text-sm font-medium transition-colors"
        >
          Today
        </button>

        <button
          onClick={onPanRight}
          className="p-2 rounded-lg bg-surface-700 hover:bg-surface-600 transition-colors"
          title="Pan right"
        >
          <ChevronRight className="w-4 h-4 text-surface-300" />
        </button>

        <div className="h-6 w-px bg-surface-600 mx-2" />

        {/* Date range display */}
        <button
          onClick={() => setShowDatePicker(!showDatePicker)}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-700 hover:bg-surface-600 transition-colors"
        >
          <Calendar className="w-4 h-4 text-surface-400" />
          <span className="text-sm text-surface-300">
            {format(viewport.startDate, "MMM d, yyyy")} -{" "}
            {format(viewport.endDate, "MMM d, yyyy")}
          </span>
        </button>
      </div>

      {/* Center section - Zoom controls */}
      <div className="flex items-center gap-2">
        <button
          onClick={onZoomOut}
          className="p-2 rounded-lg bg-surface-700 hover:bg-surface-600 transition-colors disabled:opacity-50"
          disabled={zoomLevel === "YEAR"}
          title="Zoom out"
        >
          <ZoomOut className="w-4 h-4 text-surface-300" />
        </button>

        <div className="flex items-center bg-surface-700 rounded-lg p-1">
          {ZOOM_LEVELS.map((level) => (
            <button
              key={level.value}
              onClick={() => onZoomChange(level.value)}
              className={clsx(
                "px-3 py-1 text-sm font-medium rounded transition-colors",
                zoomLevel === level.value
                  ? "bg-vero-600 text-white"
                  : "text-surface-400 hover:text-surface-200",
              )}
            >
              {level.label}
            </button>
          ))}
        </div>

        <button
          onClick={onZoomIn}
          className="p-2 rounded-lg bg-surface-700 hover:bg-surface-600 transition-colors disabled:opacity-50"
          disabled={zoomLevel === "HOUR"}
          title="Zoom in"
        >
          <ZoomIn className="w-4 h-4 text-surface-300" />
        </button>
      </div>

      {/* Right section - Actions */}
      <div className="flex items-center gap-2">
        {/* Filter button */}
        <div className="relative">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={clsx(
              "flex items-center gap-2 px-3 py-1.5 rounded-lg transition-colors",
              showFilters || activeFilterCount > 0
                ? "bg-vero-600/20 text-vero-400"
                : "bg-surface-700 hover:bg-surface-600 text-surface-300",
            )}
          >
            <Filter className="w-4 h-4" />
            <span className="text-sm">Filter</span>
            {activeFilterCount > 0 && (
              <span className="w-5 h-5 rounded-full bg-vero-500 text-white text-xs flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </button>

          {/* Filter dropdown */}
          <AnimatePresence>
            {showFilters && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="absolute right-0 top-full mt-2 w-72 bg-surface-800 rounded-lg shadow-xl border border-surface-700 z-50"
              >
                <div className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-medium text-white">
                      Filter Events
                    </h3>
                    <button
                      onClick={resetFilters}
                      className="text-xs text-vero-400 hover:text-vero-300"
                    >
                      Reset
                    </button>
                  </div>

                  {/* Search */}
                  <div className="mb-4">
                    <input
                      type="text"
                      placeholder="Search events..."
                      value={filters.searchQuery}
                      onChange={(e) =>
                        onFiltersChange({
                          ...filters,
                          searchQuery: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 bg-surface-700 border border-surface-600 rounded-lg text-sm text-white placeholder-surface-400 focus:outline-none focus:border-vero-500"
                    />
                  </div>

                  {/* Event types */}
                  <div className="mb-4">
                    <div className="text-xs text-surface-400 mb-2">
                      Event Types
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {EVENT_TYPES.map((type) => (
                        <button
                          key={type}
                          onClick={() => toggleEventType(type)}
                          className={clsx(
                            "flex items-center gap-1 px-2 py-1 rounded text-xs transition-colors",
                            filters.eventTypes.includes(type)
                              ? "bg-surface-600 text-white"
                              : "bg-surface-700 text-surface-400",
                          )}
                          style={{
                            borderLeft: `2px solid ${EVENT_COLORS[type]}`,
                          }}
                        >
                          {filters.eventTypes.includes(type) && (
                            <Check className="w-3 h-3" />
                          )}
                          {type.toLowerCase()}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Show unverified toggle */}
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={filters.showUnverified}
                      onChange={(e) =>
                        onFiltersChange({
                          ...filters,
                          showUnverified: e.target.checked,
                        })
                      }
                      className="rounded border-surface-600 bg-surface-700 text-vero-500 focus:ring-vero-500"
                    />
                    <span className="text-sm text-surface-300">
                      Show unverified events
                    </span>
                  </label>
                </div>

                <div className="flex justify-end px-4 py-3 bg-surface-850 border-t border-surface-700 rounded-b-lg">
                  <button
                    onClick={() => setShowFilters(false)}
                    className="px-4 py-1.5 text-sm bg-vero-600 hover:bg-vero-500 text-white rounded-lg transition-colors"
                  >
                    Apply
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Add event button */}
        <button
          onClick={onAddEvent}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-vero-600 hover:bg-vero-500 text-white transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span className="text-sm font-medium">Add Event</span>
        </button>
      </div>
    </div>
  );
}
