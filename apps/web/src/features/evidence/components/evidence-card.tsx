"use client";

/**
 * Evidence Card Component
 * Displays evidence item preview in list/grid views
 */

import { motion } from "framer-motion";
import {
  FileText,
  Image,
  Video,
  Music,
  AlignLeft,
  Link as LinkIcon,
  Calendar,
  User,
  Shield,
} from "lucide-react";
import { cn, formatDate, formatFileSize } from "@/lib/utils";
import type { Evidence, EvidenceType, EvidenceReliability } from "@vero/core";

interface EvidenceCardProps {
  evidence: Evidence;
  onClick?: () => void;
  isSelected?: boolean;
  className?: string;
}

const typeIcons: Record<EvidenceType, typeof FileText> = {
  DOCUMENT: FileText,
  IMAGE: Image,
  VIDEO: Video,
  AUDIO: Music,
  TEXT: AlignLeft,
  LINK: LinkIcon,
};

const typeColors: Record<
  EvidenceType,
  { bg: string; text: string; border: string }
> = {
  DOCUMENT: {
    bg: "bg-blue-900/30",
    text: "text-blue-400",
    border: "border-blue-700",
  },
  IMAGE: {
    bg: "bg-purple-900/30",
    text: "text-purple-400",
    border: "border-purple-700",
  },
  VIDEO: {
    bg: "bg-red-900/30",
    text: "text-red-400",
    border: "border-red-700",
  },
  AUDIO: {
    bg: "bg-green-900/30",
    text: "text-green-400",
    border: "border-green-700",
  },
  TEXT: {
    bg: "bg-slate-900/30",
    text: "text-slate-400",
    border: "border-slate-700",
  },
  LINK: {
    bg: "bg-cyan-900/30",
    text: "text-cyan-400",
    border: "border-cyan-700",
  },
};

const reliabilityColors: Record<
  EvidenceReliability,
  { bg: string; text: string; label: string }
> = {
  UNVERIFIED: {
    bg: "bg-slate-700",
    text: "text-slate-400",
    label: "Unverified",
  },
  LOW: { bg: "bg-red-900/50", text: "text-red-400", label: "Low" },
  MEDIUM: { bg: "bg-yellow-900/50", text: "text-yellow-400", label: "Medium" },
  HIGH: { bg: "bg-blue-900/50", text: "text-blue-400", label: "High" },
  CONFIRMED: {
    bg: "bg-emerald-900/50",
    text: "text-emerald-400",
    label: "Confirmed",
  },
};

export function EvidenceCard({
  evidence,
  onClick,
  isSelected = false,
  className,
}: EvidenceCardProps) {
  const TypeIcon = typeIcons[evidence.type];
  const typeColor = typeColors[evidence.type];
  const reliabilityColor = reliabilityColors[evidence.reliability];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.01 }}
      transition={{ duration: 0.2 }}
      onClick={onClick}
      className={cn(
        "cursor-pointer rounded-lg border bg-slate-800 p-4",
        "transition-all duration-200",
        isSelected
          ? "border-emerald-500 ring-1 ring-emerald-500"
          : "border-slate-700 hover:border-slate-600",
        className,
      )}
    >
      {/* Header */}
      <div className="flex items-start gap-3">
        <div
          className={cn(
            "flex h-10 w-10 items-center justify-center rounded-lg border",
            typeColor.bg,
            typeColor.border,
          )}
        >
          <TypeIcon size={20} className={typeColor.text} />
        </div>
        <div className="min-w-0 flex-1">
          <h4 className="truncate font-medium text-slate-100">
            {evidence.title}
          </h4>
          {evidence.description && (
            <p className="mt-0.5 line-clamp-2 text-sm text-slate-400">
              {evidence.description}
            </p>
          )}
        </div>
      </div>

      {/* Metadata */}
      <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-500">
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-2 py-0.5",
            reliabilityColor.bg,
            reliabilityColor.text,
          )}
        >
          <Shield size={10} />
          {reliabilityColor.label}
        </span>

        {evidence.fileSize && (
          <span className="text-slate-400">
            {formatFileSize(evidence.fileSize)}
          </span>
        )}

        <span className="flex items-center gap-1">
          <Calendar size={12} />
          {formatDate(evidence.createdAt)}
        </span>
      </div>

      {/* Tags */}
      {evidence.tags && evidence.tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {evidence.tags.slice(0, 4).map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-slate-700/50 px-2 py-0.5 text-xs text-slate-400"
            >
              {tag}
            </span>
          ))}
          {evidence.tags.length > 4 && (
            <span className="rounded-full bg-slate-700/50 px-2 py-0.5 text-xs text-slate-500">
              +{evidence.tags.length - 4}
            </span>
          )}
        </div>
      )}

      {/* Source */}
      {evidence.source?.name && (
        <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
          <User size={12} />
          <span className="truncate">Source: {evidence.source.name}</span>
        </div>
      )}
    </motion.div>
  );
}

// Loading skeleton
export function EvidenceCardSkeleton() {
  return (
    <div className="animate-pulse rounded-lg border border-slate-700 bg-slate-800 p-4">
      <div className="flex items-start gap-3">
        <div className="h-10 w-10 rounded-lg bg-slate-700" />
        <div className="flex-1">
          <div className="h-5 w-3/4 rounded bg-slate-700" />
          <div className="mt-1.5 h-4 w-full rounded bg-slate-700" />
        </div>
      </div>
      <div className="mt-4 flex items-center gap-3">
        <div className="h-5 w-20 rounded-full bg-slate-700" />
        <div className="h-4 w-16 rounded bg-slate-700" />
        <div className="h-4 w-24 rounded bg-slate-700" />
      </div>
    </div>
  );
}

export default EvidenceCard;
