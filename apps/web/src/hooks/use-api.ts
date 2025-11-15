/**
 * VERO API Hook
 * Custom hooks for API operations with React Query
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient, parseApiError, type ApiError } from "@/lib/api-client";
import { queryKeys, invalidateCaseQueries } from "@/lib/query-client";
import { showSuccess, showError } from "@/stores/ui.store";
import type {
  Case,
  CaseCreate,
  CaseUpdate,
  CaseWithRelations,
  Evidence,
  EvidenceCreate,
  Hypothesis,
  HypothesisCreate,
  HypothesisUpdate,
} from "@vero/core";

// ==================== Case Hooks ====================

/**
 * Fetch all cases with optional filters
 */
export function useCases(filters?: {
  status?: string;
  priority?: string;
  search?: string;
  page?: number;
  limit?: number;
}) {
  return useQuery({
    queryKey: queryKeys.cases.list(filters || {}),
    queryFn: () => apiClient.getCases(filters),
  });
}

/**
 * Fetch a single case by ID
 */
export function useCase(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.cases.detail(id || ""),
    queryFn: () => apiClient.getCase(id!),
    enabled: !!id,
  });
}

/**
 * Create a new case
 */
export function useCreateCase() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CaseCreate) => apiClient.createCase(data),
    onSuccess: (newCase) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.cases.lists() });
      showSuccess("Case created", `Case "${newCase.title}" has been created`);
    },
    onError: (error) => {
      const apiError = parseApiError(error);
      showError("Failed to create case", apiError.message);
    },
  });
}

/**
 * Update an existing case
 */
export function useUpdateCase() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: CaseUpdate }) =>
      apiClient.updateCase(id, data),
    onSuccess: (updatedCase, { id }) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.cases.detail(id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.cases.lists() });
      showSuccess("Case updated", "Changes have been saved");
    },
    onError: (error) => {
      const apiError = parseApiError(error);
      showError("Failed to update case", apiError.message);
    },
  });
}

/**
 * Delete a case
 */
export function useDeleteCase() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => apiClient.deleteCase(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.cases.lists() });
      queryClient.removeQueries({ queryKey: queryKeys.cases.detail(id) });
      showSuccess("Case deleted", "The case has been deleted");
    },
    onError: (error) => {
      const apiError = parseApiError(error);
      showError("Failed to delete case", apiError.message);
    },
  });
}

// ==================== Evidence Hooks ====================

/**
 * Fetch evidence for a case
 */
export function useEvidence(
  caseId: string | undefined,
  filters?: {
    type?: string;
    reliability?: string;
    search?: string;
    page?: number;
    limit?: number;
  },
) {
  return useQuery({
    queryKey: queryKeys.evidence.list(caseId || "", filters),
    queryFn: () => apiClient.getEvidence(caseId!, filters),
    enabled: !!caseId,
  });
}

/**
 * Fetch a single evidence item
 */
export function useEvidenceItem(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.evidence.detail(id || ""),
    queryFn: () => apiClient.getEvidenceById(id!),
    enabled: !!id,
  });
}

/**
 * Create text evidence
 */
export function useCreateEvidence(caseId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: EvidenceCreate) =>
      apiClient.createTextEvidence(caseId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.evidence.byCase(caseId),
      });
      invalidateCaseQueries(caseId);
      showSuccess("Evidence added", "New evidence has been added to the case");
    },
    onError: (error) => {
      const apiError = parseApiError(error);
      showError("Failed to add evidence", apiError.message);
    },
  });
}

/**
 * Upload evidence file
 */
export function useUploadEvidence(caseId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      formData,
      onProgress,
    }: {
      formData: FormData;
      onProgress?: (progress: number) => void;
    }) => apiClient.uploadEvidence(caseId, formData, onProgress),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.evidence.byCase(caseId),
      });
      invalidateCaseQueries(caseId);
      showSuccess("Evidence uploaded", "File has been uploaded successfully");
    },
    onError: (error) => {
      const apiError = parseApiError(error);
      showError("Failed to upload evidence", apiError.message);
    },
  });
}

/**
 * Update evidence
 */
export function useUpdateEvidence(caseId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Evidence> }) =>
      apiClient.updateEvidence(id, data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.evidence.detail(id),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.evidence.byCase(caseId),
      });
      showSuccess("Evidence updated", "Changes have been saved");
    },
    onError: (error) => {
      const apiError = parseApiError(error);
      showError("Failed to update evidence", apiError.message);
    },
  });
}

/**
 * Delete evidence
 */
export function useDeleteEvidence(caseId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => apiClient.deleteEvidence(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.evidence.byCase(caseId),
      });
      queryClient.removeQueries({ queryKey: queryKeys.evidence.detail(id) });
      invalidateCaseQueries(caseId);
      showSuccess("Evidence deleted", "The evidence has been removed");
    },
    onError: (error) => {
      const apiError = parseApiError(error);
      showError("Failed to delete evidence", apiError.message);
    },
  });
}

// ==================== Hypothesis Hooks ====================

/**
 * Fetch hypotheses for a case
 */
export function useHypotheses(
  caseId: string | undefined,
  filters?: {
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  },
) {
  return useQuery({
    queryKey: queryKeys.hypotheses.list(caseId || "", filters),
    queryFn: () => apiClient.getHypotheses(caseId!, filters),
    enabled: !!caseId,
  });
}

/**
 * Fetch hypothesis matrix (ACH)
 */
export function useHypothesisMatrix(caseId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.hypotheses.matrix(caseId || ""),
    queryFn: () => apiClient.getHypothesisMatrix(caseId!),
    enabled: !!caseId,
  });
}

/**
 * Create a hypothesis
 */
export function useCreateHypothesis(caseId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: HypothesisCreate) =>
      apiClient.createHypothesis(caseId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.hypotheses.byCase(caseId),
      });
      invalidateCaseQueries(caseId);
      showSuccess("Hypothesis created", "New hypothesis has been added");
    },
    onError: (error) => {
      const apiError = parseApiError(error);
      showError("Failed to create hypothesis", apiError.message);
    },
  });
}

/**
 * Update a hypothesis
 */
export function useUpdateHypothesis(caseId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: HypothesisUpdate }) =>
      apiClient.updateHypothesis(caseId, id, data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.hypotheses.detail(caseId, id),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.hypotheses.byCase(caseId),
      });
      showSuccess("Hypothesis updated", "Changes have been saved");
    },
    onError: (error) => {
      const apiError = parseApiError(error);
      showError("Failed to update hypothesis", apiError.message);
    },
  });
}

/**
 * Delete a hypothesis
 */
export function useDeleteHypothesis(caseId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => apiClient.deleteHypothesis(caseId, id),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.hypotheses.byCase(caseId),
      });
      invalidateCaseQueries(caseId);
      showSuccess("Hypothesis deleted", "The hypothesis has been removed");
    },
    onError: (error) => {
      const apiError = parseApiError(error);
      showError("Failed to delete hypothesis", apiError.message);
    },
  });
}

// ==================== Search Hooks ====================

/**
 * Search across all content
 */
export function useSearch(
  query: string,
  filters?: { caseId?: string; type?: string; limit?: number },
) {
  return useQuery({
    queryKey: queryKeys.search.results(query, filters),
    queryFn: () => apiClient.search(query, filters),
    enabled: query.length >= 2,
  });
}

/**
 * Get search suggestions
 */
export function useSearchSuggestions(query: string) {
  return useQuery({
    queryKey: queryKeys.search.suggestions(query),
    queryFn: () => apiClient.searchSuggest(query),
    enabled: query.length >= 2,
  });
}

// ==================== Dashboard Hooks ====================

/**
 * Fetch dashboard stats
 */
export function useDashboardStats() {
  return useQuery({
    queryKey: queryKeys.dashboard.stats(),
    queryFn: () => apiClient.getDashboardStats(),
  });
}

/**
 * Fetch recent cases for dashboard
 */
export function useRecentCases(limit?: number) {
  return useQuery({
    queryKey: queryKeys.dashboard.recentCases(),
    queryFn: () => apiClient.getRecentCases(limit),
  });
}

// ==================== Agent Hooks ====================

/**
 * Get agent status
 */
export function useAgentStatus(taskId?: string) {
  return useQuery({
    queryKey: queryKeys.agents.status(taskId),
    queryFn: () => apiClient.getAgentStatus(taskId),
    refetchInterval: taskId ? 2000 : false, // Poll when tracking a task
  });
}

/**
 * Start analysis agent
 */
export function useStartAnalysis() {
  return useMutation({
    mutationFn: ({ caseId, params }: { caseId: string; params?: unknown }) =>
      apiClient.startAnalysis(caseId, params),
    onSuccess: () => {
      showSuccess("Analysis started", "AI agents are now analyzing the case");
    },
    onError: (error) => {
      const apiError = parseApiError(error);
      showError("Failed to start analysis", apiError.message);
    },
  });
}

/**
 * Start synthesis agent
 */
export function useStartSynthesis() {
  return useMutation({
    mutationFn: ({ caseId, params }: { caseId: string; params?: unknown }) =>
      apiClient.startSynthesis(caseId, params),
    onSuccess: () => {
      showSuccess("Synthesis started", "AI agents are synthesizing findings");
    },
    onError: (error) => {
      const apiError = parseApiError(error);
      showError("Failed to start synthesis", apiError.message);
    },
  });
}

// ==================== Adversarial Hooks ====================

/**
 * Start steelman analysis
 */
export function useSteelman() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      caseId,
      hypothesisId,
      params,
    }: {
      caseId: string;
      hypothesisId: string;
      params?: unknown;
    }) => apiClient.steelmanHypothesis(caseId, hypothesisId, params),
    onSuccess: (_, { caseId }) => {
      invalidateCaseQueries(caseId);
      showSuccess("Steelman complete", "Arguments have been strengthened");
    },
    onError: (error) => {
      const apiError = parseApiError(error);
      showError("Steelman failed", apiError.message);
    },
  });
}

/**
 * Start stress test
 */
export function useStressTest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      caseId,
      hypothesisId,
      params,
    }: {
      caseId: string;
      hypothesisId: string;
      params?: unknown;
    }) => apiClient.stressTestHypothesis(caseId, hypothesisId, params),
    onSuccess: (_, { caseId }) => {
      invalidateCaseQueries(caseId);
      showSuccess("Stress test complete", "Weaknesses have been identified");
    },
    onError: (error) => {
      const apiError = parseApiError(error);
      showError("Stress test failed", apiError.message);
    },
  });
}

/**
 * Start devil's advocate
 */
export function useDevilsAdvocate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      caseId,
      hypothesisId,
      params,
    }: {
      caseId: string;
      hypothesisId: string;
      params?: unknown;
    }) => apiClient.devilsAdvocate(caseId, hypothesisId, params),
    onSuccess: (_, { caseId }) => {
      invalidateCaseQueries(caseId);
      showSuccess("Devil's advocate complete", "Counter-arguments generated");
    },
    onError: (error) => {
      const apiError = parseApiError(error);
      showError("Devil's advocate failed", apiError.message);
    },
  });
}

/**
 * Start Socratic dialogue
 */
export function useSocraticDialogue() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      caseId,
      hypothesisId,
      params,
    }: {
      caseId: string;
      hypothesisId: string;
      params?: unknown;
    }) => apiClient.socraticDialogue(caseId, hypothesisId, params),
    onSuccess: (_, { caseId }) => {
      invalidateCaseQueries(caseId);
      showSuccess("Socratic dialogue complete", "Assumptions have been probed");
    },
    onError: (error) => {
      const apiError = parseApiError(error);
      showError("Socratic dialogue failed", apiError.message);
    },
  });
}

// ==================== Utility Hooks ====================

/**
 * Generic mutation hook for custom operations
 */
export function useApiMutation<TData, TVariables>(
  mutationFn: (variables: TVariables) => Promise<TData>,
  options?: {
    onSuccess?: (data: TData, variables: TVariables) => void;
    onError?: (error: ApiError, variables: TVariables) => void;
    successMessage?: string;
    errorMessage?: string;
  },
) {
  return useMutation({
    mutationFn,
    onSuccess: (data, variables) => {
      if (options?.successMessage) {
        showSuccess("Success", options.successMessage);
      }
      options?.onSuccess?.(data, variables);
    },
    onError: (error, variables) => {
      const apiError = parseApiError(error);
      if (options?.errorMessage) {
        showError(options.errorMessage, apiError.message);
      }
      options?.onError?.(apiError, variables);
    },
  });
}

export default {
  useCases,
  useCase,
  useCreateCase,
  useUpdateCase,
  useDeleteCase,
  useEvidence,
  useEvidenceItem,
  useCreateEvidence,
  useUploadEvidence,
  useUpdateEvidence,
  useDeleteEvidence,
  useHypotheses,
  useHypothesisMatrix,
  useCreateHypothesis,
  useUpdateHypothesis,
  useDeleteHypothesis,
  useSearch,
  useSearchSuggestions,
  useDashboardStats,
  useRecentCases,
  useAgentStatus,
  useStartAnalysis,
  useStartSynthesis,
  useSteelman,
  useStressTest,
  useDevilsAdvocate,
  useSocraticDialogue,
  useApiMutation,
};
