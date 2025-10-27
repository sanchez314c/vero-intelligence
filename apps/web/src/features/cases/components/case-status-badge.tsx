"use client";

/**
 * Case Status Badge Component
 * Displays case status with appropriate styling
 */

import { motion } from "framer-motion";
import { FileEdit, FolderOpen, CheckCircle, Archive } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CaseStatus, CasePriority } from "@vero/core";

interface CaseStatusBadgeProps {
  status: CaseStatus;
  size?: "sm" | "md" | "lg";
  showIcon?: boolean;
  className?: string;
}

const statusConfig: Record<
  CaseStatus,
  {
    label: string;
    bgClass: string;
    textClass: string;
    borderClass: string;
    icon: typeof FileEdit;
  }
> = {
  DRAFT: {
    label: "Draft",
    bgClass: "bg-slate-800",
    textClass: "text-slate-300",
    borderClass: "border-slate-600",
    icon: FileEdit,
  },
  ACTIVE: {
    label: "Active",
    bgClass: "bg-emerald-900/50",
    textClass: "text-emerald-400",
    borderClass: "border-emerald-700",
    icon: FolderOpen,
  },
  CLOSED: {
    label: "Closed",
    bgClass: "bg-blue-900/50",
    textClass: "text-blue-400",
    borderClass: "border-blue-700",
    icon: CheckCircle,
  },
  ARCHIVED: {
    label: "Archived",
    bgClass: "bg-amber-900/50",
    textClass: "text-amber-400",
    borderClass: "border-amber-700",
    icon: Archive,
  },
};

const sizeClasses = {
  sm: "px-2 py-0.5 text-xs gap-1",
  md: "px-2.5 py-1 text-sm gap-1.5",
  lg: "px-3 py-1.5 text-base gap-2",
};

const iconSizes = {
  sm: 12,
  md: 14,
  lg: 16,
};

export function CaseStatusBadge({
  status,
  size = "md",
  showIcon = true,
  className,
}: CaseStatusBadgeProps) {
  const config = statusConfig[status];
  const Icon = config.icon;

  return (
    <motion.span
      initial={{ scale: 0.95, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className={cn(
        "inline-flex items-center rounded-full border font-medium",
        config.bgClass,
        config.textClass,
        config.borderClass,
        sizeClasses[size],
        className,
      )}
    >
      {showIcon && <Icon size={iconSizes[size]} className="flex-shrink-0" />}
      {config.label}
    </motion.span>
  );
}

interface CasePriorityBadgeProps {
  priority: CasePriority;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const priorityConfig: Record<
  CasePriority,
  {
    label: string;
    bgClass: string;
    textClass: string;
    borderClass: string;
  }
> = {
  LOW: {
    label: "Low",
    bgClass: "bg-slate-800",
    textClass: "text-slate-400",
    borderClass: "border-slate-600",
  },
  MEDIUM: {
    label: "Medium",
    bgClass: "bg-yellow-900/50",
    textClass: "text-yellow-400",
    borderClass: "border-yellow-700",
  },
  HIGH: {
    label: "High",
    bgClass: "bg-orange-900/50",
    textClass: "text-orange-400",
    borderClass: "border-orange-700",
  },
  CRITICAL: {
    label: "Critical",
    bgClass: "bg-red-900/50",
    textClass: "text-red-400",
    borderClass: "border-red-700",
  },
};

export function CasePriorityBadge({
  priority,
  size = "md",
  className,
}: CasePriorityBadgeProps) {
  const config = priorityConfig[priority];

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border font-medium",
        config.bgClass,
        config.textClass,
        config.borderClass,
        sizeClasses[size],
        className,
      )}
    >
      {config.label}
    </span>
  );
}

export default CaseStatusBadge;
