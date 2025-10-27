/**
 * EventForm Component
 * Add/edit timeline event modal form
 */

"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { clsx } from "clsx";
import { format } from "date-fns";
import { X, Calendar, MapPin, Tag, Link2, Save, Loader2 } from "lucide-react";
import type {
  TimelineEvent,
  TimelineEventCreate,
  TimelineEventUpdate,
  TimelineEventType,
  EventImportance,
} from "../types";
import { EVENT_COLORS } from "../types";

interface EventFormProps {
  event?: TimelineEvent | null;
  caseId: string;
  onSubmit: (data: TimelineEventCreate | TimelineEventUpdate) => Promise<void>;
  onClose: () => void;
  isSubmitting?: boolean;
}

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

const IMPORTANCE_LEVELS: EventImportance[] = [
  "CRITICAL",
  "HIGH",
  "MEDIUM",
  "LOW",
  "INFO",
];

export function EventForm({
  event,
  caseId,
  onSubmit,
  onClose,
  isSubmitting = false,
}: EventFormProps) {
  const [formData, setFormData] = useState({
    title: event?.title ?? "",
    description: event?.description ?? "",
    type: event?.type ?? ("OTHER" as TimelineEventType),
    importance: event?.importance ?? ("MEDIUM" as EventImportance),
    timestamp: event?.timestamp
      ? format(new Date(event.timestamp), "yyyy-MM-dd'T'HH:mm")
      : format(new Date(), "yyyy-MM-dd'T'HH:mm"),
    endTimestamp: event?.endTimestamp
      ? format(new Date(event.endTimestamp), "yyyy-MM-dd'T'HH:mm")
      : "",
    location: event?.location ?? "",
    source: event?.source ?? "",
    isVerified: event?.isVerified ?? false,
    confidence: event?.confidence ?? 0.5,
    tags: event?.tags?.join(", ") ?? "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    const { name, value, type } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]:
        type === "checkbox" ? (e.target as HTMLInputElement).checked : value,
    }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.title.trim()) {
      newErrors.title = "Title is required";
    }

    if (!formData.timestamp) {
      newErrors.timestamp = "Date/time is required";
    }

    if (
      formData.endTimestamp &&
      new Date(formData.endTimestamp) < new Date(formData.timestamp)
    ) {
      newErrors.endTimestamp = "End time must be after start time";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) return;

    const data: TimelineEventCreate | TimelineEventUpdate = {
      title: formData.title.trim(),
      description: formData.description.trim() || undefined,
      type: formData.type,
      importance: formData.importance,
      timestamp: new Date(formData.timestamp),
      endTimestamp: formData.endTimestamp
        ? new Date(formData.endTimestamp)
        : undefined,
      location: formData.location.trim() || undefined,
      source: formData.source.trim() || undefined,
      isVerified: formData.isVerified,
      confidence: formData.confidence,
      tags: formData.tags
        ? formData.tags
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean)
        : undefined,
    };

    if (!event) {
      (data as TimelineEventCreate).caseId = caseId;
    }

    await onSubmit(data);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-surface-800 rounded-xl shadow-2xl border border-surface-700 overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-surface-700">
          <h2 className="text-lg font-semibold text-white">
            {event ? "Edit Event" : "Add Timeline Event"}
          </h2>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-surface-700 transition-colors"
          >
            <X className="w-5 h-5 text-surface-400" />
          </button>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="p-6 space-y-4 max-h-[70vh] overflow-y-auto"
        >
          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-surface-300 mb-1">
              Title *
            </label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="Event title"
              className={clsx(
                "w-full px-3 py-2 bg-surface-700 border rounded-lg text-white placeholder-surface-500",
                "focus:outline-none focus:ring-2 focus:ring-vero-500",
                errors.title ? "border-red-500" : "border-surface-600",
              )}
            />
            {errors.title && (
              <p className="text-sm text-red-400 mt-1">{errors.title}</p>
            )}
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-surface-300 mb-1">
              Description
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Event description"
              rows={3}
              className="w-full px-3 py-2 bg-surface-700 border border-surface-600 rounded-lg text-white placeholder-surface-500 focus:outline-none focus:ring-2 focus:ring-vero-500 resize-none"
            />
          </div>

          {/* Type and Importance */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-surface-300 mb-1">
                Type
              </label>
              <select
                name="type"
                value={formData.type}
                onChange={handleChange}
                className="w-full px-3 py-2 bg-surface-700 border border-surface-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-vero-500"
              >
                {EVENT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type.charAt(0) + type.slice(1).toLowerCase()}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-surface-300 mb-1">
                Importance
              </label>
              <select
                name="importance"
                value={formData.importance}
                onChange={handleChange}
                className="w-full px-3 py-2 bg-surface-700 border border-surface-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-vero-500"
              >
                {IMPORTANCE_LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {level.charAt(0) + level.slice(1).toLowerCase()}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Timestamp */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-surface-300 mb-1">
                <Calendar className="w-4 h-4 inline mr-1" />
                Start Date/Time *
              </label>
              <input
                type="datetime-local"
                name="timestamp"
                value={formData.timestamp}
                onChange={handleChange}
                className={clsx(
                  "w-full px-3 py-2 bg-surface-700 border rounded-lg text-white",
                  "focus:outline-none focus:ring-2 focus:ring-vero-500",
                  errors.timestamp ? "border-red-500" : "border-surface-600",
                )}
              />
              {errors.timestamp && (
                <p className="text-sm text-red-400 mt-1">{errors.timestamp}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-surface-300 mb-1">
                End Date/Time
              </label>
              <input
                type="datetime-local"
                name="endTimestamp"
                value={formData.endTimestamp}
                onChange={handleChange}
                className={clsx(
                  "w-full px-3 py-2 bg-surface-700 border rounded-lg text-white",
                  "focus:outline-none focus:ring-2 focus:ring-vero-500",
                  errors.endTimestamp ? "border-red-500" : "border-surface-600",
                )}
              />
              {errors.endTimestamp && (
                <p className="text-sm text-red-400 mt-1">
                  {errors.endTimestamp}
                </p>
              )}
            </div>
          </div>

          {/* Location */}
          <div>
            <label className="block text-sm font-medium text-surface-300 mb-1">
              <MapPin className="w-4 h-4 inline mr-1" />
              Location
            </label>
            <input
              type="text"
              name="location"
              value={formData.location}
              onChange={handleChange}
              placeholder="Event location"
              className="w-full px-3 py-2 bg-surface-700 border border-surface-600 rounded-lg text-white placeholder-surface-500 focus:outline-none focus:ring-2 focus:ring-vero-500"
            />
          </div>

          {/* Source */}
          <div>
            <label className="block text-sm font-medium text-surface-300 mb-1">
              <Link2 className="w-4 h-4 inline mr-1" />
              Source
            </label>
            <input
              type="text"
              name="source"
              value={formData.source}
              onChange={handleChange}
              placeholder="Information source"
              className="w-full px-3 py-2 bg-surface-700 border border-surface-600 rounded-lg text-white placeholder-surface-500 focus:outline-none focus:ring-2 focus:ring-vero-500"
            />
          </div>

          {/* Tags */}
          <div>
            <label className="block text-sm font-medium text-surface-300 mb-1">
              <Tag className="w-4 h-4 inline mr-1" />
              Tags
            </label>
            <input
              type="text"
              name="tags"
              value={formData.tags}
              onChange={handleChange}
              placeholder="Comma-separated tags"
              className="w-full px-3 py-2 bg-surface-700 border border-surface-600 rounded-lg text-white placeholder-surface-500 focus:outline-none focus:ring-2 focus:ring-vero-500"
            />
          </div>

          {/* Confidence slider */}
          <div>
            <label className="block text-sm font-medium text-surface-300 mb-1">
              Confidence: {Math.round(formData.confidence * 100)}%
            </label>
            <input
              type="range"
              name="confidence"
              value={formData.confidence}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  confidence: parseFloat(e.target.value),
                }))
              }
              min="0"
              max="1"
              step="0.05"
              className="w-full accent-vero-500"
            />
          </div>

          {/* Verified checkbox */}
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              name="isVerified"
              checked={formData.isVerified}
              onChange={handleChange}
              className="rounded border-surface-600 bg-surface-700 text-vero-500 focus:ring-vero-500"
            />
            <span className="text-sm text-surface-300">Mark as verified</span>
          </label>
        </form>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 bg-surface-850 border-t border-surface-700">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm text-surface-300 hover:text-white transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className={clsx(
              "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white transition-colors",
              isSubmitting
                ? "bg-surface-600 cursor-not-allowed"
                : "bg-vero-600 hover:bg-vero-500",
            )}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                {event ? "Update" : "Create"} Event
              </>
            )}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
