/**
 * Hook for fetching cases list with React Query
 */

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { queryKeys } from "@/lib/query-client";
import type { CaseWithRelations, CaseStatus, CasePriority } from "@vero/core";

export interface UseCasesFilters {
  status?: CaseStatus;
  priority?: CasePriority;
  search?: string;
  page?: number;
  limit?: number;
}

export interface UseCasesResult {
  data: CaseWithRelations[];
  total: number;
  page: number;
  limit: number;
}

export function useCases(filters: UseCasesFilters = {}) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: queryKeys.cases.list(filters),
    queryFn: async (): Promise<UseCasesResult> => {
      const response = await apiClient.getCases({
        status: filters.status,
        priority: filters.priority,
        search: filters.search,
        page: filters.page || 1,
        limit: filters.limit || 20,
      });
      return response;
    },
    staleTime: 2 * 60 * 1000, // 2 minutes
  });

  const prefetchNextPage = () => {
    if (query.data && query.data.page * query.data.limit < query.data.total) {
      queryClient.prefetchQuery({
        queryKey: queryKeys.cases.list({
          ...filters,
          page: (filters.page || 1) + 1,
        }),
        queryFn: () =>
          apiClient.getCases({
            ...filters,
            page: (filters.page || 1) + 1,
          }),
      });
    }
  };

  const invalidateCases = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.cases.all });
  };

  return {
    cases: query.data?.data || [],
    total: query.data?.total || 0,
    page: query.data?.page || 1,
    limit: query.data?.limit || 20,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    prefetchNextPage,
    invalidateCases,
  };
}

export default useCases;
