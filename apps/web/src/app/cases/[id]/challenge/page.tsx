/**
 * Adversarial Challenge Page
 * Test hypotheses with AI-powered adversarial analysis
 */

"use client";

import * as React from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, Swords, AlertCircle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  useHypotheses,
  Hypothesis,
} from "@/features/hypothesis/hooks/use-hypotheses";
import { useHypothesis } from "@/features/hypothesis/hooks/use-hypothesis";
import { HypothesisCard } from "@/features/hypothesis/components";
import {
  ChallengePanel,
  ChallengeResult,
} from "@/features/adversarial/components";

export default function ChallengePage(): React.ReactElement {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const caseId = params.id as string;
  const preselectedHypothesisId = searchParams.get("hypothesis");

  const [selectedHypothesis, setSelectedHypothesis] =
    React.useState<Hypothesis | null>(null);

  // Fetch hypotheses for selection
  const { hypotheses, isLoading, isError, error } = useHypotheses({
    caseId,
    enabled: !!caseId,
  });

  // Filter to active hypotheses only
  const activeHypotheses = React.useMemo(
    () =>
      hypotheses.filter((h) => h.status === "ACTIVE" || h.status === "DRAFT"),
    [hypotheses],
  );

  // Auto-select if hypothesis ID provided in URL
  React.useEffect(() => {
    if (preselectedHypothesisId && hypotheses.length > 0) {
      const hypothesis = hypotheses.find(
        (h) => h.id === preselectedHypothesisId,
      );
      if (hypothesis) {
        setSelectedHypothesis(hypothesis);
      }
    }
  }, [preselectedHypothesisId, hypotheses]);

  // Handle challenge complete
  const handleChallengeComplete = (result: ChallengeResult) => {
    // In a real app, this would save the result
    console.log("Challenge completed:", result);
  };

  // Handle back navigation
  const handleBack = () => {
    if (selectedHypothesis) {
      setSelectedHypothesis(null);
    } else {
      router.push(`/cases/${caseId}/hypotheses`);
    }
  };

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
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={handleBack}
                className="p-2 rounded-lg hover:bg-surface-800 text-surface-400 hover:text-surface-200 transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-xl font-bold text-surface-100 flex items-center gap-2">
                  <Swords className="w-6 h-6 text-vero-400" />
                  Adversarial Challenge
                </h1>
                <p className="text-sm text-surface-500">
                  {selectedHypothesis
                    ? "Testing hypothesis with AI analysis"
                    : "Select a hypothesis to challenge"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-7xl mx-auto px-4 py-6">
        {selectedHypothesis ? (
          /* Challenge Panel */
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="h-[calc(100vh-180px)]"
          >
            <ChallengePanel
              hypothesis={{
                id: selectedHypothesis.id,
                statement: selectedHypothesis.statement,
                confidence: selectedHypothesis.confidence,
                status: selectedHypothesis.status,
              }}
              caseId={caseId}
              onClose={() => setSelectedHypothesis(null)}
              onComplete={handleChallengeComplete}
            />
          </motion.div>
        ) : (
          /* Hypothesis Selection */
          <div className="space-y-6">
            <div className="text-center max-w-2xl mx-auto mb-8">
              <h2 className="text-2xl font-bold text-surface-100 mb-2">
                Select a Hypothesis to Challenge
              </h2>
              <p className="text-surface-400">
                Choose an active hypothesis to test with adversarial AI
                analysis. The AI will help strengthen, challenge, or evaluate
                your hypothesis.
              </p>
            </div>

            {activeHypotheses.length === 0 ? (
              <div className="text-center py-12">
                <Swords className="w-16 h-16 text-surface-700 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-surface-300 mb-2">
                  No Active Hypotheses
                </h3>
                <p className="text-surface-500 mb-6 max-w-md mx-auto">
                  Create and activate hypotheses before running adversarial
                  challenges.
                </p>
                <button
                  onClick={() => router.push(`/cases/${caseId}/hypotheses`)}
                  className={cn(
                    "px-4 py-2 rounded-lg font-medium transition-colors",
                    "bg-vero-600 text-white hover:bg-vero-500",
                  )}
                >
                  Go to Hypotheses
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {activeHypotheses.map((hypothesis, index) => (
                  <motion.div
                    key={hypothesis.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <HypothesisCard
                      hypothesis={hypothesis}
                      onClick={setSelectedHypothesis}
                      showActions={false}
                    />
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
