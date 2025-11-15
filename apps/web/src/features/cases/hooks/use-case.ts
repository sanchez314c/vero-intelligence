/**
 * Hook for fetching a single case with React Query
 */

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { queryKeys } from "@/lib/query-client";
import type { CaseWithRelations } from "@vero/core";

export interface UseCaseOptions {
  enabled?: boolean;
}

export function useCase(
  caseId: string | undefined,
  options: UseCaseOptions = {},
) {
  const queryClient = useQueryClient();
  const { enabled = true } = options;

  const query = useQuery({
    queryKey: queryKeys.cases.detail(caseId || ""),
    queryFn: async (): Promise<CaseWithRelations> => {
      if (!caseId) {
        throw new Error("Case ID is required");
      }
      return await apiClient.getCase(caseId);
    },
    enabled: enabled && !!caseId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const invalidateCase = () => {
    if (caseId) {
      queryClient.invalidateQueries({
        queryKey: queryKeys.cases.detail(caseId),
      });
    }
  };

  const updateCaseCache = (updates: Partial<CaseWithRelations>) => {
    if (caseId) {
      queryClient.setQueryData<CaseWithRelations>(
        queryKeys.cases.detail(caseId),
        (old) => (old ? { ...old, ...updates } : old),
      );
    }
  };

  return {
    caseData: query.data,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    invalidateCase,
    updateCacheOptimistically: updateCaseCache,
  };
}

export default useCase;
