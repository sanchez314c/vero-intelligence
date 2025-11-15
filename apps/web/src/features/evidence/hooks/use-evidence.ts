/**
 * Hook for fetching evidence list with React Query
 */

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { queryKeys } from "@/lib/query-client";
import type { Evidence, EvidenceType, EvidenceReliability } from "@vero/core";

export interface UseEvidenceFilters {
  type?: EvidenceType;
  reliability?: EvidenceReliability;
  search?: string;
  page?: number;
  limit?: number;
}

export interface UseEvidenceResult {
  data: Evidence[];
  total: number;
  page: number;
  limit: number;
}

export function useEvidence(
  caseId: string | undefined,
  filters: UseEvidenceFilters = {},
) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: queryKeys.evidence.list(caseId || "", filters),
    queryFn: async (): Promise<UseEvidenceResult> => {
      if (!caseId) {
        throw new Error("Case ID is required");
      }
      const response = await apiClient.getEvidence(caseId, {
        type: filters.type,
        reliability: filters.reliability,
        search: filters.search,
        page: filters.page || 1,
        limit: filters.limit || 20,
      });
      return response;
    },
    enabled: !!caseId,
    staleTime: 2 * 60 * 1000, // 2 minutes
  });

  const prefetchNextPage = () => {
    if (
      caseId &&
      query.data &&
      query.data.page * query.data.limit < query.data.total
    ) {
      queryClient.prefetchQuery({
        queryKey: queryKeys.evidence.list(caseId, {
          ...filters,
          page: (filters.page || 1) + 1,
        }),
        queryFn: () =>
          apiClient.getEvidence(caseId, {
            ...filters,
            page: (filters.page || 1) + 1,
          }),
      });
    }
  };

  const invalidateEvidence = () => {
    if (caseId) {
      queryClient.invalidateQueries({
        queryKey: queryKeys.evidence.list(caseId, {}),
      });
    }
  };

  return {
    evidence: query.data?.data || [],
    total: query.data?.total || 0,
    page: query.data?.page || 1,
    limit: query.data?.limit || 20,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    prefetchNextPage,
    invalidateEvidence,
  };
}

export interface UseEvidenceByIdOptions {
  enabled?: boolean;
}

export function useEvidenceById(
  evidenceId: string | undefined,
  options: UseEvidenceByIdOptions = {},
) {
  const queryClient = useQueryClient();
  const { enabled = true } = options;

  const query = useQuery({
    queryKey: queryKeys.evidence.detail(evidenceId || ""),
    queryFn: async () => {
      if (!evidenceId) {
        throw new Error("Evidence ID is required");
      }
      return await apiClient.getEvidenceById(evidenceId);
    },
    enabled: enabled && !!evidenceId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const invalidateEvidence = () => {
    if (evidenceId) {
      queryClient.invalidateQueries({
        queryKey: queryKeys.evidence.detail(evidenceId),
      });
    }
  };

  return {
    evidence: query.data,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    invalidateEvidence,
  };
}

export default useEvidence;
