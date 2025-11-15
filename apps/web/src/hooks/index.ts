/**
 * VERO Hooks Barrel Export
 * Centralized exports for all custom hooks
 */

// Auth hooks
export {
  useAuth,
  useRequireAuth,
  useRedirectIfAuthenticated,
} from "./use-auth";

// API hooks
export {
  // Case hooks
  useCases,
  useCase,
  useCreateCase,
  useUpdateCase,
  useDeleteCase,

  // Evidence hooks
  useEvidence,
  useEvidenceItem,
  useCreateEvidence,
  useUploadEvidence,
  useUpdateEvidence,
  useDeleteEvidence,

  // Hypothesis hooks
  useHypotheses,
  useHypothesisMatrix,
  useCreateHypothesis,
  useUpdateHypothesis,
  useDeleteHypothesis,

  // Search hooks
  useSearch,
  useSearchSuggestions,

  // Dashboard hooks
  useDashboardStats,
  useRecentCases,

  // Agent hooks
  useAgentStatus,
  useStartAnalysis,
  useStartSynthesis,

  // Adversarial hooks
  useSteelman,
  useStressTest,
  useDevilsAdvocate,
  useSocraticDialogue,

  // Utility hooks
  useApiMutation,
} from "./use-api";
