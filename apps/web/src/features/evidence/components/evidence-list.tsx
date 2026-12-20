"use client";

/**
 * Evidence List Component
 * Displays a list of evidence items with filtering and pagination
 */

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Grid, List, Plus, FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import { EvidenceCard, EvidenceCardSkeleton } from "./evidence-card";
import { EvidenceFilters } from "./evidence-filters";
import { useEvidence, type UseEvidenceFilters } from "../hooks";
import type { Evidence } from "@vero/core";

interface EvidenceListProps {
  caseId: string;
  onEvidenceSelect?: (evidence: Evidence) => void;
  onUploadClick?: () => void;
  selectedEvidenceId?: string;
  className?: string;
}

export function EvidenceList({
  caseId,
  onEvidenceSelect,
  onUploadClick,
  selectedEvidenceId,
  className,
}: EvidenceListProps) {
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [filters, setFilters] = useState<UseEvidenceFilters>({});

  const {
    evidence,
    total,
    page,
    limit,
    isLoading,
    isError,
    error,
    refetch,
    prefetchNextPage,
  } = useEvidence(caseId, filters);

  const totalPages = Math.ceil(total / limit);

  const handleFilterChange = (newFilters: UseEvidenceFilters) => {
    setFilters({ ...newFilters, page: 1 });
  };

  const handlePageChange = (newPage: number) => {
    setFilters((prev) => ({ ...prev, page: newPage }));
    prefetchNextPage();
  };

  if (isError) {
    return (
      <div
        className={cn(
          "rounded-lg border border-red-700 bg-red-900/20 p-6",
          className,
        )}
      >
        <h3 className="font-medium text-red-400">Failed to load evidence</h3>
        <p className="mt-1 text-sm text-red-400/70">
          {error?.message || "An unexpected error occurred"}
        </p>
        <button
          onClick={() => refetch()}
          className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className={cn("space-y-4", className)}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h2 className="text-lg font-semibold text-text-primary">Evidence</h2>
          <span className="rounded-full bg-surface-hover px-2.5 py-0.5 text-sm text-text-muted">
            {total} items
          </span>
        </div>
        <div className="flex items-center gap-2">
          {/* View mode toggle */}
          <div className="flex rounded-lg border border-border bg-surface p-1">
            <button
              onClick={() => setViewMode("grid")}
              className={cn(
                "rounded p-1.5",
                viewMode === "grid"
                  ? "bg-surface-hover text-text-primary"
                  : "text-text-muted hover:text-text-secondary",
              )}
            >
              <Grid size={16} />
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={cn(
                "rounded p-1.5",
                viewMode === "list"
                  ? "bg-surface-hover text-text-primary"
                  : "text-text-muted hover:text-text-secondary",
              )}
            >
              <List size={16} />
            </button>
          </div>
          {/* Upload button */}
          <button
            onClick={onUploadClick}
            className={cn(
              "inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white",
              "transition-colors hover:bg-emerald-700",
            )}
          >
            <Plus size={16} />
            Add Evidence
          </button>
        </div>
      </div>

      {/* Filters */}
      <EvidenceFilters filters={filters} onChange={handleFilterChange} />

      {/* Evidence grid/list */}
      {isLoading ? (
        <div
          className={cn(
            viewMode === "grid"
              ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
              : "space-y-3",
          )}
        >
          {Array.from({ length: 6 }).map((_, i) => (
            <EvidenceCardSkeleton key={i} />
          ))}
        </div>
      ) : evidence.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center justify-center rounded-lg border border-border bg-surface/50 py-16"
        >
          <FileText size={48} className="text-text-muted" />
          <h3 className="mt-4 font-medium text-text-secondary">No evidence found</h3>
          <p className="mt-1 text-sm text-text-muted">
            {Object.keys(filters).length > 1
              ? "Try adjusting your filters"
              : "Start by adding your first piece of evidence"}
          </p>
          {Object.keys(filters).length <= 1 && (
            <button
              onClick={onUploadClick}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
            >
              <Plus size={16} />
              Add Evidence
            </button>
          )}
        </motion.div>
      ) : (
        <AnimatePresence mode="popLayout">
          <div
            className={cn(
              viewMode === "grid"
                ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
                : "space-y-3",
            )}
          >
            {evidence.map((item) => (
              <EvidenceCard
                key={item.id}
                evidence={item}
                onClick={() => onEvidenceSelect?.(item)}
                isSelected={selectedEvidenceId === item.id}
              />
            ))}
          </div>
        </AnimatePresence>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-border pt-4">
          <p className="text-sm text-text-muted">
            Showing {(page - 1) * limit + 1} to {Math.min(page * limit, total)}{" "}
            of {total} items
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => handlePageChange(page - 1)}
              disabled={page === 1}
              className={cn(
                "rounded-lg bg-surface-hover px-3 py-1.5 text-sm font-medium",
                "disabled:cursor-not-allowed disabled:opacity-50",
                page > 1 && "hover:bg-surface-secondary",
              )}
            >
              Previous
            </button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              let pageNum: number;
              if (totalPages <= 5) {
                pageNum = i + 1;
              } else if (page <= 3) {
                pageNum = i + 1;
              } else if (page >= totalPages - 2) {
                pageNum = totalPages - 4 + i;
              } else {
                pageNum = page - 2 + i;
              }
              return (
                <button
                  key={pageNum}
                  onClick={() => handlePageChange(pageNum)}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-sm font-medium",
                    page === pageNum
                      ? "bg-emerald-600 text-white"
                      : "bg-surface-hover text-text-secondary hover:bg-surface-secondary",
                  )}
                >
                  {pageNum}
                </button>
              );
            })}
            <button
              onClick={() => handlePageChange(page + 1)}
              disabled={page === totalPages}
              className={cn(
                "rounded-lg bg-surface-hover px-3 py-1.5 text-sm font-medium",
                "disabled:cursor-not-allowed disabled:opacity-50",
                page < totalPages && "hover:bg-surface-secondary",
              )}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default EvidenceList;
