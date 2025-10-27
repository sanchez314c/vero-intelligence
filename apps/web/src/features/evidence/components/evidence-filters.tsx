"use client";

/**
 * Evidence Filters Component
 * Filter controls for evidence type and reliability
 */

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Filter, X, Search, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { UseEvidenceFilters } from "../hooks";
import type { EvidenceType, EvidenceReliability } from "@vero/core";

interface EvidenceFiltersProps {
  filters: UseEvidenceFilters;
  onChange: (filters: UseEvidenceFilters) => void;
  className?: string;
}

const evidenceTypes: { value: EvidenceType; label: string }[] = [
  { value: "DOCUMENT", label: "Document" },
  { value: "IMAGE", label: "Image" },
  { value: "VIDEO", label: "Video" },
  { value: "AUDIO", label: "Audio" },
  { value: "TEXT", label: "Text" },
  { value: "LINK", label: "Link" },
];

const reliabilities: { value: EvidenceReliability; label: string }[] = [
  { value: "UNVERIFIED", label: "Unverified" },
  { value: "LOW", label: "Low" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HIGH", label: "High" },
  { value: "CONFIRMED", label: "Confirmed" },
];

export function EvidenceFilters({
  filters,
  onChange,
  className,
}: EvidenceFiltersProps) {
  const [showFilters, setShowFilters] = useState(false);
  const [searchValue, setSearchValue] = useState(filters.search || "");

  const activeFilterCount = [
    filters.type,
    filters.reliability,
    filters.search,
  ].filter(Boolean).length;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onChange({ ...filters, search: searchValue || undefined });
  };

  const handleTypeChange = (type: EvidenceType | undefined) => {
    onChange({ ...filters, type });
  };

  const handleReliabilityChange = (
    reliability: EvidenceReliability | undefined,
  ) => {
    onChange({ ...filters, reliability });
  };

  const handleClearFilters = () => {
    setSearchValue("");
    onChange({});
  };

  return (
    <div className={cn("space-y-3", className)}>
      {/* Search and filter toggle */}
      <div className="flex items-center gap-3">
        <form onSubmit={handleSearchSubmit} className="relative flex-1">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
          />
          <input
            type="text"
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            placeholder="Search evidence..."
            className={cn(
              "w-full rounded-lg border border-slate-700 bg-slate-800 py-2 pl-10 pr-4 text-sm text-slate-100",
              "placeholder:text-slate-500",
              "focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500",
            )}
          />
        </form>

        <button
          onClick={() => setShowFilters(!showFilters)}
          className={cn(
            "inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium",
            "transition-colors",
            showFilters || activeFilterCount > 0
              ? "border-emerald-600 bg-emerald-900/30 text-emerald-400"
              : "border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700",
          )}
        >
          <Filter size={16} />
          Filters
          {activeFilterCount > 0 && (
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-xs text-white">
              {activeFilterCount}
            </span>
          )}
          <ChevronDown
            size={16}
            className={cn("transition-transform", showFilters && "rotate-180")}
          />
        </button>

        {activeFilterCount > 0 && (
          <button
            onClick={handleClearFilters}
            className="text-sm text-slate-400 hover:text-slate-300"
          >
            Clear all
          </button>
        )}
      </div>

      {/* Filter panel */}
      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="rounded-lg border border-slate-700 bg-slate-800/50 p-4">
              <div className="grid gap-6 sm:grid-cols-2">
                {/* Type filter */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-300">
                    Evidence Type
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {evidenceTypes.map((type) => (
                      <button
                        key={type.value}
                        onClick={() =>
                          handleTypeChange(
                            filters.type === type.value
                              ? undefined
                              : type.value,
                          )
                        }
                        className={cn(
                          "rounded-full border px-3 py-1 text-sm transition-colors",
                          filters.type === type.value
                            ? "border-emerald-600 bg-emerald-900/30 text-emerald-400"
                            : "border-slate-600 text-slate-400 hover:border-slate-500 hover:text-slate-300",
                        )}
                      >
                        {type.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Reliability filter */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-300">
                    Reliability
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {reliabilities.map((reliability) => (
                      <button
                        key={reliability.value}
                        onClick={() =>
                          handleReliabilityChange(
                            filters.reliability === reliability.value
                              ? undefined
                              : reliability.value,
                          )
                        }
                        className={cn(
                          "rounded-full border px-3 py-1 text-sm transition-colors",
                          filters.reliability === reliability.value
                            ? "border-emerald-600 bg-emerald-900/30 text-emerald-400"
                            : "border-slate-600 text-slate-400 hover:border-slate-500 hover:text-slate-300",
                        )}
                      >
                        {reliability.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Active filters display */}
      {!showFilters && activeFilterCount > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {filters.type && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-700 px-3 py-1 text-sm text-slate-300">
              Type: {evidenceTypes.find((t) => t.value === filters.type)?.label}
              <button
                onClick={() => handleTypeChange(undefined)}
                className="rounded-full p-0.5 hover:bg-slate-600"
              >
                <X size={12} />
              </button>
            </span>
          )}
          {filters.reliability && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-700 px-3 py-1 text-sm text-slate-300">
              Reliability:{" "}
              {
                reliabilities.find((r) => r.value === filters.reliability)
                  ?.label
              }
              <button
                onClick={() => handleReliabilityChange(undefined)}
                className="rounded-full p-0.5 hover:bg-slate-600"
              >
                <X size={12} />
              </button>
            </span>
          )}
          {filters.search && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-700 px-3 py-1 text-sm text-slate-300">
              Search: "{filters.search}"
              <button
                onClick={() => {
                  setSearchValue("");
                  onChange({ ...filters, search: undefined });
                }}
                className="rounded-full p-0.5 hover:bg-slate-600"
              >
                <X size={12} />
              </button>
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export default EvidenceFilters;
