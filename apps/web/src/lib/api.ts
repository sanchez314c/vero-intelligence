import axios, { AxiosInstance, AxiosError } from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:47231";

// Create axios instance
export const apiClient: AxiosInstance = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Add auth token to requests
apiClient.interceptors.request.use((config) => {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("vero_token") : null;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle auth errors
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      if (typeof window !== "undefined") {
        localStorage.removeItem("vero_token");
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  },
);

// Auth API
export const authApi = {
  login: (email: string, password: string) =>
    apiClient.post("/api/v1/auth/login", { email, password }),
  register: (data: { email: string; password: string; name: string }) =>
    apiClient.post("/api/v1/auth/register", data),
  logout: () => apiClient.post("/api/v1/auth/logout"),
  me: () => apiClient.get("/api/v1/auth/me"),
  refreshToken: () => apiClient.post("/api/v1/auth/refresh"),
};

// Cases API
export const casesApi = {
  list: (params?: { status?: string; page?: number; limit?: number }) =>
    apiClient.get("/api/v1/cases", { params }),
  get: (id: string) => apiClient.get(`/api/v1/cases/${id}`),
  create: (data: { title: string; description?: string }) =>
    apiClient.post("/api/v1/cases", data),
  update: (
    id: string,
    data: Partial<{ title: string; description: string; status: string }>,
  ) => apiClient.patch(`/api/v1/cases/${id}`, data),
  delete: (id: string) => apiClient.delete(`/api/v1/cases/${id}`),
};

// Evidence API
export const evidenceApi = {
  list: (caseId: string) => apiClient.get(`/api/v1/cases/${caseId}/evidence`),
  get: (caseId: string, evidenceId: string) =>
    apiClient.get(`/api/v1/cases/${caseId}/evidence/${evidenceId}`),
  upload: (caseId: string, formData: FormData) =>
    apiClient.post(`/api/v1/cases/${caseId}/evidence`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  delete: (caseId: string, evidenceId: string) =>
    apiClient.delete(`/api/v1/cases/${caseId}/evidence/${evidenceId}`),
};

// Hypotheses API
export const hypothesesApi = {
  list: (caseId: string) => apiClient.get(`/api/v1/cases/${caseId}/hypotheses`),
  get: (caseId: string, hypothesisId: string) =>
    apiClient.get(`/api/v1/cases/${caseId}/hypotheses/${hypothesisId}`),
  create: (caseId: string, data: { statement: string; confidence?: number }) =>
    apiClient.post(`/api/v1/cases/${caseId}/hypotheses`, data),
  update: (
    caseId: string,
    hypothesisId: string,
    data: Partial<{ statement: string; confidence: number; status: string }>,
  ) =>
    apiClient.patch(`/api/v1/cases/${caseId}/hypotheses/${hypothesisId}`, data),
  delete: (caseId: string, hypothesisId: string) =>
    apiClient.delete(`/api/v1/cases/${caseId}/hypotheses/${hypothesisId}`),
};

// Agents API (AI)
export const agentsApi = {
  submitTask: (data: {
    type: string;
    input: string;
    caseId?: string;
    priority?: number;
  }) => apiClient.post("/api/v1/agents/tasks", data),
  getTask: (taskId: string) => apiClient.get(`/api/v1/agents/tasks/${taskId}`),
  getTaskResult: (taskId: string) =>
    apiClient.get(`/api/v1/agents/tasks/${taskId}/result`),
  listTasks: (params?: { status?: string; type?: string }) =>
    apiClient.get("/api/v1/agents/tasks", { params }),
  cancelTask: (taskId: string) =>
    apiClient.delete(`/api/v1/agents/tasks/${taskId}`),
  getStats: () => apiClient.get("/api/v1/agents/stats"),
};

// Adversarial API (AI reasoning)
export const adversarialApi = {
  challenge: (data: {
    argument: string;
    mode: "steelman" | "devil" | "socratic" | "assessment";
    context?: string;
  }) => apiClient.post("/api/v1/adversarial/challenge", data),
  continueDialogue: (sessionId: string, data: { response: string }) =>
    apiClient.post(`/api/v1/adversarial/dialogue/${sessionId}/continue`, data),
  assess: (sessionId: string) =>
    apiClient.post(`/api/v1/adversarial/dialogue/${sessionId}/assess`),
  getSessions: () => apiClient.get("/api/v1/adversarial/sessions"),
  getSession: (sessionId: string) =>
    apiClient.get(`/api/v1/adversarial/sessions/${sessionId}`),
};

// Dashboard API
export const dashboardApi = {
  getStats: () => apiClient.get("/api/v1/dashboard/stats"),
  getRecentActivity: (limit?: number) =>
    apiClient.get("/api/v1/dashboard/activity", { params: { limit } }),
  getRecentCases: (limit?: number) =>
    apiClient.get("/api/v1/dashboard/cases", { params: { limit } }),
};

// Health API
export const healthApi = {
  check: () => apiClient.get("/health"),
  ready: () => apiClient.get("/health/ready"),
  live: () => apiClient.get("/health/live"),
};

export default apiClient;
