/**
 * EventDetail Component
 * Modal displaying full event details
 */

"use client";

import React from "react";
import { motion } from "framer-motion";
import { clsx } from "clsx";
import { format, formatDistanceToNow } from "date-fns";
import {
  X,
  Calendar,
  MapPin,
  Tag,
  Link2,
  Edit2,
  Trash2,
  Check,
  AlertTriangle,
  Clock,
  User,
  FileText,
  Link,
} from "lucide-react";
import type { TimelineEvent } from "../types";
import { EVENT_COLORS } from "../types";

interface EventDetailProps {
  event: TimelineEvent;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export function EventDetail({
  event,
  onClose,
  onEdit,
  onDelete,
}: EventDetailProps) {
  const color = EVENT_COLORS[event.type];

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
        <div
          className="px-6 py-4 border-b border-surface-700"
          style={{ borderLeftWidth: "4px", borderLeftColor: color }}
        >
          <div className="flex items-start justify-between">
            <div className="flex-1 pr-4">
              <div className="flex items-center gap-2 mb-1">
                <span
                  className="text-xs px-2 py-0.5 rounded font-medium"
                  style={{ backgroundColor: `${color}30`, color }}
                >
                  {event.type.toLowerCase()}
                </span>
                <span
                  className={clsx(
                    "text-xs px-2 py-0.5 rounded font-medium",
                    event.importance === "CRITICAL" &&
                      "bg-red-500/20 text-red-400",
                    event.importance === "HIGH" &&
                      "bg-orange-500/20 text-orange-400",
                    event.importance === "MEDIUM" &&
                      "bg-yellow-500/20 text-yellow-400",
                    event.importance === "LOW" &&
                      "bg-green-500/20 text-green-400",
                    event.importance === "INFO" &&
                      "bg-blue-500/20 text-blue-400",
                  )}
                >
                  {event.importance.toLowerCase()}
                </span>
                {event.isVerified && (
                  <span className="flex items-center gap-1 text-xs text-green-400">
                    <Check className="w-3 h-3" />
                    Verified
                  </span>
                )}
              </div>
              <h2 className="text-lg font-semibold text-white">
                {event.title}
              </h2>
            </div>
            <button
              onClick={onClose}
              className="p-1 rounded-lg hover:bg-surface-700 transition-colors"
            >
              <X className="w-5 h-5 text-surface-400" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
          {/* Timestamp */}
          <div className="flex items-start gap-3">
            <Calendar className="w-5 h-5 text-surface-400 mt-0.5" />
            <div>
              <div className="text-sm text-white">
                {format(new Date(event.timestamp), "EEEE, MMMM d, yyyy")}
              </div>
              <div className="text-sm text-surface-400">
                {format(new Date(event.timestamp), "h:mm a")}
                {event.endTimestamp && (
                  <> - {format(new Date(event.endTimestamp), "h:mm a")}</>
                )}
              </div>
              <div className="text-xs text-surface-500 mt-0.5">
                {formatDistanceToNow(new Date(event.timestamp), {
                  addSuffix: true,
                })}
              </div>
            </div>
          </div>

          {/* Description */}
          {event.description && (
            <div className="flex items-start gap-3">
              <FileText className="w-5 h-5 text-surface-400 mt-0.5" />
              <div className="text-sm text-surface-300 whitespace-pre-wrap">
                {event.description}
              </div>
            </div>
          )}

          {/* Location */}
          {event.location && (
            <div className="flex items-center gap-3">
              <MapPin className="w-5 h-5 text-surface-400" />
              <div className="text-sm text-surface-300">{event.location}</div>
            </div>
          )}

          {/* Source */}
          {event.source && (
            <div className="flex items-center gap-3">
              <Link2 className="w-5 h-5 text-surface-400" />
              <div className="text-sm text-surface-300">{event.source}</div>
            </div>
          )}

          {/* Tags */}
          {event.tags && event.tags.length > 0 && (
            <div className="flex items-start gap-3">
              <Tag className="w-5 h-5 text-surface-400 mt-0.5" />
              <div className="flex flex-wrap gap-2">
                {event.tags.map((tag) => (
                  <span
                    key={tag}
                    className="text-xs px-2 py-1 bg-surface-700 text-surface-300 rounded"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Confidence */}
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-surface-400" />
            <div className="flex-1">
              <div className="flex items-center justify-between text-sm mb-1">
                <span className="text-surface-300">Confidence</span>
                <span className="text-white font-medium">
                  {Math.round(event.confidence * 100)}%
                </span>
              </div>
              <div className="h-2 bg-surface-700 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${event.confidence * 100}%`,
                    backgroundColor: color,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Linked entities */}
          {event.entities && event.entities.length > 0 && (
            <div className="flex items-start gap-3">
              <Link className="w-5 h-5 text-surface-400 mt-0.5" />
              <div>
                <div className="text-sm text-surface-400 mb-2">
                  Linked Entities
                </div>
                <div className="flex flex-wrap gap-2">
                  {event.entities.map((entity) => (
                    <span
                      key={entity.id}
                      className="text-xs px-2 py-1 bg-surface-700 text-surface-300 rounded border border-surface-600"
                    >
                      {entity.label}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Metadata */}
          <div className="pt-4 border-t border-surface-700">
            <div className="flex items-center gap-3 text-xs text-surface-500">
              <User className="w-4 h-4" />
              <span>Created by {event.createdBy}</span>
              <Clock className="w-4 h-4 ml-2" />
              <span>{format(new Date(event.createdAt), "MMM d, yyyy")}</span>
            </div>
            {event.updatedAt !== event.createdAt && (
              <div className="flex items-center gap-3 text-xs text-surface-500 mt-1">
                <span className="ml-7">
                  Updated{" "}
                  {formatDistanceToNow(new Date(event.updatedAt), {
                    addSuffix: true,
                  })}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 bg-surface-850 border-t border-surface-700">
          <button
            onClick={onDelete}
            className="flex items-center gap-2 px-3 py-1.5 text-sm text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            Delete
          </button>
          <button
            onClick={onEdit}
            className="flex items-center gap-2 px-4 py-2 text-sm bg-vero-600 hover:bg-vero-500 text-white rounded-lg transition-colors"
          >
            <Edit2 className="w-4 h-4" />
            Edit Event
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
