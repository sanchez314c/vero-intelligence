"use client";

/**
 * Case Evidence Page
 * Evidence browser for a specific case
 */

import { useState } from "react";
import { useParams } from "next/navigation";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import {
  CaseHeader,
  CaseHeaderSkeleton,
  CaseSidebar,
  CaseSidebarSkeleton,
} from "@/features/cases/components";
import {
  EvidenceList,
  EvidenceViewer,
  UploadModal,
} from "@/features/evidence/components";
import { useCase } from "@/features/cases/hooks";
import type { Evidence } from "@vero/core";

export default function CaseEvidencePage() {
  const params = useParams();
  const caseId = params.id as string;

  const [selectedEvidence, setSelectedEvidence] = useState<Evidence | null>(
    null,
  );
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showViewer, setShowViewer] = useState(false);

  const { caseData, isLoading, isError, error, refetch, invalidateCase } =
    useCase(caseId);

  const handleEvidenceSelect = (evidence: Evidence) => {
    setSelectedEvidence(evidence);
    setShowViewer(true);
  };

  const handleUploadSuccess = () => {
    invalidateCase();
    setShowUploadModal(false);
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="flex min-h-screen">
        <CaseSidebarSkeleton />
        <div className="flex-1">
          <CaseHeaderSkeleton />
          <main className="p-6">
            <div className="animate-pulse">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="h-7 w-24 rounded bg-surface-hover" />
                  <div className="h-6 w-16 rounded-full bg-surface-hover" />
                </div>
                <div className="h-10 w-32 rounded-lg bg-surface-hover" />
              </div>
              <div className="mb-4 h-12 rounded-lg bg-surface-hover" />
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-48 rounded-lg bg-surface" />
                ))}
              </div>
            </div>
          </main>
        </div>
      </div>
    );
  }

  // Error state
  if (isError || !caseData) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-red-400">
            Failed to load case
          </h2>
          <p className="mt-2 text-text-muted">
            {error?.message ||
              "Case not found or you do not have permission to view it."}
          </p>
          <button
            onClick={() => refetch()}
            className="mt-4 rounded-lg bg-surface-hover px-4 py-2 text-sm font-medium text-text-secondary hover:bg-surface-secondary"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen">
      <CaseSidebar caseData={caseData} />

      <div className="flex-1">
        <CaseHeader caseData={caseData} />

        <main className="p-6">
          <EvidenceList
            caseId={caseId}
            onEvidenceSelect={handleEvidenceSelect}
            onUploadClick={() => setShowUploadModal(true)}
            selectedEvidenceId={selectedEvidence?.id}
          />
        </main>
      </div>

      {/* Evidence Viewer Modal */}
      {selectedEvidence && (
        <EvidenceViewer
          evidenceId={selectedEvidence.id}
          isOpen={showViewer}
          onClose={() => {
            setShowViewer(false);
            setSelectedEvidence(null);
          }}
          onEdit={() => {
            // Handle edit
          }}
          onDelete={() => {
            setShowViewer(false);
            setSelectedEvidence(null);
            invalidateCase();
          }}
        />
      )}

      {/* Upload Modal */}
      <UploadModal
        caseId={caseId}
        isOpen={showUploadModal}
        onClose={() => setShowUploadModal(false)}
        onSuccess={handleUploadSuccess}
      />
    </div>
  );
}
