/**
 * Evidence Links Component
 * Panel for displaying and managing evidence linked to a hypothesis
 */

"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Link2,
  Plus,
  X,
  ExternalLink,
  FileText,
  Image,
  Video,
  Music,
  Globe,
  ChevronRight,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  HelpCircle,
} from "lucide-react";
import { cn, formatRelativeTime, formatConfidence } from "@/lib/utils";

export type EvidenceRelationType =
  | "SUPPORTS"
  | "CONTRADICTS"
  | "NEUTRAL"
  | "REQUIRES_ANALYSIS";
export type EvidenceType =
  | "DOCUMENT"
  | "IMAGE"
  | "VIDEO"
  | "AUDIO"
  | "TEXT"
  | "LINK";

export interface LinkedEvidence {
  id: string;
  title: string;
  type: EvidenceType;
  reliability: string;
  relationType: EvidenceRelationType;
  strength: number;
  reasoning?: string;
  linkedBy: string;
  linkedAt: Date;
}

export interface EvidenceLinksProps {
  evidence: LinkedEvidence[];
  onLinkEvidence?: () => void;
  onUnlinkEvidence?: (evidenceId: string) => void;
  onViewEvidence?: (evidenceId: string) => void;
  isEditable?: boolean;
  isLoading?: boolean;
  className?: string;
}

const RELATION_CONFIG: Record<
  EvidenceRelationType,
  { icon: React.ElementType; label: string; color: string; bgColor: string }
> = {
  SUPPORTS: {
    icon: ArrowUpRight,
    label: "Supports",
    color: "text-green-400",
    bgColor: "bg-green-900/30",
  },
  CONTRADICTS: {
    icon: ArrowDownRight,
    label: "Contradicts",
    color: "text-red-400",
    bgColor: "bg-red-900/30",
  },
  NEUTRAL: {
    icon: Minus,
    label: "Neutral",
    color: "text-surface-400",
    bgColor: "bg-surface-800",
  },
  REQUIRES_ANALYSIS: {
    icon: HelpCircle,
    label: "Needs Analysis",
    color: "text-yellow-400",
    bgColor: "bg-yellow-900/30",
  },
};

const TYPE_ICONS: Record<EvidenceType, React.ElementType> = {
  DOCUMENT: FileText,
  IMAGE: Image,
  VIDEO: Video,
  AUDIO: Music,
  TEXT: FileText,
  LINK: Globe,
};

/**
 * Single evidence link item
 */
function EvidenceLinkItem({
  evidence,
  onUnlink,
  onView,
  isEditable,
}: {
  evidence: LinkedEvidence;
  onUnlink?: () => void;
  onView?: () => void;
  isEditable?: boolean;
}): React.ReactElement {
  const relationConfig = RELATION_CONFIG[evidence.relationType];
  const RelationIcon = relationConfig.icon;
  const TypeIcon = TYPE_ICONS[evidence.type] ?? FileText;

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      className={cn(
        "group relative p-4 rounded-lg border transition-all",
        "bg-surface-900 border-surface-700",
        "hover:border-surface-600",
      )}
    >
      {/* Relation indicator */}
      <div
        className={cn(
          "absolute top-0 left-0 w-1 h-full rounded-l-lg",
          relationConfig.bgColor,
        )}
      />

      <div className="flex items-start gap-4">
        {/* Type icon */}
        <div
          className={cn(
            "flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center",
            "bg-surface-800",
          )}
        >
          <TypeIcon className="w-5 h-5 text-surface-400" />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {/* Title row */}
          <div className="flex items-start justify-between gap-2 mb-2">
            <button
              onClick={onView}
              className="text-sm font-medium text-surface-200 hover:text-vero-400 transition-colors text-left line-clamp-2 flex items-center gap-1"
            >
              {evidence.title}
              <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>

            {isEditable && onUnlink && (
              <button
                onClick={onUnlink}
                className={cn(
                  "p-1 rounded opacity-0 group-hover:opacity-100 transition-all",
                  "hover:bg-red-900/30 text-surface-400 hover:text-red-400",
                )}
                title="Unlink evidence"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Relation and strength */}
          <div className="flex items-center gap-3 mb-2">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium",
                relationConfig.bgColor,
                relationConfig.color,
              )}
            >
              <RelationIcon className="w-3 h-3" />
              {relationConfig.label}
            </span>

            <div className="flex items-center gap-2 text-xs text-surface-500">
              <span>Strength:</span>
              <div className="w-16 h-1.5 rounded-full bg-surface-700 overflow-hidden">
                <div
                  className={cn("h-full rounded-full", relationConfig.bgColor)}
                  style={{ width: `${evidence.strength * 100}%` }}
                />
              </div>
              <span className="font-mono">
                {formatConfidence(evidence.strength)}
              </span>
            </div>
          </div>

          {/* Reasoning */}
          {evidence.reasoning && (
            <p className="text-xs text-surface-400 line-clamp-2 mb-2">
              {evidence.reasoning}
            </p>
          )}

          {/* Meta */}
          <div className="flex items-center gap-3 text-2xs text-surface-500">
            <span className={cn("px-1.5 py-0.5 rounded", "bg-surface-800")}>
              {evidence.reliability}
            </span>
            <span>Linked {formatRelativeTime(evidence.linkedAt)}</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

/**
 * Evidence links panel component
 */
export function EvidenceLinks({
  evidence,
  onLinkEvidence,
  onUnlinkEvidence,
  onViewEvidence,
  isEditable = false,
  isLoading = false,
  className,
}: EvidenceLinksProps): React.ReactElement {
  // Group evidence by relation type
  const grouped = React.useMemo(() => {
    const groups: Record<EvidenceRelationType, LinkedEvidence[]> = {
      SUPPORTS: [],
      CONTRADICTS: [],
      NEUTRAL: [],
      REQUIRES_ANALYSIS: [],
    };

    evidence.forEach((e) => {
      groups[e.relationType].push(e);
    });

    return groups;
  }, [evidence]);

  const supportingCount = grouped.SUPPORTS.length;
  const contradictingCount = grouped.CONTRADICTS.length;
  const neutralCount = grouped.NEUTRAL.length;
  const needsAnalysisCount = grouped.REQUIRES_ANALYSIS.length;

  return (
    <div className={cn("space-y-4", className)}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link2 className="w-5 h-5 text-vero-400" />
          <h3 className="text-lg font-semibold text-surface-100">
            Linked Evidence
          </h3>
          <span className="px-2 py-0.5 rounded-full bg-surface-800 text-xs text-surface-400">
            {evidence.length}
          </span>
        </div>

        {isEditable && onLinkEvidence && (
          <button
            onClick={onLinkEvidence}
            disabled={isLoading}
            className={cn(
              "flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors",
              "bg-vero-600 text-white hover:bg-vero-500",
              "disabled:opacity-50 disabled:cursor-not-allowed",
            )}
          >
            <Plus className="w-4 h-4" />
            Link Evidence
          </button>
        )}
      </div>

      {/* Summary counts */}
      <div className="grid grid-cols-4 gap-2">
        <div className="p-2 rounded-lg bg-green-900/20 text-center">
          <div className="text-xl font-bold text-green-400">
            {supportingCount}
          </div>
          <div className="text-2xs text-green-300/60">Supporting</div>
        </div>
        <div className="p-2 rounded-lg bg-red-900/20 text-center">
          <div className="text-xl font-bold text-red-400">
            {contradictingCount}
          </div>
          <div className="text-2xs text-red-300/60">Contradicting</div>
        </div>
        <div className="p-2 rounded-lg bg-surface-800 text-center">
          <div className="text-xl font-bold text-surface-400">
            {neutralCount}
          </div>
          <div className="text-2xs text-surface-500">Neutral</div>
        </div>
        <div className="p-2 rounded-lg bg-yellow-900/20 text-center">
          <div className="text-xl font-bold text-yellow-400">
            {needsAnalysisCount}
          </div>
          <div className="text-2xs text-yellow-300/60">Needs Analysis</div>
        </div>
      </div>

      {/* Evidence list */}
      {evidence.length === 0 ? (
        <div className="p-8 text-center bg-surface-900 rounded-lg border border-dashed border-surface-700">
          <Link2 className="w-12 h-12 mx-auto mb-4 text-surface-600" />
          <p className="text-surface-400 mb-2">No evidence linked yet</p>
          <p className="text-sm text-surface-500">
            Link evidence to strengthen or challenge this hypothesis
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence mode="popLayout">
            {evidence.map((item) => (
              <EvidenceLinkItem
                key={item.id}
                evidence={item}
                onUnlink={
                  isEditable && onUnlinkEvidence
                    ? () => onUnlinkEvidence(item.id)
                    : undefined
                }
                onView={
                  onViewEvidence ? () => onViewEvidence(item.id) : undefined
                }
                isEditable={isEditable}
              />
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}

export default EvidenceLinks;
