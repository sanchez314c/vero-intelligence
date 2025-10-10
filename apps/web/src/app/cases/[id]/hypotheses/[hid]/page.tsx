/**
 * Hypothesis Detail Page
 * View and manage a single hypothesis with evidence links
 */

"use client";

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Edit3,
  Trash2,
  Swords,
  AlertCircle,
  Loader2,
  X,
  Clock,
  User,
  GitBranch,
  History,
  ChevronRight,
} from "lucide-react";
import { cn, formatDateTime, formatRelativeTime } from "@/lib/utils";
import {
  useHypothesis,
  HypothesisWithDetails,
} from "@/features/hypothesis/hooks/use-hypothesis";
import {
  HypothesisForm,
  ConfidenceMeter,
  EvidenceLinks,
  LinkedEvidence,
} from "@/features/hypothesis/components";

export default function HypothesisDetailPage(): React.ReactElement {
  const params = useParams();
  const router = useRouter();
  const caseId = params.id as string;
  const hypothesisId = params.hid as string;

  const [isEditing, setIsEditing] = React.useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState<"evidence" | "history">(
    "evidence",
  );

  // Fetch hypothesis details
  const {
    hypothesis,
    isLoading,
    isError,
    error,
    update,
    unlinkEvidence,
    isUpdating,
    isUnlinking,
  } = useHypothesis({
    caseId,
    hypothesisId,
    enabled: !!caseId && !!hypothesisId,
  });

  // Transform evidence links for component
  const linkedEvidence: LinkedEvidence[] = React.useMemo(() => {
    if (!hypothesis?.linkedEvidence) return [];

    return hypothesis.linkedEvidence.map((item) => ({
      id: item.evidence.id,
      title: item.evidence.title,
      type: item.evidence.type as
        | "DOCUMENT"
        | "IMAGE"
        | "VIDEO"
        | "AUDIO"
        | "TEXT"
        | "LINK",
      reliability: item.evidence.reliability,
      relationType: item.link.relationType,
      strength: item.link.strength,
      reasoning: item.link.reasoning,
      linkedBy: item.link.linkedBy,
      linkedAt: new Date(item.link.linkedAt),
    }));
  }, [hypothesis?.linkedEvidence]);

  // Handle update
  const handleUpdate = async (data: {
    statement?: string;
    rationale?: string;
    status?: "DRAFT" | "ACTIVE" | "VALIDATED" | "REFUTED";
    confidence?: number;
    tags?: string[];
  }) => {
    await update(data);
    setIsEditing(false);
  };

  // Handle delete
  const handleDelete = async () => {
    // In a real app, this would call the delete API
    router.push(`/cases/${caseId}/hypotheses`);
  };

  // Handle challenge
  const handleChallenge = () => {
    router.push(`/cases/${caseId}/challenge?hypothesis=${hypothesisId}`);
  };

  // Handle view evidence
  const handleViewEvidence = (evidenceId: string) => {
    router.push(`/cases/${caseId}/evidence/${evidenceId}`);
  };

  // Handle unlink evidence
  const handleUnlinkEvidence = async (evidenceId: string) => {
    await unlinkEvidence(evidenceId);
  };

  // Status badge config
  const getStatusConfig = (status: string) => {
    switch (status) {
      case "DRAFT":
        return { label: "Draft", className: "bg-surface-700 text-surface-300" };
      case "ACTIVE":
        return { label: "Active", className: "bg-vero-900 text-vero-300" };
      case "VALIDATED":
        return { label: "Validated", className: "bg-green-900 text-green-300" };
      case "REFUTED":
        return { label: "Refuted", className: "bg-red-900 text-red-300" };
      default:
        return { label: status, className: "bg-surface-700 text-surface-300" };
    }
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-surface-950 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-vero-500 animate-spin mx-auto mb-4" />
          <p className="text-surface-400">Loading hypothesis...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (isError || !hypothesis) {
    return (
      <div className="min-h-screen bg-surface-950 flex items-center justify-center">
        <div className="text-center max-w-md">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-surface-100 mb-2">
            {hypothesis === null
              ? "Hypothesis not found"
              : "Failed to load hypothesis"}
          </h2>
          <p className="text-surface-400 mb-4">
            {error?.message || "The requested hypothesis could not be found"}
          </p>
          <button
            onClick={() => router.push(`/cases/${caseId}/hypotheses`)}
            className={cn(
              "px-4 py-2 rounded-lg font-medium transition-colors",
              "bg-vero-600 text-white hover:bg-vero-500",
            )}
          >
            Back to Hypotheses
          </button>
        </div>
      </div>
    );
  }

  const statusConfig = getStatusConfig(hypothesis.status);

  return (
    <div className="min-h-screen bg-surface-950">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-surface-900/80 backdrop-blur-sm border-b border-surface-800">
        <div className="max-w-5xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => router.push(`/cases/${caseId}/hypotheses`)}
                className="p-2 rounded-lg hover:bg-surface-800 text-surface-400 hover:text-surface-200 transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span
                    className={cn(
                      "px-2 py-0.5 rounded-full text-xs font-medium",
                      statusConfig.className,
                    )}
                  >
                    {statusConfig.label}
                  </span>
                  <span className="text-xs text-surface-500">
                    v{hypothesis.version}
                  </span>
                </div>
                <h1 className="text-lg font-bold text-surface-100">
                  Hypothesis Details
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleChallenge}
                className={cn(
                  "px-4 py-2 rounded-lg font-medium transition-colors",
                  "bg-vero-600 text-white hover:bg-vero-500",
                  "flex items-center gap-2",
                )}
              >
                <Swords className="w-4 h-4" />
                Challenge
              </button>
              <button
                onClick={() => setIsEditing(true)}
                className={cn(
                  "p-2 rounded-lg transition-colors",
                  "bg-surface-800 hover:bg-surface-700 text-surface-300",
                )}
              >
                <Edit3 className="w-4 h-4" />
              </button>
              <button
                onClick={() => setShowDeleteConfirm(true)}
                className={cn(
                  "p-2 rounded-lg transition-colors",
                  "bg-surface-800 hover:bg-red-900/50 text-surface-300 hover:text-red-400",
                )}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-5xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Statement card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-6 rounded-xl bg-surface-900 border border-surface-700"
            >
              <h2 className="text-sm font-medium text-surface-400 uppercase mb-3">
                Hypothesis Statement
              </h2>
              <p className="text-lg text-surface-100 leading-relaxed mb-4">
                {hypothesis.statement}
              </p>

              {hypothesis.rationale && (
                <div className="pt-4 border-t border-surface-800">
                  <h3 className="text-sm font-medium text-surface-400 mb-2">
                    Rationale
                  </h3>
                  <p className="text-sm text-surface-300 leading-relaxed">
                    {hypothesis.rationale}
                  </p>
                </div>
              )}

              {/* Tags */}
              {hypothesis.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-surface-800">
                  {hypothesis.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2 py-1 rounded-md bg-surface-800 text-xs text-surface-400"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </motion.div>

            {/* Confidence */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="p-6 rounded-xl bg-surface-900 border border-surface-700"
            >
              <h2 className="text-sm font-medium text-surface-400 uppercase mb-4">
                Confidence Assessment
              </h2>
              <ConfidenceMeter
                score={hypothesis.confidence ?? 0.5}
                size="lg"
                showLabel
                animated
              />
            </motion.div>

            {/* Tabs: Evidence / History */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="rounded-xl bg-surface-900 border border-surface-700 overflow-hidden"
            >
              {/* Tab headers */}
              <div className="flex border-b border-surface-800">
                <button
                  onClick={() => setActiveTab("evidence")}
                  className={cn(
                    "flex-1 px-4 py-3 text-sm font-medium transition-colors",
                    activeTab === "evidence"
                      ? "text-vero-400 border-b-2 border-vero-400"
                      : "text-surface-400 hover:text-surface-200",
                  )}
                >
                  Linked Evidence
                </button>
                <button
                  onClick={() => setActiveTab("history")}
                  className={cn(
                    "flex-1 px-4 py-3 text-sm font-medium transition-colors",
                    activeTab === "history"
                      ? "text-vero-400 border-b-2 border-vero-400"
                      : "text-surface-400 hover:text-surface-200",
                  )}
                >
                  Version History
                </button>
              </div>

              {/* Tab content */}
              <div className="p-6">
                <AnimatePresence mode="wait">
                  {activeTab === "evidence" && (
                    <motion.div
                      key="evidence"
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                    >
                      <EvidenceLinks
                        evidence={linkedEvidence}
                        onViewEvidence={handleViewEvidence}
                        onUnlinkEvidence={handleUnlinkEvidence}
                        isEditable
                        isLoading={isUnlinking}
                      />
                    </motion.div>
                  )}

                  {activeTab === "history" && (
                    <motion.div
                      key="history"
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      className="space-y-4"
                    >
                      {hypothesis.versionHistory &&
                      hypothesis.versionHistory.length > 0 ? (
                        hypothesis.versionHistory.map((version) => (
                          <div
                            key={version.id}
                            className="p-4 rounded-lg bg-surface-850 border border-surface-700"
                          >
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-sm font-medium text-surface-200">
                                Version {version.version}
                              </span>
                              <span className="text-xs text-surface-500">
                                {formatRelativeTime(version.changedAt)}
                              </span>
                            </div>
                            <p className="text-sm text-surface-400 line-clamp-2">
                              {version.statement}
                            </p>
                            {version.changeReason && (
                              <p className="text-xs text-surface-500 mt-2 italic">
                                "{version.changeReason}"
                              </p>
                            )}
                          </div>
                        ))
                      ) : (
                        <div className="text-center py-8 text-surface-500">
                          <History className="w-8 h-8 mx-auto mb-2" />
                          <p>No version history available</p>
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Metadata */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="p-6 rounded-xl bg-surface-900 border border-surface-700"
            >
              <h2 className="text-sm font-medium text-surface-400 uppercase mb-4">
                Details
              </h2>

              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <Clock className="w-4 h-4 text-surface-500" />
                  <div>
                    <p className="text-xs text-surface-500">Created</p>
                    <p className="text-sm text-surface-200">
                      {formatDateTime(hypothesis.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Clock className="w-4 h-4 text-surface-500" />
                  <div>
                    <p className="text-xs text-surface-500">Last Updated</p>
                    <p className="text-sm text-surface-200">
                      {formatDateTime(hypothesis.updatedAt)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <User className="w-4 h-4 text-surface-500" />
                  <div>
                    <p className="text-xs text-surface-500">Created By</p>
                    <p className="text-sm text-surface-200">
                      {hypothesis.createdBy}
                    </p>
                  </div>
                </div>

                {hypothesis.parentHypothesisId && (
                  <div className="flex items-center gap-3">
                    <GitBranch className="w-4 h-4 text-surface-500" />
                    <div>
                      <p className="text-xs text-surface-500">Derived From</p>
                      <button
                        onClick={() =>
                          router.push(
                            `/cases/${caseId}/hypotheses/${hypothesis.parentHypothesisId}`,
                          )
                        }
                        className="text-sm text-vero-400 hover:text-vero-300 flex items-center gap-1"
                      >
                        Parent hypothesis
                        <ChevronRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>

            {/* Competing hypotheses */}
            {hypothesis.competingHypotheses.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="p-6 rounded-xl bg-surface-900 border border-surface-700"
              >
                <h2 className="text-sm font-medium text-surface-400 uppercase mb-4">
                  Competing Hypotheses
                </h2>

                <div className="space-y-2">
                  {hypothesis.competingHypotheses.map((comp) => (
                    <button
                      key={comp.hypothesisId}
                      onClick={() =>
                        router.push(
                          `/cases/${caseId}/hypotheses/${comp.hypothesisId}`,
                        )
                      }
                      className={cn(
                        "w-full p-3 rounded-lg text-left transition-colors",
                        "bg-surface-850 hover:bg-surface-800",
                        "border border-surface-700",
                      )}
                    >
                      <span className="text-xs text-surface-500 uppercase">
                        {comp.relationship.replace("_", " ")}
                      </span>
                      <div className="flex items-center justify-between mt-1">
                        <span className="text-sm text-surface-300">
                          View hypothesis
                        </span>
                        <ChevronRight className="w-4 h-4 text-surface-500" />
                      </div>
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </main>

      {/* Edit modal */}
      <AnimatePresence>
        {isEditing && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
            onClick={(e) => e.target === e.currentTarget && setIsEditing(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-2xl bg-surface-900 rounded-xl border border-surface-700 shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-surface-800">
                <h2 className="text-lg font-semibold text-surface-100">
                  Edit Hypothesis
                </h2>
                <button
                  onClick={() => setIsEditing(false)}
                  className="p-1 rounded hover:bg-surface-800 text-surface-400 hover:text-surface-200 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6">
                <HypothesisForm
                  initialData={hypothesis}
                  onSubmit={handleUpdate}
                  onCancel={() => setIsEditing(false)}
                  isLoading={isUpdating}
                  mode="edit"
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete confirmation modal */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
            onClick={(e) =>
              e.target === e.currentTarget && setShowDeleteConfirm(false)
            }
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md bg-surface-900 rounded-xl border border-surface-700 shadow-2xl overflow-hidden p-6"
            >
              <div className="text-center">
                <div className="w-12 h-12 rounded-full bg-red-900/30 flex items-center justify-center mx-auto mb-4">
                  <Trash2 className="w-6 h-6 text-red-400" />
                </div>
                <h2 className="text-lg font-semibold text-surface-100 mb-2">
                  Delete Hypothesis?
                </h2>
                <p className="text-sm text-surface-400 mb-6">
                  This action cannot be undone. All evidence links and history
                  will be permanently removed.
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowDeleteConfirm(false)}
                    className={cn(
                      "flex-1 px-4 py-2 rounded-lg font-medium transition-colors",
                      "bg-surface-800 text-surface-200 hover:bg-surface-700",
                    )}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleDelete}
                    className={cn(
                      "flex-1 px-4 py-2 rounded-lg font-medium transition-colors",
                      "bg-red-600 text-white hover:bg-red-500",
                    )}
                  >
                    Delete
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
