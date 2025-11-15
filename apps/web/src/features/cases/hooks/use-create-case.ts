/**
 * Hook for creating and updating cases with React Query mutations
 */

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { queryKeys } from "@/lib/query-client";
import type { Case, CaseCreate, CaseUpdate } from "@vero/core";

export interface UseCreateCaseOptions {
  onSuccess?: (data: Case) => void;
  onError?: (error: Error) => void;
}

export function useCreateCase(options: UseCreateCaseOptions = {}) {
  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: async (data: CaseCreate): Promise<Case> => {
      return await apiClient.createCase(data);
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.cases.lists() });
      queryClient.setQueryData(queryKeys.cases.detail(data.id), data);
      options.onSuccess?.(data);
    },
    onError: (error: Error) => {
      options.onError?.(error);
    },
  });

  return {
    createCase: createMutation.mutate,
    createCaseAsync: createMutation.mutateAsync,
    isCreating: createMutation.isPending,
    isError: createMutation.isError,
    error: createMutation.error,
    reset: createMutation.reset,
  };
}

export interface UseUpdateCaseOptions {
  onSuccess?: (data: Case) => void;
  onError?: (error: Error) => void;
}

export function useUpdateCase(
  caseId: string,
  options: UseUpdateCaseOptions = {},
) {
  const queryClient = useQueryClient();

  const updateMutation = useMutation({
    mutationFn: async (data: CaseUpdate): Promise<Case> => {
      return await apiClient.updateCase(caseId, data);
    },
    onMutate: async (newData) => {
      await queryClient.cancelQueries({
        queryKey: queryKeys.cases.detail(caseId),
      });

      const previousCase = queryClient.getQueryData(
        queryKeys.cases.detail(caseId),
      );

      queryClient.setQueryData(
        queryKeys.cases.detail(caseId),
        (old: Case | undefined) =>
          old ? { ...old, ...newData, updatedAt: new Date() } : old,
      );

      return { previousCase };
    },
    onError: (error, _variables, context) => {
      if (context?.previousCase) {
        queryClient.setQueryData(
          queryKeys.cases.detail(caseId),
          context.previousCase,
        );
      }
      options.onError?.(error);
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.cases.lists() });
      queryClient.setQueryData(queryKeys.cases.detail(caseId), data);
      options.onSuccess?.(data);
    },
  });

  return {
    updateCase: updateMutation.mutate,
    updateCaseAsync: updateMutation.mutateAsync,
    isUpdating: updateMutation.isPending,
    isError: updateMutation.isError,
    error: updateMutation.error,
    reset: updateMutation.reset,
  };
}

export interface UseDeleteCaseOptions {
  onSuccess?: () => void;
  onError?: (error: Error) => void;
}

export function useDeleteCase(options: UseDeleteCaseOptions = {}) {
  const queryClient = useQueryClient();

  const deleteMutation = useMutation({
    mutationFn: async (caseId: string): Promise<void> => {
      await apiClient.deleteCase(caseId);
    },
    onSuccess: (_data, caseId) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.cases.lists() });
      queryClient.removeQueries({ queryKey: queryKeys.cases.detail(caseId) });
      options.onSuccess?.();
    },
    onError: (error: Error) => {
      options.onError?.(error);
    },
  });

  return {
    deleteCase: deleteMutation.mutate,
    deleteCaseAsync: deleteMutation.mutateAsync,
    isDeleting: deleteMutation.isPending,
    isError: deleteMutation.isError,
    error: deleteMutation.error,
  };
}

export default useCreateCase;
