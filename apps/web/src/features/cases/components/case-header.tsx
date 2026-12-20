"use client";

/**
 * Case Header Component
 * Displays case title, status, and actions in detail view
 */

import { useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import {
  ArrowLeft,
  Edit2,
  Trash2,
  MoreVertical,
  Share2,
  Archive,
  Play,
  CheckCircle,
} from "lucide-react";
import { cn, formatDate, formatRelativeTime } from "@/lib/utils";
import { CaseStatusBadge, CasePriorityBadge } from "./case-status-badge";
import { useUpdateCase, useDeleteCase } from "../hooks";
import type { CaseWithRelations, CaseStatus } from "@vero/core";

interface CaseHeaderProps {
  caseData: CaseWithRelations;
  onEdit?: () => void;
  className?: string;
}

export function CaseHeader({ caseData, onEdit, className }: CaseHeaderProps) {
  const [showMenu, setShowMenu] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const { updateCase, isUpdating } = useUpdateCase(caseData.id);
  const { deleteCase, isDeleting } = useDeleteCase({
    onSuccess: () => {
      window.location.href = "/cases";
    },
  });

  const handleStatusChange = (newStatus: CaseStatus) => {
    updateCase({ status: newStatus });
    setShowMenu(false);
  };

  const handleDelete = () => {
    deleteCase(caseData.id);
    setShowDeleteConfirm(false);
  };

  const statusActions: {
    status: CaseStatus;
    label: string;
    icon: typeof Play;
  }[] = [
    { status: "ACTIVE", label: "Activate", icon: Play },
    { status: "CLOSED", label: "Close", icon: CheckCircle },
    { status: "ARCHIVED", label: "Archive", icon: Archive },
  ];

  const availableActions = statusActions.filter(
    (action) => action.status !== caseData.status,
  );

  return (
    <header
      className={cn(
        "border-b border-border bg-background px-6 py-4",
        className,
      )}
    >
      {/* Back navigation */}
      <div className="mb-4">
        <Link
          href="/cases"
          className="inline-flex items-center gap-2 text-sm text-text-muted transition-colors hover:text-text-primary"
        >
          <ArrowLeft size={16} />
          Back to Cases
        </Link>
      </div>

      <div className="flex items-start justify-between gap-4">
        {/* Title and meta */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-text-primary">
              {caseData.title}
            </h1>
            <CaseStatusBadge status={caseData.status} />
            <CasePriorityBadge priority={caseData.priority} />
          </div>

          {caseData.description && (
            <p className="mt-2 max-w-3xl text-text-muted">
              {caseData.description}
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-text-muted">
            <span>Created {formatDate(caseData.createdAt)}</span>
            <span className="text-text-muted">|</span>
            <span>Updated {formatRelativeTime(caseData.updatedAt)}</span>
            {caseData.dueDate && (
              <>
                <span className="text-text-muted">|</span>
                <span
                  className={cn(
                    new Date(caseData.dueDate) < new Date() && "text-red-400",
                  )}
                >
                  Due {formatDate(caseData.dueDate)}
                </span>
              </>
            )}
          </div>

          {/* Tags */}
          {caseData.tags && caseData.tags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {caseData.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-surface px-2.5 py-0.5 text-xs text-text-muted"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={onEdit}
            className={cn(
              "inline-flex items-center gap-2 rounded-lg bg-surface px-4 py-2 text-sm font-medium text-text-secondary",
              "transition-colors hover:bg-surface-hover focus:outline-none focus:ring-2 focus:ring-primary",
            )}
          >
            <Edit2 size={16} />
            Edit
          </button>

          <button
            className={cn(
              "inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white",
              "transition-colors hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500",
            )}
          >
            <Share2 size={16} />
            Share
          </button>

          {/* More actions menu */}
          <div className="relative">
            <button
              onClick={() => setShowMenu(!showMenu)}
              className={cn(
                "rounded-lg bg-surface p-2",
                "transition-colors hover:bg-surface-hover focus:outline-none focus:ring-2 focus:ring-primary",
              )}
            >
              <MoreVertical size={20} className="text-text-muted" />
            </button>

            {showMenu && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setShowMenu(false)}
                />
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="absolute right-0 top-full z-50 mt-2 w-48 rounded-lg border border-border bg-surface py-1 shadow-xl"
                >
                  {availableActions.map((action) => (
                    <button
                      key={action.status}
                      onClick={() => handleStatusChange(action.status)}
                      disabled={isUpdating}
                      className={cn(
                        "flex w-full items-center gap-2 px-4 py-2 text-sm text-text-secondary",
                        "transition-colors hover:bg-surface-hover",
                        isUpdating && "opacity-50",
                      )}
                    >
                      <action.icon size={16} />
                      {action.label} Case
                    </button>
                  ))}
                  <div className="my-1 border-t border-border" />
                  <button
                    onClick={() => {
                      setShowMenu(false);
                      setShowDeleteConfirm(true);
                    }}
                    className="flex w-full items-center gap-2 px-4 py-2 text-sm text-red-400 transition-colors hover:bg-surface-hover"
                  >
                    <Trash2 size={16} />
                    Delete Case
                  </button>
                </motion.div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Delete confirmation modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md rounded-lg border border-border bg-surface p-6"
          >
            <h3 className="text-lg font-semibold text-text-primary">
              Delete Case
            </h3>
            <p className="mt-2 text-sm text-text-muted">
              Are you sure you want to delete "{caseData.title}"? This action
              cannot be undone and will permanently remove all associated
              evidence and hypotheses.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="rounded-lg bg-surface-hover px-4 py-2 text-sm font-medium text-text-secondary hover:bg-surface-secondary"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={isDeleting}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {isDeleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </header>
  );
}

// Loading skeleton
export function CaseHeaderSkeleton() {
  return (
    <header className="animate-pulse border-b border-border bg-background px-6 py-4">
      <div className="mb-4">
        <div className="h-4 w-24 rounded bg-surface-hover" />
      </div>
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <div className="h-8 w-64 rounded bg-surface-hover" />
            <div className="h-6 w-20 rounded-full bg-surface-hover" />
            <div className="h-6 w-16 rounded-full bg-surface-hover" />
          </div>
          <div className="mt-2 h-4 w-full max-w-2xl rounded bg-surface-hover" />
          <div className="mt-3 flex gap-4">
            <div className="h-4 w-32 rounded bg-surface-hover" />
            <div className="h-4 w-28 rounded bg-surface-hover" />
          </div>
        </div>
        <div className="flex gap-2">
          <div className="h-10 w-20 rounded-lg bg-surface-hover" />
          <div className="h-10 w-24 rounded-lg bg-surface-hover" />
          <div className="h-10 w-10 rounded-lg bg-surface-hover" />
        </div>
      </div>
    </header>
  );
}

export default CaseHeader;
