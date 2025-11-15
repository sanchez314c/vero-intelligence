/**
 * Hook for managing hypotheses list for a case
 */

"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  hypothesisApi,
  HypothesisCreateInput,
  HypothesisUpdateInput,
} from "@/lib/api";

export interface Hypothesis {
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
  evidenceLinks: Array<{
    evidenceId: string;
    relationType: "SUPPORTS" | "CONTRADICTS" | "NEUTRAL" | "REQUIRES_ANALYSIS";
    strength: number;
    reasoning?: string;
    linkedBy: string;
    linkedAt: Date;
  }>;
  tags: string[];
  createdBy: string;
  organizationId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface UseHypothesesOptions {
  caseId: string;
  enabled?: boolean;
}

export interface UseHypothesesResult {
  hypotheses: Hypothesis[];
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  refetch: () => void;
  createHypothesis: (data: HypothesisCreateInput) => Promise<Hypothesis>;
  updateHypothesis: (
    id: string,
    data: HypothesisUpdateInput,
  ) => Promise<Hypothesis>;
  deleteHypothesis: (id: string) => Promise<void>;
  isCreating: boolean;
  isUpdating: boolean;
  isDeleting: boolean;
}

/**
 * Hook for fetching and managing hypotheses for a case
 */
export function useHypotheses({
  caseId,
  enabled = true,
}: UseHypothesesOptions): UseHypothesesResult {
  const queryClient = useQueryClient();
  const queryKey = ["hypotheses", caseId];

  // Fetch hypotheses
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey,
    queryFn: async () => {
      const response = await hypothesisApi.list(caseId);
      return response.data.data as Hypothesis[];
    },
    enabled: enabled && !!caseId,
    staleTime: 30000,
  });

  // Create mutation
  const createMutation = useMutation({
    mutationFn: async (input: HypothesisCreateInput) => {
      const response = await hypothesisApi.create(caseId, input);
      return response.data.data as Hypothesis;
    },
    onSuccess: (newHypothesis) => {
      queryClient.setQueryData<Hypothesis[]>(queryKey, (old) => {
        return old ? [...old, newHypothesis] : [newHypothesis];
      });
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: HypothesisUpdateInput;
    }) => {
      const response = await hypothesisApi.update(caseId, id, data);
      return response.data.data as Hypothesis;
    },
    onSuccess: (updatedHypothesis) => {
      queryClient.setQueryData<Hypothesis[]>(queryKey, (old) => {
        return (
          old?.map((h) =>
            h.id === updatedHypothesis.id ? updatedHypothesis : h,
          ) ?? []
        );
      });
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await hypothesisApi.delete(caseId, id);
    },
    onSuccess: (_, id) => {
      queryClient.setQueryData<Hypothesis[]>(queryKey, (old) => {
        return old?.filter((h) => h.id !== id) ?? [];
      });
    },
  });

  return {
    hypotheses: data ?? [],
    isLoading,
    isError,
    error: error as Error | null,
    refetch,
    createHypothesis: createMutation.mutateAsync,
    updateHypothesis: (id: string, data: HypothesisUpdateInput) =>
      updateMutation.mutateAsync({ id, data }),
    deleteHypothesis: deleteMutation.mutateAsync,
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
  };
}

export default useHypotheses;
