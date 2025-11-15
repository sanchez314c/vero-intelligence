/**
 * Hook for managing a single hypothesis
 */

"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  hypothesisApi,
  HypothesisUpdateInput,
  LinkEvidenceInput,
} from "@/lib/api";

export interface HypothesisEvidenceLink {
  evidenceId: string;
  relationType: "SUPPORTS" | "CONTRADICTS" | "NEUTRAL" | "REQUIRES_ANALYSIS";
  strength: number;
  reasoning?: string;
  linkedBy: string;
  linkedAt: Date;
}

export interface LinkedEvidence {
  evidence: {
    id: string;
    title: string;
    type: string;
    reliability: string;
  };
  link: HypothesisEvidenceLink;
}

export interface ConfidenceScore {
  id: string;
  hypothesisId: string;
  score: number;
  reasoning: string;
  supportingEvidenceCount: number;
  contradictingEvidenceCount: number;
  assessedBy: string;
  assessedAt: Date;
  assessmentMethod: "MANUAL" | "AI_ASSISTED" | "AUTOMATED";
  factors: Array<{
    name: string;
    weight: number;
    score: number;
    notes?: string;
  }>;
}

export interface HypothesisVersion {
  id: string;
  hypothesisId: string;
  version: number;
  statement: string;
  rationale?: string;
  status: "DRAFT" | "ACTIVE" | "VALIDATED" | "REFUTED";
  confidence?: number;
  changedBy: string;
  changedAt: Date;
  changeReason?: string;
  diff?: string;
}

export interface HypothesisWithDetails {
  id: string;
  caseId: string;
  statement: string;
  rationale?: string;
  status: "DRAFT" | "ACTIVE" | "VALIDATED" | "REFUTED";
  confidence?: number;
  version: number;
  parentHypothesisId?: string;
  competingHypotheses: Array<{
    hypothesisId: string;
    relationship:
      | "MUTUALLY_EXCLUSIVE"
      | "PARTIALLY_OVERLAPPING"
      | "SUBSET"
      | "SUPERSET";
    notes?: string;
  }>;
  evidenceLinks: HypothesisEvidenceLink[];
  linkedEvidence: LinkedEvidence[];
  confidenceHistory: ConfidenceScore[];
  versionHistory: HypothesisVersion[];
  tags: string[];
  createdBy: string;
  organizationId: string;
  validatedAt?: Date;
  validatedBy?: string;
  refutedAt?: Date;
  refutedBy?: string;
  refutationReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface UseHypothesisOptions {
  caseId: string;
  hypothesisId: string;
  enabled?: boolean;
}

export interface UseHypothesisResult {
  hypothesis: HypothesisWithDetails | null;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  refetch: () => void;
  update: (data: HypothesisUpdateInput) => Promise<HypothesisWithDetails>;
  linkEvidence: (data: LinkEvidenceInput) => Promise<void>;
  unlinkEvidence: (evidenceId: string) => Promise<void>;
  isUpdating: boolean;
  isLinking: boolean;
  isUnlinking: boolean;
}

/**
 * Hook for fetching and managing a single hypothesis with full details
 */
export function useHypothesis({
  caseId,
  hypothesisId,
  enabled = true,
}: UseHypothesisOptions): UseHypothesisResult {
  const queryClient = useQueryClient();
  const queryKey = ["hypothesis", caseId, hypothesisId];

  // Fetch hypothesis with details
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey,
    queryFn: async () => {
      const response = await hypothesisApi.get(caseId, hypothesisId);
      return response.data.data as HypothesisWithDetails;
    },
    enabled: enabled && !!caseId && !!hypothesisId,
    staleTime: 30000,
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: async (input: HypothesisUpdateInput) => {
      const response = await hypothesisApi.update(caseId, hypothesisId, input);
      return response.data.data as HypothesisWithDetails;
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKey, updated);
      // Also invalidate the list
      queryClient.invalidateQueries({ queryKey: ["hypotheses", caseId] });
    },
  });

  // Link evidence mutation
  const linkMutation = useMutation({
    mutationFn: async (input: LinkEvidenceInput) => {
      await hypothesisApi.linkEvidence(caseId, hypothesisId, input);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: ["hypotheses", caseId] });
    },
  });

  // Unlink evidence mutation
  const unlinkMutation = useMutation({
    mutationFn: async (evidenceId: string) => {
      await hypothesisApi.unlinkEvidence(caseId, hypothesisId, evidenceId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: ["hypotheses", caseId] });
    },
  });

  return {
    hypothesis: data ?? null,
    isLoading,
    isError,
    error: error as Error | null,
    refetch,
    update: updateMutation.mutateAsync,
    linkEvidence: linkMutation.mutateAsync,
    unlinkEvidence: unlinkMutation.mutateAsync,
    isUpdating: updateMutation.isPending,
    isLinking: linkMutation.isPending,
    isUnlinking: unlinkMutation.isPending,
  };
}

export default useHypothesis;
