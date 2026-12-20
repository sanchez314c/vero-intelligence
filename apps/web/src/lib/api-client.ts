/**
 * VERO API Client
 * Centralized HTTP client for communicating with the Gateway service
 * Enhanced with Zustand auth integration and comprehensive endpoints
 */

import axios, {
  AxiosError,
  AxiosInstance,
  AxiosRequestConfig,
  InternalAxiosRequestConfig,
} from "axios";
import type {
  Case,
  CaseCreate,
  CaseUpdate,
  CaseWithRelations,
  Evidence,
  EvidenceCreate,
  EvidenceWithCustody,
  Hypothesis,
  HypothesisCreate,
  HypothesisUpdate,
} from "@vero/core";
import type {
  TimelineEvent,
  TimelineEventCreate,
  TimelineEventUpdate,
  TimelineApiResponse,
  TimelineEventResponse,
} from "@/features/timeline/types";
import type {
  Activity,
  Comment,
  CommentCreate,
  CommentUpdate,
  Notification,
  ActivityListResponse,
  CommentsListResponse,
  NotificationsListResponse,
} from "@/features/collaboration/types";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:47231";

/**
 * API Error type for consistent error handling
 */
export interface ApiError {
  message: string;
  code?: string;
  statusCode: number;
  details?: Record<string, unknown>;
}

/**
 * Parse API error response into consistent format
 */
export function parseApiError(error: unknown): ApiError {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<{ message?: string; code?: string }>;
    return {
      message:
        axiosError.response?.data?.message ||
        axiosError.message ||
        "An error occurred",
      code: axiosError.response?.data?.code,
      statusCode: axiosError.response?.status || 500,
      details: axiosError.response?.data as Record<string, unknown>,
    };
  }

  if (error instanceof Error) {
    return {
      message: error.message,
      statusCode: 500,
    };
  }

  return {
    message: "An unexpected error occurred",
    statusCode: 500,
  };
}

/**
 * Get auth state from Zustand store.
 * Uses a getter function to break the circular dependency at call time
 * without relying on CommonJS require() in an ESM context.
 */
let _authStoreGetter:
  | (() => {
      token: string | null;
      refreshToken: string | null;
      setTokens: (t: string, r: string) => void;
      logout: () => void;
    })
  | null = null;

export function registerAuthStore(getter: typeof _authStoreGetter): void {
  _authStoreGetter = getter;
}

function getAuthState() {
  if (_authStoreGetter) {
    return _authStoreGetter();
  }
  return null;
}

class ApiClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: `${API_BASE_URL}/api`,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      timeout: 30000,
      withCredentials: true,
    });

    this.setupInterceptors();
  }

  private setupInterceptors(): void {
    // Request interceptor - inject auth token
    this.client.interceptors.request.use(
      (config: InternalAxiosRequestConfig) => {
        // Try Zustand store first
        const authState = getAuthState();
        if (authState?.token) {
          config.headers.Authorization = `Bearer ${authState.token}`;
        } else {
          // Fallback to localStorage
          const token =
            typeof window !== "undefined"
              ? localStorage.getItem("vero_token")
              : null;
          if (token) {
            config.headers.Authorization = `Bearer ${token}`;
          }
        }
        return config;
      },
      (error: AxiosError) => Promise.reject(error),
    );

    // Response interceptor - handle errors and token refresh
    this.client.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        const originalRequest = error.config as InternalAxiosRequestConfig & {
          _retry?: boolean;
        };

        // Handle 401 Unauthorized
        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true;

          const authState = getAuthState();
          if (authState?.refreshToken) {
            try {
              // Attempt token refresh
              const response = await axios.post(
                `${API_BASE_URL}/api/auth/refresh`,
                {
                  refreshToken: authState.refreshToken,
                },
              );

              const { accessToken, refreshToken: newRefreshToken } =
                response.data;
              authState.setTokens(accessToken, newRefreshToken);

              // Retry original request with new token
              originalRequest.headers.Authorization = `Bearer ${accessToken}`;
              return this.client(originalRequest);
            } catch (refreshError) {
              // Refresh failed - logout user
              authState.logout();
              if (typeof window !== "undefined") {
                window.location.href = "/login";
              }
              return Promise.reject(refreshError);
            }
          } else {
            // No refresh token - clear auth and redirect
            if (typeof window !== "undefined") {
              localStorage.removeItem("vero_token");
              window.location.href = "/login";
            }
          }
        }

        return Promise.reject(error);
      },
    );
  }

  // ==================== Auth API ====================

  async login(
    email: string,
    password: string,
  ): Promise<{ accessToken: string; refreshToken: string; user: unknown }> {
    const response = await this.client.post("/auth/login", { email, password });
    return response.data;
  }

  async register(data: {
    email: string;
    password: string;
    name: string;
  }): Promise<{ accessToken: string; refreshToken: string; user: unknown }> {
    const response = await this.client.post("/auth/register", data);
    return response.data;
  }

  async logout(): Promise<void> {
    await this.client.post("/auth/logout");
  }

  async getCurrentUser(): Promise<unknown> {
    const response = await this.client.get("/auth/me");
    return response.data;
  }

  async changePassword(data: {
    currentPassword: string;
    newPassword: string;
  }): Promise<void> {
    await this.client.post("/auth/change-password", data);
  }

  // ==================== Case API ====================

  async getCases(params?: {
    status?: string;
    priority?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    data: CaseWithRelations[];
    total: number;
    page: number;
    limit: number;
  }> {
    const response = await this.client.get("/cases", { params });
    return response.data;
  }

  async getCase(id: string): Promise<CaseWithRelations> {
    const response = await this.client.get(`/cases/${id}`);
    return response.data;
  }

  async createCase(data: CaseCreate): Promise<Case> {
    const response = await this.client.post("/cases", data);
    return response.data;
  }

  async updateCase(id: string, data: CaseUpdate): Promise<Case> {
    const response = await this.client.patch(`/cases/${id}`, data);
    return response.data;
  }

  async deleteCase(id: string): Promise<void> {
    await this.client.delete(`/cases/${id}`);
  }

  async archiveCase(id: string): Promise<Case> {
    const response = await this.client.post(`/cases/${id}/archive`);
    return response.data;
  }

  // ==================== Evidence API ====================

  async getEvidence(
    caseId: string,
    params?: {
      type?: string;
      reliability?: string;
      search?: string;
      page?: number;
      limit?: number;
    },
  ): Promise<{ data: Evidence[]; total: number; page: number; limit: number }> {
    const response = await this.client.get(`/cases/${caseId}/evidence`, {
      params,
    });
    return response.data;
  }

  async getEvidenceById(id: string): Promise<EvidenceWithCustody> {
    const response = await this.client.get(`/evidence/${id}`);
    return response.data;
  }

  async uploadEvidence(
    caseId: string,
    formData: FormData,
    onProgress?: (progress: number) => void,
  ): Promise<Evidence> {
    const config: AxiosRequestConfig = {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    };

    if (onProgress) {
      config.onUploadProgress = (event) => {
        if (event.total) {
          const progress = Math.round((event.loaded * 100) / event.total);
          onProgress(progress);
        }
      };
    }

    const response = await this.client.post(
      `/cases/${caseId}/evidence`,
      formData,
      config,
    );
    return response.data;
  }

  async createTextEvidence(
    caseId: string,
    data: EvidenceCreate,
  ): Promise<Evidence> {
    const response = await this.client.post(`/cases/${caseId}/evidence`, data);
    return response.data;
  }

  async updateEvidence(id: string, data: Partial<Evidence>): Promise<Evidence> {
    const response = await this.client.patch(`/evidence/${id}`, data);
    return response.data;
  }

  async deleteEvidence(id: string): Promise<void> {
    await this.client.delete(`/evidence/${id}`);
  }

  // ==================== Hypothesis API ====================

  async getHypotheses(
    caseId: string,
    params?: {
      status?: string;
      search?: string;
      page?: number;
      limit?: number;
    },
  ): Promise<{
    data: Hypothesis[];
    total: number;
    page: number;
    limit: number;
  }> {
    const response = await this.client.get(`/cases/${caseId}/hypotheses`, {
      params,
    });
    return response.data;
  }

  async getHypothesis(caseId: string, id: string): Promise<Hypothesis> {
    const response = await this.client.get(`/cases/${caseId}/hypotheses/${id}`);
    return response.data;
  }

  async createHypothesis(
    caseId: string,
    data: HypothesisCreate,
  ): Promise<Hypothesis> {
    const response = await this.client.post(
      `/cases/${caseId}/hypotheses`,
      data,
    );
    return response.data;
  }

  async updateHypothesis(
    caseId: string,
    id: string,
    data: HypothesisUpdate,
  ): Promise<Hypothesis> {
    const response = await this.client.patch(
      `/cases/${caseId}/hypotheses/${id}`,
      data,
    );
    return response.data;
  }

  async deleteHypothesis(caseId: string, id: string): Promise<void> {
    await this.client.delete(`/cases/${caseId}/hypotheses/${id}`);
  }

  async getHypothesisMatrix(caseId: string): Promise<unknown> {
    const response = await this.client.get(
      `/cases/${caseId}/hypotheses/matrix`,
    );
    return response.data;
  }

  // ==================== Timeline API ====================

  async getTimelineEvents(
    caseId: string,
    params?: {
      startDate?: string;
      endDate?: string;
      types?: string[];
      entityIds?: string[];
      search?: string;
      page?: number;
      limit?: number;
    },
  ): Promise<TimelineApiResponse> {
    const response = await this.client.get(`/cases/${caseId}/timeline`, {
      params,
    });
    return response.data;
  }

  async getTimelineEvent(eventId: string): Promise<TimelineEventResponse> {
    const response = await this.client.get(`/timeline/${eventId}`);
    return response.data;
  }

  async createTimelineEvent(
    caseId: string,
    data: TimelineEventCreate,
  ): Promise<TimelineEvent> {
    const response = await this.client.post(`/cases/${caseId}/timeline`, data);
    return response.data;
  }

  async updateTimelineEvent(
    eventId: string,
    data: TimelineEventUpdate,
  ): Promise<TimelineEvent> {
    const response = await this.client.patch(`/timeline/${eventId}`, data);
    return response.data;
  }

  async deleteTimelineEvent(eventId: string): Promise<void> {
    await this.client.delete(`/timeline/${eventId}`);
  }

  async analyzeTimeline(caseId: string): Promise<unknown> {
    const response = await this.client.post(
      `/cases/${caseId}/timeline/analyze`,
    );
    return response.data;
  }

  // ==================== Graph API ====================

  async getGraph(caseId: string): Promise<unknown> {
    const response = await this.client.get(`/cases/${caseId}/graph`);
    return response.data;
  }

  async getGraphNodes(
    caseId: string,
    params?: { type?: string },
  ): Promise<{ nodes: unknown[] }> {
    const response = await this.client.get(`/cases/${caseId}/graph/nodes`, {
      params,
    });
    return response.data;
  }

  async getGraphEdges(caseId: string): Promise<{ edges: unknown[] }> {
    const response = await this.client.get(`/cases/${caseId}/graph/edges`);
    return response.data;
  }

  async queryGraph(caseId: string, query: unknown): Promise<unknown> {
    const response = await this.client.post(
      `/cases/${caseId}/graph/query`,
      query,
    );
    return response.data;
  }

  // ==================== Activity API ====================

  async getActivities(params?: {
    caseId?: string;
    userId?: string;
    resourceType?: string;
    page?: number;
    limit?: number;
  }): Promise<ActivityListResponse> {
    const response = await this.client.get("/activity", { params });
    return response.data;
  }

  // ==================== Comments API ====================

  async getComments(
    resourceType: string,
    resourceId: string,
    params?: { page?: number; limit?: number },
  ): Promise<CommentsListResponse> {
    const response = await this.client.get(
      `/comments/${resourceType}/${resourceId}`,
      {
        params,
      },
    );
    return response.data;
  }

  async createComment(data: CommentCreate): Promise<Comment> {
    const response = await this.client.post("/comments", data);
    return response.data;
  }

  async updateComment(
    commentId: string,
    data: CommentUpdate,
  ): Promise<Comment> {
    const response = await this.client.patch(`/comments/${commentId}`, data);
    return response.data;
  }

  async deleteComment(commentId: string): Promise<void> {
    await this.client.delete(`/comments/${commentId}`);
  }

  async addCommentReaction(
    commentId: string,
    reactionType: string,
  ): Promise<void> {
    await this.client.post(`/comments/${commentId}/reactions`, {
      type: reactionType,
    });
  }

  async removeCommentReaction(
    commentId: string,
    reactionType: string,
  ): Promise<void> {
    await this.client.delete(
      `/comments/${commentId}/reactions/${reactionType}`,
    );
  }

  // ==================== Notifications API ====================

  async getNotifications(params?: {
    unreadOnly?: boolean;
    page?: number;
    limit?: number;
  }): Promise<NotificationsListResponse> {
    const response = await this.client.get("/notifications", { params });
    return response.data;
  }

  async markNotificationRead(notificationId: string): Promise<void> {
    await this.client.post(`/notifications/${notificationId}/read`);
  }

  async markAllNotificationsRead(): Promise<void> {
    await this.client.post("/notifications/read-all");
  }

  async deleteNotification(notificationId: string): Promise<void> {
    await this.client.delete(`/notifications/${notificationId}`);
  }

  // ==================== Search API ====================

  async search(
    query: string,
    params?: { caseId?: string; type?: string; limit?: number },
  ): Promise<{ results: unknown[]; total: number }> {
    const response = await this.client.get("/search", {
      params: { q: query, ...params },
    });
    return response.data;
  }

  async searchSuggest(query: string): Promise<{ suggestions: string[] }> {
    const response = await this.client.get("/search/suggestions", {
      params: { q: query },
    });
    return response.data;
  }

  // ==================== Agents API ====================

  async startAnalysis(
    caseId: string,
    params?: unknown,
  ): Promise<{ taskId: string }> {
    const response = await this.client.post("/agents/analyze", {
      caseId,
      ...params,
    });
    return response.data;
  }

  async startSynthesis(
    caseId: string,
    params?: unknown,
  ): Promise<{ taskId: string }> {
    const response = await this.client.post("/agents/synthesize", {
      caseId,
      ...params,
    });
    return response.data;
  }

  async getAgentStatus(taskId?: string): Promise<unknown> {
    const response = await this.client.get("/agents/status", {
      params: taskId ? { taskId } : undefined,
    });
    return response.data;
  }

  // ==================== Adversarial API ====================

  async steelmanHypothesis(
    caseId: string,
    hypothesisId: string,
    params?: unknown,
  ): Promise<unknown> {
    const response = await this.client.post("/adversarial/steelman", {
      caseId,
      hypothesisId,
      ...params,
    });
    return response.data;
  }

  async stressTestHypothesis(
    caseId: string,
    hypothesisId: string,
    params?: unknown,
  ): Promise<unknown> {
    const response = await this.client.post("/adversarial/stress-test", {
      caseId,
      hypothesisId,
      ...params,
    });
    return response.data;
  }

  async devilsAdvocate(
    caseId: string,
    hypothesisId: string,
    params?: unknown,
  ): Promise<unknown> {
    const response = await this.client.post("/adversarial/devils-advocate", {
      caseId,
      hypothesisId,
      ...params,
    });
    return response.data;
  }

  async socraticDialogue(
    caseId: string,
    hypothesisId: string,
    params?: unknown,
  ): Promise<unknown> {
    const response = await this.client.post("/adversarial/socratic", {
      caseId,
      hypothesisId,
      ...params,
    });
    return response.data;
  }

  // ==================== Dashboard API ====================

  async getDashboardStats(): Promise<{
    activeCases: number;
    evidenceItems: number;
    pendingReviews: number;
    teamMembers: number;
  }> {
    const response = await this.client.get("/dashboard/stats");
    return response.data;
  }

  async getRecentCases(limit?: number): Promise<CaseWithRelations[]> {
    const response = await this.client.get("/dashboard/recent-cases", {
      params: { limit },
    });
    return response.data;
  }

  // ==================== Admin API ====================

  async getUsers(params?: {
    page?: number;
    limit?: number;
  }): Promise<{ data: unknown[]; total: number }> {
    const response = await this.client.get("/admin/users", { params });
    return response.data;
  }

  async getAuditLog(params?: {
    page?: number;
    limit?: number;
    userId?: string;
  }): Promise<{ data: unknown[]; total: number }> {
    const response = await this.client.get("/admin/audit", { params });
    return response.data;
  }

  async getSettings(): Promise<unknown> {
    const response = await this.client.get("/admin/settings");
    return response.data;
  }

  async updateSettings(settings: unknown): Promise<unknown> {
    const response = await this.client.patch("/admin/settings", settings);
    return response.data;
  }
}

export const apiClient = new ApiClient();
export default apiClient;

/**
 * Type-safe API endpoints for reference
 */
export const apiEndpoints = {
  auth: {
    login: "/api/auth/login",
    register: "/api/auth/register",
    logout: "/api/auth/logout",
    refresh: "/api/auth/refresh",
    me: "/api/auth/me",
    changePassword: "/api/auth/change-password",
  },
  cases: {
    list: "/api/cases",
    create: "/api/cases",
    get: (id: string) => `/api/cases/${id}`,
    update: (id: string) => `/api/cases/${id}`,
    delete: (id: string) => `/api/cases/${id}`,
    archive: (id: string) => `/api/cases/${id}/archive`,
  },
  evidence: {
    list: (caseId: string) => `/api/cases/${caseId}/evidence`,
    create: (caseId: string) => `/api/cases/${caseId}/evidence`,
    get: (id: string) => `/api/evidence/${id}`,
    update: (id: string) => `/api/evidence/${id}`,
    delete: (id: string) => `/api/evidence/${id}`,
  },
  hypotheses: {
    list: (caseId: string) => `/api/cases/${caseId}/hypotheses`,
    create: (caseId: string) => `/api/cases/${caseId}/hypotheses`,
    get: (caseId: string, id: string) =>
      `/api/cases/${caseId}/hypotheses/${id}`,
    update: (caseId: string, id: string) =>
      `/api/cases/${caseId}/hypotheses/${id}`,
    delete: (caseId: string, id: string) =>
      `/api/cases/${caseId}/hypotheses/${id}`,
    matrix: (caseId: string) => `/api/cases/${caseId}/hypotheses/matrix`,
  },
  graph: {
    get: (caseId: string) => `/api/cases/${caseId}/graph`,
    nodes: (caseId: string) => `/api/cases/${caseId}/graph/nodes`,
    edges: (caseId: string) => `/api/cases/${caseId}/graph/edges`,
    query: (caseId: string) => `/api/cases/${caseId}/graph/query`,
  },
  timeline: {
    list: (caseId: string) => `/api/cases/${caseId}/timeline`,
    get: (eventId: string) => `/api/timeline/${eventId}`,
    create: (caseId: string) => `/api/cases/${caseId}/timeline`,
    update: (eventId: string) => `/api/timeline/${eventId}`,
    delete: (eventId: string) => `/api/timeline/${eventId}`,
    analyze: (caseId: string) => `/api/cases/${caseId}/timeline/analyze`,
  },
  search: {
    query: "/api/search",
    suggest: "/api/search/suggest",
  },
  agents: {
    analyze: "/api/agents/analyze",
    synthesize: "/api/agents/synthesize",
    search: "/api/agents/search",
    status: "/api/agents/status",
  },
  adversarial: {
    steelman: "/api/adversarial/steelman",
    stressTest: "/api/adversarial/stress-test",
    devilsAdvocate: "/api/adversarial/devils-advocate",
    socratic: "/api/adversarial/socratic",
  },
  dashboard: {
    stats: "/api/dashboard/stats",
    recentCases: "/api/dashboard/recent-cases",
  },
  admin: {
    users: "/api/admin/users",
    audit: "/api/admin/audit",
    settings: "/api/admin/settings",
  },
} as const;
