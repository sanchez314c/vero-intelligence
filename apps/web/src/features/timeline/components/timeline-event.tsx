/**
 * TimelineEvent Component
 * Single event marker on the timeline
 */

"use client";

import React from "react";
import { motion } from "framer-motion";
import { clsx } from "clsx";
import { format } from "date-fns";
import {
  FileText,
  Lightbulb,
  MessageCircle,
  DollarSign,
  Plane,
  Users,
  File,
  AlertTriangle,
  Eye,
  Circle,
  Check,
} from "lucide-react";
import type {
  TimelineEvent as TimelineEventType,
  TimelineEventType as EventType,
} from "../types";
import { EVENT_COLORS } from "../types";

interface TimelineEventProps {
  event: TimelineEventType;
  position: number;
  row: number;
  isSelected: boolean;
  onClick: () => void;
  onEdit: () => void;
}

const EVENT_ICONS: Record<
  EventType,
  React.ComponentType<{ className?: string }>
> = {
  EVIDENCE: FileText,
  HYPOTHESIS: Lightbulb,
  COMMUNICATION: MessageCircle,
  TRANSACTION: DollarSign,
  TRAVEL: Plane,
  MEETING: Users,
  DOCUMENT: File,
  INCIDENT: AlertTriangle,
  OBSERVATION: Eye,
  OTHER: Circle,
};

export function TimelineEvent({
  event,
  position,
  row,
  isSelected,
  onClick,
  onEdit,
}: TimelineEventProps) {
  const Icon = EVENT_ICONS[event.type] || Circle;
  const color = EVENT_COLORS[event.type];
  const topOffset = row * 60 + 10;

  // Calculate width if event has duration
  const hasEndTime =
    event.endTimestamp &&
    new Date(event.endTimestamp) > new Date(event.timestamp);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8 }}
      transition={{ duration: 0.2 }}
      className="absolute"
      style={{
        left: `${position}%`,
        top: `${topOffset}px`,
        transform: "translateX(-50%)",
      }}
    >
      {/* Event marker */}
      <motion.div
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
        onClick={onClick}
        className={clsx("relative cursor-pointer group", isSelected && "z-20")}
      >
        {/* Duration bar (if event has end time) */}
        {hasEndTime && (
          <div
            className="absolute top-1/2 -translate-y-1/2 h-2 rounded-full opacity-50"
            style={{
              backgroundColor: color,
              left: "50%",
              width: "100px", // Will be calculated dynamically
            }}
          />
        )}

        {/* Main marker */}
        <div
          className={clsx(
            "w-10 h-10 rounded-full flex items-center justify-center transition-all",
            "border-2 shadow-lg",
            isSelected ? "ring-2 ring-offset-2 ring-offset-surface-900" : "",
          )}
          style={{
            backgroundColor: `${color}20`,
            borderColor: color,
            boxShadow: isSelected ? `0 0 20px ${color}50` : undefined,
          }}
        >
          <Icon className="w-5 h-5" style={{ color }} />
          {event.isVerified && (
            <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-green-500 flex items-center justify-center">
              <Check className="w-3 h-3 text-white" />
            </div>
          )}
        </div>

        {/* Tooltip on hover */}
        <div
          className={clsx(
            "absolute left-1/2 -translate-x-1/2 bottom-full mb-2",
            "bg-surface-800 rounded-lg px-3 py-2 shadow-xl border border-surface-700",
            "opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none",
            "whitespace-nowrap z-30 min-w-[200px]",
          )}
        >
          <div className="text-sm font-medium text-white truncate max-w-[250px]">
            {event.title}
          </div>
          <div className="text-2xs text-surface-400 mt-1">
            {format(new Date(event.timestamp), "MMM d, yyyy h:mm a")}
          </div>
          {event.location && (
            <div className="text-2xs text-surface-500 mt-0.5">
              {event.location}
            </div>
          )}
          <div className="flex items-center gap-2 mt-1.5">
            <span
              className="text-2xs px-1.5 py-0.5 rounded"
              style={{ backgroundColor: `${color}30`, color }}
            >
              {event.type.toLowerCase()}
            </span>
            <span
              className={clsx(
                "text-2xs px-1.5 py-0.5 rounded",
                event.importance === "CRITICAL" && "bg-red-500/20 text-red-400",
                event.importance === "HIGH" &&
                  "bg-orange-500/20 text-orange-400",
                event.importance === "MEDIUM" &&
                  "bg-yellow-500/20 text-yellow-400",
                event.importance === "LOW" && "bg-green-500/20 text-green-400",
                event.importance === "INFO" && "bg-blue-500/20 text-blue-400",
              )}
            >
              {event.importance.toLowerCase()}
            </span>
          </div>

          {/* Arrow */}
          <div
            className="absolute left-1/2 -translate-x-1/2 top-full w-0 h-0"
            style={{
              borderLeft: "6px solid transparent",
              borderRight: "6px solid transparent",
              borderTop: "6px solid rgb(63, 63, 70)",
            }}
          />
        </div>

        {/* Connecting line to timeline */}
        <div
          className="absolute left-1/2 top-full w-0.5 h-4"
          style={{ backgroundColor: color, transform: "translateX(-50%)" }}
        />
      </motion.div>

      {/* Title label below marker (optional for important events) */}
      {(event.importance === "CRITICAL" || event.importance === "HIGH") && (
        <div
          className="absolute left-1/2 -translate-x-1/2 top-[60px] text-2xs font-medium text-center max-w-[100px] truncate"
          style={{ color }}
        >
          {event.title}
        </div>
      )}
    </motion.div>
  );
}
