"use client";

/**
 * Cases List Page
 * Neo-Noir Glass Monitor design system
 */

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import {
  Plus,
  Search,
  Filter,
  ChevronDown,
  X,
  FolderOpen,
  LayoutGrid,
  List,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { CaseCard, CaseCardSkeleton } from "@/features/cases/components";
import { useCases, type UseCasesFilters } from "@/features/cases/hooks";
import type { CaseStatus, CasePriority } from "@vero/core";

const statuses: { value: CaseStatus | ""; label: string }[] = [
  { value: "", label: "All Statuses" },
  { value: "DRAFT", label: "Draft" },
  { value: "ACTIVE", label: "Active" },
  { value: "CLOSED", label: "Closed" },
  { value: "ARCHIVED", label: "Archived" },
];

const priorities: { value: CasePriority | ""; label: string }[] = [
  { value: "", label: "All Priorities" },
  { value: "LOW", label: "Low" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HIGH", label: "High" },
  { value: "CRITICAL", label: "Critical" },
];

export default function CasesPage() {
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<UseCasesFilters>({});
  const [searchValue, setSearchValue] = useState("");

  const {
    cases,
    total,
    page,
    limit,
    isLoading,
    isError,
    error,
    refetch,
    prefetchNextPage,
  } = useCases(filters);

  const totalPages = Math.ceil(total / limit);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setFilters((prev) => ({
      ...prev,
      search: searchValue || undefined,
      page: 1,
    }));
  };

  const handleStatusChange = (status: CaseStatus | "") => {
    setFilters((prev) => ({ ...prev, status: status || undefined, page: 1 }));
  };

  const handlePriorityChange = (priority: CasePriority | "") => {
    setFilters((prev) => ({
      ...prev,
      priority: priority || undefined,
      page: 1,
    }));
  };

  const handlePageChange = (newPage: number) => {
    setFilters((prev) => ({ ...prev, page: newPage }));
    prefetchNextPage();
  };

  const handleClearFilters = () => {
    setSearchValue("");
    setFilters({});
  };

  const activeFilterCount = [
    filters.status,
    filters.priority,
    filters.search,
  ].filter(Boolean).length;

  return (
    <div style={{ minHeight: "100vh" }}>
      {/* Header */}
      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 20,
          borderBottom: "1px solid var(--glass-border)",
          background:
            "linear-gradient(180deg, rgba(13,14,18,0.98) 0%, rgba(10,11,14,0.96) 100%)",
        }}
      >
        <div
          style={{ maxWidth: "1200px", margin: "0 auto", padding: "16px 24px" }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div>
              <h1
                style={{
                  fontSize: "20px",
                  fontWeight: 700,
                  color: "var(--text-primary)",
                }}
              >
                Cases
              </h1>
              <p
                style={{
                  marginTop: "4px",
                  fontSize: "12px",
                  color: "var(--text-muted)",
                }}
              >
                Manage investigation cases and their evidence
              </p>
            </div>
            <Link
              href="/cases/new"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                borderRadius: "var(--radius-md)",
                background: "var(--accent-teal)",
                padding: "8px 16px",
                fontSize: "13px",
                fontWeight: 600,
                color: "#0a0b0e",
                textDecoration: "none",
                transition: "opacity var(--transition-fast)",
              }}
              onMouseOver={(e) => (e.currentTarget.style.opacity = "0.85")}
              onMouseOut={(e) => (e.currentTarget.style.opacity = "1")}
            >
              <Plus size={16} />
              New Case
            </Link>
          </div>

          {/* Search and filters */}
          <div
            style={{
              marginTop: "12px",
              display: "flex",
              alignItems: "center",
              gap: "10px",
            }}
          >
            <form
              onSubmit={handleSearch}
              style={{ position: "relative", flex: 1, maxWidth: "360px" }}
            >
              <Search
                size={14}
                style={{
                  position: "absolute",
                  left: "12px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "var(--text-muted)",
                }}
              />
              <input
                type="text"
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                placeholder="Search cases..."
                style={{
                  width: "100%",
                  borderRadius: "var(--radius-md)",
                  border: "1px solid var(--glass-border)",
                  background: "rgba(255,255,255,0.03)",
                  padding: "8px 12px 8px 36px",
                  fontSize: "13px",
                  color: "var(--text-primary)",
                  outline: "none",
                }}
                onFocus={(e) =>
                  (e.currentTarget.style.borderColor = "var(--border-teal)")
                }
                onBlur={(e) =>
                  (e.currentTarget.style.borderColor = "var(--glass-border)")
                }
              />
            </form>

            <button
              onClick={() => setShowFilters(!showFilters)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                borderRadius: "var(--radius-md)",
                border: `1px solid ${showFilters || activeFilterCount > 0 ? "var(--border-teal)" : "var(--glass-border)"}`,
                background:
                  showFilters || activeFilterCount > 0
                    ? "var(--accent-teal-dim)"
                    : "rgba(255,255,255,0.03)",
                padding: "8px 14px",
                fontSize: "13px",
                fontWeight: 500,
                color:
                  showFilters || activeFilterCount > 0
                    ? "var(--accent-teal)"
                    : "var(--text-secondary)",
                cursor: "pointer",
                transition: "all var(--transition-fast)",
              }}
            >
              <Filter size={14} />
              Filters
              {activeFilterCount > 0 && (
                <span
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "18px",
                    height: "18px",
                    borderRadius: "50%",
                    background: "var(--accent-teal)",
                    fontSize: "10px",
                    fontWeight: 700,
                    color: "#0a0b0e",
                  }}
                >
                  {activeFilterCount}
                </span>
              )}
              <ChevronDown
                size={14}
                style={{
                  transform: showFilters ? "rotate(180deg)" : "none",
                  transition: "transform var(--transition-fast)",
                }}
              />
            </button>

            {activeFilterCount > 0 && (
              <button
                onClick={handleClearFilters}
                style={{
                  fontSize: "12px",
                  color: "var(--text-muted)",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                }}
              >
                Clear all
              </button>
            )}

            <div
              style={{
                marginLeft: "auto",
                display: "flex",
                borderRadius: "var(--radius-md)",
                border: "1px solid var(--glass-border)",
                background: "rgba(255,255,255,0.02)",
                padding: "3px",
                gap: "2px",
              }}
            >
              {(["grid", "list"] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setViewMode(mode)}
                  style={{
                    borderRadius: "var(--radius-sm)",
                    padding: "5px",
                    border: "none",
                    background:
                      viewMode === mode
                        ? "rgba(255,255,255,0.08)"
                        : "transparent",
                    color:
                      viewMode === mode
                        ? "var(--text-primary)"
                        : "var(--text-muted)",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {mode === "grid" ? (
                    <LayoutGrid size={15} />
                  ) : (
                    <List size={15} />
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Filter panel */}
          <AnimatePresence>
            {showFilters && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                style={{ overflow: "hidden" }}
              >
                <div
                  style={{
                    marginTop: "12px",
                    borderRadius: "var(--radius-md)",
                    border: "1px solid var(--glass-border)",
                    background: "rgba(255,255,255,0.02)",
                    padding: "14px",
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "14px",
                  }}
                >
                  {[
                    {
                      label: "Status",
                      value: filters.status || "",
                      options: statuses,
                      onChange: (v: string) =>
                        handleStatusChange(v as CaseStatus | ""),
                    },
                    {
                      label: "Priority",
                      value: filters.priority || "",
                      options: priorities,
                      onChange: (v: string) =>
                        handlePriorityChange(v as CasePriority | ""),
                    },
                  ].map(({ label, value, options, onChange }) => (
                    <div key={label}>
                      <label
                        style={{
                          display: "block",
                          marginBottom: "6px",
                          fontSize: "11px",
                          fontWeight: 600,
                          color: "var(--text-muted)",
                          textTransform: "uppercase",
                          letterSpacing: "0.08em",
                        }}
                      >
                        {label}
                      </label>
                      <select
                        value={value}
                        onChange={(e) => onChange(e.target.value)}
                        style={{
                          width: "100%",
                          borderRadius: "var(--radius-sm)",
                          border: "1px solid var(--glass-border)",
                          background: "rgba(255,255,255,0.04)",
                          padding: "7px 10px",
                          fontSize: "13px",
                          color: "var(--text-primary)",
                          outline: "none",
                        }}
                      >
                        {options.map((opt) => (
                          <option
                            key={opt.value}
                            value={opt.value}
                            style={{ background: "var(--bg-panel)" }}
                          >
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* Content */}
      <main style={{ maxWidth: "1200px", margin: "0 auto", padding: "24px" }}>
        {/* Error state */}
        {isError && (
          <div
            style={{
              borderRadius: "var(--radius-md)",
              border: "1px solid rgba(239,68,68,0.3)",
              background: "rgba(239,68,68,0.06)",
              padding: "20px",
            }}
          >
            <h3 style={{ fontWeight: 600, color: "#ef4444" }}>
              Failed to load cases
            </h3>
            <p
              style={{
                marginTop: "4px",
                fontSize: "13px",
                color: "rgba(239,68,68,0.7)",
              }}
            >
              {(error as Error)?.message || "An unexpected error occurred"}
            </p>
            <button
              onClick={() => refetch()}
              style={{
                marginTop: "14px",
                borderRadius: "var(--radius-md)",
                background: "rgba(239,68,68,0.8)",
                padding: "8px 16px",
                fontSize: "13px",
                fontWeight: 500,
                color: "#fff",
                border: "none",
                cursor: "pointer",
              }}
            >
              Retry
            </button>
          </div>
        )}

        {/* Loading state */}
        {isLoading && (
          <div
            className={
              viewMode === "grid"
                ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
                : "space-y-3"
            }
          >
            {Array.from({ length: 6 }).map((_, i) => (
              <CaseCardSkeleton
                key={i}
                variant={viewMode === "list" ? "compact" : "default"}
              />
            ))}
          </div>
        )}

        {/* Empty state */}
        {!isLoading && !isError && cases.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              padding: "64px 0",
            }}
          >
            <FolderOpen size={56} style={{ color: "var(--text-disabled)" }} />
            <h3
              style={{
                marginTop: "16px",
                fontSize: "16px",
                fontWeight: 500,
                color: "var(--text-secondary)",
              }}
            >
              No cases found
            </h3>
            <p
              style={{
                marginTop: "4px",
                fontSize: "13px",
                color: "var(--text-muted)",
              }}
            >
              {activeFilterCount > 0
                ? "Try adjusting your filters"
                : "Create your first investigation case to get started"}
            </p>
            {activeFilterCount === 0 && (
              <Link
                href="/cases/new"
                style={{
                  marginTop: "16px",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  borderRadius: "var(--radius-md)",
                  background: "var(--accent-teal)",
                  padding: "8px 16px",
                  fontSize: "13px",
                  fontWeight: 600,
                  color: "#0a0b0e",
                  textDecoration: "none",
                }}
              >
                <Plus size={16} />
                Create Case
              </Link>
            )}
          </motion.div>
        )}

        {/* Cases grid/list */}
        {!isLoading && !isError && cases.length > 0 && (
          <>
            <div
              style={{
                marginBottom: "14px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                Showing {(page - 1) * limit + 1} to{" "}
                {Math.min(page * limit, total)} of {total} cases
              </p>
            </div>

            <AnimatePresence mode="popLayout">
              <div
                className={cn(
                  viewMode === "grid"
                    ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
                    : "space-y-3",
                )}
              >
                {cases.map((caseData) => (
                  <CaseCard
                    key={caseData.id}
                    caseData={caseData}
                    variant={viewMode === "list" ? "compact" : "default"}
                  />
                ))}
              </div>
            </AnimatePresence>

            {/* Pagination */}
            {totalPages > 1 && (
              <div
                style={{
                  marginTop: "28px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                }}
              >
                {[
                  {
                    label: "Previous",
                    disabled: page === 1,
                    onClick: () => handlePageChange(page - 1),
                  },
                  ...Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNum: number;
                    if (totalPages <= 5) pageNum = i + 1;
                    else if (page <= 3) pageNum = i + 1;
                    else if (page >= totalPages - 2)
                      pageNum = totalPages - 4 + i;
                    else pageNum = page - 2 + i;
                    return {
                      label: String(pageNum),
                      pageNum,
                      isPage: true,
                      active: page === pageNum,
                      onClick: () => handlePageChange(pageNum),
                    };
                  }),
                  {
                    label: "Next",
                    disabled: page === totalPages,
                    onClick: () => handlePageChange(page + 1),
                  },
                ].map((btn, i) => (
                  <button
                    key={i}
                    onClick={btn.onClick}
                    disabled={"disabled" in btn ? btn.disabled : false}
                    style={{
                      borderRadius: "var(--radius-sm)",
                      background:
                        "active" in btn && btn.active
                          ? "var(--accent-teal)"
                          : "rgba(255,255,255,0.04)",
                      padding: "6px 12px",
                      fontSize: "12px",
                      fontWeight: 500,
                      color:
                        "active" in btn && btn.active
                          ? "#0a0b0e"
                          : "var(--text-secondary)",
                      border: "1px solid var(--glass-border)",
                      cursor:
                        "disabled" in btn && btn.disabled
                          ? "not-allowed"
                          : "pointer",
                      opacity: "disabled" in btn && btn.disabled ? 0.4 : 1,
                    }}
                  >
                    {btn.label}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
