/**
 * React Query Client Configuration
 * Provides global query client with optimal caching strategies for VERO
 */

import { QueryClient, QueryCache, MutationCache } from "@tanstack/react-query";
import { parseApiError } from "./api-client";

/**
 * Default stale time for queries (5 minutes)
 */
const DEFAULT_STALE_TIME = 5 * 60 * 1000;

/**
 * Default cache time for queries (30 minutes)
 */
const DEFAULT_GC_TIME = 30 * 60 * 1000;

/**
 * Query keys factory for type-safe cache management
 */
export const queryKeys = {
  // Auth
  auth: {
    me: ["auth", "me"] as const,
    session: ["auth", "session"] as const,
  },

  // Cases
  cases: {
    all: ["cases"] as const,
    lists: () => [...queryKeys.cases.all, "list"] as const,
    list: (filters: Record<string, unknown>) =>
      [...queryKeys.cases.lists(), filters] as const,
    details: () => [...queryKeys.cases.all, "detail"] as const,
    detail: (id: string) => [...queryKeys.cases.details(), id] as const,
  },

  // Evidence
  evidence: {
    all: ["evidence"] as const,
    byCase: (caseId: string) =>
      [...queryKeys.evidence.all, "case", caseId] as const,
    lists: (caseId?: string) =>
      caseId
        ? ([...queryKeys.evidence.byCase(caseId), "list"] as const)
        : ([...queryKeys.evidence.all, "list"] as const),
    list: (caseId: string, filters?: Record<string, unknown>) =>
      [...queryKeys.evidence.lists(caseId), filters] as const,
    details: () => [...queryKeys.evidence.all, "detail"] as const,
    detail: (id: string) => [...queryKeys.evidence.details(), id] as const,
  },

  // Hypotheses
  hypotheses: {
    all: ["hypotheses"] as const,
    byCase: (caseId: string) =>
      [...queryKeys.hypotheses.all, "case", caseId] as const,
    lists: (caseId: string) =>
      [...queryKeys.hypotheses.byCase(caseId), "list"] as const,
    list: (caseId: string, filters?: Record<string, unknown>) =>
      [...queryKeys.hypotheses.lists(caseId), filters] as const,
    details: (caseId: string) =>
      [...queryKeys.hypotheses.byCase(caseId), "detail"] as const,
    detail: (caseId: string, id: string) =>
      [...queryKeys.hypotheses.details(caseId), id] as const,
    matrix: (caseId: string) =>
      [...queryKeys.hypotheses.byCase(caseId), "matrix"] as const,
  },

  // Graph
  graph: {
    all: ["graph"] as const,
    byCase: (caseId: string) =>
      [...queryKeys.graph.all, "case", caseId] as const,
    nodes: (caseId: string) =>
      [...queryKeys.graph.byCase(caseId), "nodes"] as const,
    edges: (caseId: string) =>
      [...queryKeys.graph.byCase(caseId), "edges"] as const,
  },

  // Timeline
  timeline: {
    all: ["timeline"] as const,
    lists: () => [...queryKeys.timeline.all, "list"] as const,
    list: (caseId: string, filters?: Record<string, unknown>) =>
      [...queryKeys.timeline.lists(), caseId, filters] as const,
    details: () => [...queryKeys.timeline.all, "detail"] as const,
    detail: (id: string) => [...queryKeys.timeline.details(), id] as const,
    analysis: (caseId: string) =>
      [...queryKeys.timeline.all, "analysis", caseId] as const,
  },

  // Search
  search: {
    all: ["search"] as const,
    results: (query: string, filters?: Record<string, unknown>) =>
      [...queryKeys.search.all, "results", query, filters] as const,
    suggestions: (query: string) =>
      [...queryKeys.search.all, "suggestions", query] as const,
  },

  // Agents
  agents: {
    all: ["agents"] as const,
    status: (taskId?: string) =>
      [...queryKeys.agents.all, "status", taskId] as const,
    analysis: (id: string) =>
      [...queryKeys.agents.all, "analysis", id] as const,
  },

  // Activity
  activity: {
    all: ["activity"] as const,
    lists: () => [...queryKeys.activity.all, "list"] as const,
    list: (filters?: Record<string, unknown>) =>
      [...queryKeys.activity.lists(), filters] as const,
  },

  // Comments
  comments: {
    all: ["comments"] as const,
    lists: () => [...queryKeys.comments.all, "list"] as const,
    list: (resourceType: string, resourceId: string) =>
      [...queryKeys.comments.lists(), resourceType, resourceId] as const,
  },

  // Notifications
  notifications: {
    all: ["notifications"] as const,
    lists: () => [...queryKeys.notifications.all, "list"] as const,
    list: (filters?: Record<string, unknown>) =>
      [...queryKeys.notifications.lists(), filters] as const,
    unreadCount: () =>
      [...queryKeys.notifications.all, "unread-count"] as const,
  },

  // Dashboard
  dashboard: {
    all: ["dashboard"] as const,
    stats: () => [...queryKeys.dashboard.all, "stats"] as const,
    recentCases: () => [...queryKeys.dashboard.all, "recent-cases"] as const,
    recentActivity: () =>
      [...queryKeys.dashboard.all, "recent-activity"] as const,
  },

  // Admin
  admin: {
    users: (filters?: Record<string, unknown>) =>
      ["admin", "users", filters] as const,
    audit: (filters?: Record<string, unknown>) =>
      ["admin", "audit", filters] as const,
    settings: ["admin", "settings"] as const,
  },
} as const;

/**
 * Create and configure the React Query client for VERO.
 */
function makeQueryClient(): QueryClient {
  return new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => {
        // Log errors for debugging
        const apiError = parseApiError(error);
        console.error(`[Query Error] ${query.queryKey.join("/")}:`, apiError);

        // Don't show toast for background refetch errors
        if (query.state.data !== undefined) {
          console.warn("[Background Refetch Failed]:", apiError.message);
        }
      },
    }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _context, mutation) => {
        const apiError = parseApiError(error);
        console.error(`[Mutation Error] ${mutation.mutationId}:`, apiError);
      },
      onSuccess: (_data, _variables, _context, mutation) => {
        console.debug(`[Mutation Success] ${mutation.mutationId}`);
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: DEFAULT_STALE_TIME,
        gcTime: DEFAULT_GC_TIME,
        retry: (failureCount, error) => {
          // Don't retry on 4xx errors (client errors)
          const apiError = parseApiError(error);
          if (apiError.statusCode >= 400 && apiError.statusCode < 500) {
            return false;
          }
          // Retry up to 3 times for server errors
          return failureCount < 3;
        },
        retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
        refetchOnWindowFocus: false,
        refetchOnReconnect: true,
      },
      mutations: {
        retry: false,
      },
    },
  });
}

// Singleton query client for browser
let browserQueryClient: QueryClient | undefined;

/**
 * Get or create the query client.
 * Creates a new client for each request on server, reuses on client.
 */
export function getQueryClient(): QueryClient {
  if (typeof window === "undefined") {
    // Server: always create a new client
    return makeQueryClient();
  }

  // Browser: use singleton
  if (!browserQueryClient) {
    browserQueryClient = makeQueryClient();
  }
  return browserQueryClient;
}

/**
 * Legacy function for backwards compatibility
 */
export function createQueryClient(): QueryClient {
  return makeQueryClient();
}

/**
 * Export singleton for use in providers
 */
export const queryClient = getQueryClient();

/**
 * Invalidate all queries for a specific case
 */
export function invalidateCaseQueries(caseId: string): void {
  queryClient.invalidateQueries({ queryKey: queryKeys.cases.detail(caseId) });
  queryClient.invalidateQueries({
    queryKey: queryKeys.evidence.byCase(caseId),
  });
  queryClient.invalidateQueries({
    queryKey: queryKeys.hypotheses.byCase(caseId),
  });
  queryClient.invalidateQueries({ queryKey: queryKeys.graph.byCase(caseId) });
  queryClient.invalidateQueries({
    queryKey: queryKeys.timeline.list(caseId),
  });
}

/**
 * Prefetch common queries on app load
 */
export async function prefetchCommonQueries(): Promise<void> {
  try {
    // Prefetch current user
    await queryClient.prefetchQuery({
      queryKey: queryKeys.auth.me,
      staleTime: Infinity,
    });

    // Prefetch case list
    await queryClient.prefetchQuery({
      queryKey: queryKeys.cases.lists(),
      staleTime: DEFAULT_STALE_TIME,
    });
  } catch (error) {
    console.warn("[Prefetch Warning]:", error);
  }
}

/**
 * Reset all queries (useful for logout)
 */
export function resetAllQueries(): void {
  queryClient.clear();
}

export default queryClient;
