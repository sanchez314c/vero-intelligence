/**
 * Hypotheses List Page
 * View and manage hypotheses for a case
 */

"use client";

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Plus,
  Grid,
  List,
  Search,
  Filter,
  Lightbulb,
  AlertCircle,
  Loader2,
  X,
  SlidersHorizontal,
  LayoutGrid,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  useHypotheses,
  Hypothesis,
} from "@/features/hypothesis/hooks/use-hypotheses";
import {
  HypothesisCard,
  HypothesisForm,
  HypothesisMatrix,
  ACHMatrixData,
} from "@/features/hypothesis/components";

type ViewMode = "grid" | "list" | "matrix";
type FilterStatus = "ALL" | "DRAFT" | "ACTIVE" | "VALIDATED" | "REFUTED";

export default function HypothesesPage(): React.ReactElement {
  const params = useParams();
  const router = useRouter();
  const caseId = params.id as string;

  const [viewMode, setViewMode] = React.useState<ViewMode>("grid");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [filterStatus, setFilterStatus] = React.useState<FilterStatus>("ALL");
  const [showCreateForm, setShowCreateForm] = React.useState(false);

  // Fetch hypotheses
  const {
    hypotheses,
    isLoading,
    isError,
    error,
    createHypothesis,
    isCreating,
  } = useHypotheses({ caseId, enabled: !!caseId });

  // Filter and search hypotheses
  const filteredHypotheses = React.useMemo(() => {
    return hypotheses.filter((h) => {
      // Status filter
      if (filterStatus !== "ALL" && h.status !== filterStatus) {
        return false;
      }

      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        return (
          h.statement.toLowerCase().includes(query) ||
          h.rationale?.toLowerCase().includes(query) ||
          h.tags.some((t) => t.toLowerCase().includes(query))
        );
      }

      return true;
    });
  }, [hypotheses, filterStatus, searchQuery]);

  // Generate ACH matrix data
  const matrixData: ACHMatrixData = React.useMemo(() => {
    // This would be fetched from the API in a real app
    const activeHypotheses = hypotheses.filter(
      (h) => h.status === "ACTIVE" || h.status === "DRAFT",
    );

    // Collect all unique evidence IDs
    const evidenceMap = new Map<
      string,
      { id: string; title: string; type: string; reliability: string }
    >();
    activeHypotheses.forEach((h) => {
      h.evidenceLinks.forEach((link) => {
        if (!evidenceMap.has(link.evidenceId)) {
          evidenceMap.set(link.evidenceId, {
            id: link.evidenceId,
            title: `Evidence ${link.evidenceId.slice(0, 8)}`,
            type: "DOCUMENT",
            reliability: "MEDIUM",
          });
        }
      });
    });

    // Generate cells
    const cells = activeHypotheses.flatMap((h) =>
      h.evidenceLinks.map((link) => ({
        hypothesisId: h.id,
        evidenceId: link.evidenceId,
        consistency:
          link.relationType === "SUPPORTS"
            ? ("CONSISTENT" as const)
            : link.relationType === "CONTRADICTS"
              ? ("INCONSISTENT" as const)
              : ("NEUTRAL" as const),
        weight: link.strength,
      })),
    );

    // Calculate scores
    const scores: Record<string, number> = {};
    activeHypotheses.forEach((h) => {
      scores[h.id] = h.confidence ?? 0.5;
    });

    return {
      hypotheses: activeHypotheses.map((h) => ({
        id: h.id,
        statement: h.statement,
        confidence: h.confidence,
      })),
      evidence: Array.from(evidenceMap.values()),
      cells,
      scores,
    };
  }, [hypotheses]);

  // Handle create hypothesis
  const handleCreate = async (data: {
    statement: string;
    rationale?: string;
    status?: "DRAFT" | "ACTIVE" | "VALIDATED" | "REFUTED";
    confidence?: number;
    tags?: string[];
  }) => {
    await createHypothesis(data);
    setShowCreateForm(false);
  };

  // Handle hypothesis click
  const handleHypothesisClick = (hypothesis: Hypothesis) => {
    router.push(`/cases/${caseId}/hypotheses/${hypothesis.id}`);
  };

  // Handle challenge
  const handleChallenge = (hypothesis: Hypothesis) => {
    router.push(`/cases/${caseId}/challenge?hypothesis=${hypothesis.id}`);
  };

  // Status filter options
  const statusOptions: { value: FilterStatus; label: string }[] = [
    { value: "ALL", label: "All" },
    { value: "DRAFT", label: "Draft" },
    { value: "ACTIVE", label: "Active" },
    { value: "VALIDATED", label: "Validated" },
    { value: "REFUTED", label: "Refuted" },
  ];

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-surface-950 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-vero-500 animate-spin mx-auto mb-4" />
          <p className="text-surface-400">Loading hypotheses...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (isError) {
    return (
      <div className="min-h-screen bg-surface-950 flex items-center justify-center">
        <div className="text-center max-w-md">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-surface-100 mb-2">
            Failed to load hypotheses
          </h2>
          <p className="text-surface-400 mb-4">
            {error?.message || "An error occurred while loading data"}
          </p>
          <button
            onClick={() => window.location.reload()}
            className={cn(
              "px-4 py-2 rounded-lg font-medium transition-colors",
              "bg-vero-600 text-white hover:bg-vero-500",
            )}
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-950">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-surface-900/80 backdrop-blur-sm border-b border-surface-800">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-4">
              <button
                onClick={() => router.push(`/cases/${caseId}`)}
                className="p-2 rounded-lg hover:bg-surface-800 text-surface-400 hover:text-surface-200 transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-xl font-bold text-surface-100 flex items-center gap-2">
                  <Lightbulb className="w-6 h-6 text-amber-400" />
                  Hypotheses
                </h1>
                <p className="text-sm text-surface-500">
                  {hypotheses.length} hypotheses in this case
                </p>
              </div>
            </div>

            <button
              onClick={() => setShowCreateForm(true)}
              className={cn(
                "px-4 py-2 rounded-lg font-medium transition-colors",
                "bg-vero-600 text-white hover:bg-vero-500",
                "flex items-center gap-2",
              )}
            >
              <Plus className="w-4 h-4" />
              New Hypothesis
            </button>
          </div>

          {/* Filters and controls */}
          <div className="flex items-center justify-between gap-4">
            {/* Search */}
            <div className="flex-1 max-w-md relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search hypotheses..."
                className={cn(
                  "w-full pl-10 pr-4 py-2 rounded-lg border bg-surface-900",
                  "text-surface-100 placeholder:text-surface-500",
                  "focus:outline-none focus:ring-2 focus:ring-vero-500 focus:border-transparent",
                  "border-surface-700",
                )}
              />
            </div>

            {/* Status filter */}
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-surface-500" />
              <select
                value={filterStatus}
                onChange={(e) =>
                  setFilterStatus(e.target.value as FilterStatus)
                }
                className={cn(
                  "px-3 py-2 rounded-lg border bg-surface-900",
                  "text-surface-100",
                  "focus:outline-none focus:ring-2 focus:ring-vero-500 focus:border-transparent",
                  "border-surface-700",
                )}
              >
                {statusOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {/* View mode toggle */}
            <div className="flex items-center bg-surface-800 rounded-lg p-1">
              <button
                onClick={() => setViewMode("grid")}
                className={cn(
                  "p-2 rounded-md transition-colors",
                  viewMode === "grid"
                    ? "bg-vero-600 text-white"
                    : "text-surface-400 hover:text-surface-200",
                )}
                title="Grid view"
              >
                <Grid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode("list")}
                className={cn(
                  "p-2 rounded-md transition-colors",
                  viewMode === "list"
                    ? "bg-vero-600 text-white"
                    : "text-surface-400 hover:text-surface-200",
                )}
                title="List view"
              >
                <List className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode("matrix")}
                className={cn(
                  "p-2 rounded-md transition-colors",
                  viewMode === "matrix"
                    ? "bg-vero-600 text-white"
                    : "text-surface-400 hover:text-surface-200",
                )}
                title="ACH Matrix view"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-7xl mx-auto px-4 py-6">
        <AnimatePresence mode="wait">
          {/* Empty state */}
          {filteredHypotheses.length === 0 &&
            !searchQuery &&
            filterStatus === "ALL" && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="text-center py-16"
              >
                <Lightbulb className="w-16 h-16 text-surface-700 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-surface-300 mb-2">
                  No Hypotheses Yet
                </h3>
                <p className="text-surface-500 mb-6 max-w-md mx-auto">
                  Start by creating your first hypothesis to begin the
                  investigation analysis.
                </p>
                <button
                  onClick={() => setShowCreateForm(true)}
                  className={cn(
                    "px-4 py-2 rounded-lg font-medium transition-colors",
                    "bg-vero-600 text-white hover:bg-vero-500",
                    "flex items-center gap-2 mx-auto",
                  )}
                >
                  <Plus className="w-4 h-4" />
                  Create First Hypothesis
                </button>
              </motion.div>
            )}

          {/* No results state */}
          {filteredHypotheses.length === 0 &&
            (searchQuery || filterStatus !== "ALL") && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="text-center py-16"
              >
                <Search className="w-12 h-12 text-surface-700 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-surface-300 mb-2">
                  No matching hypotheses
                </h3>
                <p className="text-surface-500">
                  Try adjusting your search or filters.
                </p>
              </motion.div>
            )}

          {/* Grid view */}
          {viewMode === "grid" && filteredHypotheses.length > 0 && (
            <motion.div
              key="grid"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
            >
              {filteredHypotheses.map((hypothesis, index) => (
                <motion.div
                  key={hypothesis.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.03 }}
                >
                  <HypothesisCard
                    hypothesis={hypothesis}
                    onClick={handleHypothesisClick}
                    onChallenge={handleChallenge}
                  />
                </motion.div>
              ))}
            </motion.div>
          )}

          {/* List view */}
          {viewMode === "list" && filteredHypotheses.length > 0 && (
            <motion.div
              key="list"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-3"
            >
              {filteredHypotheses.map((hypothesis, index) => (
                <motion.div
                  key={hypothesis.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.03 }}
                >
                  <HypothesisCard
                    hypothesis={hypothesis}
                    onClick={handleHypothesisClick}
                    onChallenge={handleChallenge}
                  />
                </motion.div>
              ))}
            </motion.div>
          )}

          {/* Matrix view */}
          {viewMode === "matrix" && (
            <motion.div
              key="matrix"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="bg-surface-900 rounded-xl border border-surface-700 p-6"
            >
              <HypothesisMatrix
                data={matrixData}
                onHypothesisClick={(h) =>
                  router.push(`/cases/${caseId}/hypotheses/${h.id}`)
                }
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Create modal */}
      <AnimatePresence>
        {showCreateForm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
            onClick={(e) =>
              e.target === e.currentTarget && setShowCreateForm(false)
            }
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-2xl bg-surface-900 rounded-xl border border-surface-700 shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-surface-800">
                <h2 className="text-lg font-semibold text-surface-100">
                  Create New Hypothesis
                </h2>
                <button
                  onClick={() => setShowCreateForm(false)}
                  className="p-1 rounded hover:bg-surface-800 text-surface-400 hover:text-surface-200 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6">
                <HypothesisForm
                  onSubmit={handleCreate}
                  onCancel={() => setShowCreateForm(false)}
                  isLoading={isCreating}
                  mode="create"
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
