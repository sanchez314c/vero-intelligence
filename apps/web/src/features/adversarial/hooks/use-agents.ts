/**
 * Hook for subscribing to agent status updates via SSE
 */

"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { agentApi } from "@/lib/api";

export type AgentStatusType =
  | "PENDING"
  | "QUEUED"
  | "RUNNING"
  | "COMPLETED"
  | "FAILED"
  | "CANCELLED"
  | "TIMEOUT";

export interface AgentProgress {
  percentage: number;
  currentStep?: string;
  totalSteps?: number;
  completedSteps?: number;
  startedAt: Date;
  estimatedCompletionAt?: Date;
  tokensUsed: number;
  lastUpdateAt: Date;
}

export interface AgentTask {
  id: string;
  type: "SEARCH" | "ANALYZE" | "SYNTHESIZE" | "CHALLENGE";
  mode?: "STEELMAN" | "DEVIL_ADVOCATE" | "SOCRATIC" | "ASSESSMENT";
  status: AgentStatusType;
  progress?: AgentProgress;
  caseId: string;
  hypothesisId?: string;
  startedAt?: Date;
  completedAt?: Date;
  error?: {
    code: string;
    message: string;
    retryable: boolean;
  };
}

export interface AgentStatusUpdate {
  taskId: string;
  status: AgentStatusType;
  progress?: AgentProgress;
  message?: string;
  timestamp: Date;
}

export interface UseAgentsOptions {
  caseId?: string;
  autoConnect?: boolean;
  onStatusChange?: (update: AgentStatusUpdate) => void;
  onError?: (error: Error) => void;
}

export interface UseAgentsResult {
  tasks: AgentTask[];
  activeTasks: AgentTask[];
  isConnected: boolean;
  isLoading: boolean;
  error: Error | null;
  connect: () => void;
  disconnect: () => void;
  cancelTask: (taskId: string) => Promise<void>;
  refetch: () => Promise<void>;
}

const STATUS_MESSAGES: Record<AgentStatusType, string> = {
  PENDING: "Initializing...",
  QUEUED: "Waiting in queue...",
  RUNNING: "Processing...",
  COMPLETED: "Task completed",
  FAILED: "Task failed",
  CANCELLED: "Task cancelled",
  TIMEOUT: "Task timed out",
};

/**
 * Hook for subscribing to agent status updates
 */
export function useAgents(options: UseAgentsOptions = {}): UseAgentsResult {
  const { caseId, autoConnect = true, onStatusChange, onError } = options;
  const [tasks, setTasks] = useState<AgentTask[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const eventSourceRef = useRef<EventSource | null>(null);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout>>();

  // Fetch initial tasks
  const fetchTasks = useCallback(async () => {
    if (!caseId) return;

    setIsLoading(true);
    try {
      const response = await agentApi.getTasks(caseId);
      setTasks(response.data.data ?? []);
      setError(null);
    } catch (err) {
      const e = err instanceof Error ? err : new Error("Failed to fetch tasks");
      setError(e);
      onError?.(e);
    } finally {
      setIsLoading(false);
    }
  }, [caseId, onError]);

  // Connect to SSE stream
  const connect = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }

    const baseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:51000";
    const url = caseId
      ? `${baseUrl}/api/agents/status?caseId=${caseId}`
      : `${baseUrl}/api/agents/status`;

    const eventSource = new EventSource(url, { withCredentials: true });
    eventSourceRef.current = eventSource;

    eventSource.onopen = () => {
      setIsConnected(true);
      setError(null);
      // Clear any pending reconnect
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
    };

    eventSource.onmessage = (event) => {
      try {
        const update: AgentStatusUpdate = JSON.parse(event.data);

        // Update tasks list
        setTasks((prev) => {
          const index = prev.findIndex((t) => t.id === update.taskId);
          if (index === -1) {
            // New task - refetch to get full details
            fetchTasks();
            return prev;
          }

          const updated = [...prev];
          updated[index] = {
            ...updated[index],
            status: update.status,
            progress: update.progress,
          };
          return updated;
        });

        onStatusChange?.(update);
      } catch (err) {
        console.error("Failed to parse SSE message:", err);
      }
    };

    eventSource.onerror = () => {
      setIsConnected(false);
      eventSource.close();

      // Attempt reconnect after 5 seconds
      reconnectTimeoutRef.current = setTimeout(() => {
        if (autoConnect) {
          connect();
        }
      }, 5000);
    };
  }, [caseId, autoConnect, onStatusChange, fetchTasks]);

  // Disconnect from SSE stream
  const disconnect = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
    }
    setIsConnected(false);
  }, []);

  // Cancel a task
  const cancelTask = useCallback(
    async (taskId: string) => {
      try {
        await agentApi.cancelTask(taskId);
        setTasks((prev) =>
          prev.map((t) =>
            t.id === taskId
              ? { ...t, status: "CANCELLED" as AgentStatusType }
              : t,
          ),
        );
      } catch (err) {
        const e =
          err instanceof Error ? err : new Error("Failed to cancel task");
        setError(e);
        onError?.(e);
        throw e;
      }
    },
    [onError],
  );

  // Auto-connect on mount
  useEffect(() => {
    fetchTasks();
    if (autoConnect) {
      connect();
    }
    return () => {
      disconnect();
    };
  }, [fetchTasks, connect, disconnect, autoConnect]);

  // Calculate active tasks
  const activeTasks = tasks.filter(
    (t) =>
      t.status === "PENDING" || t.status === "QUEUED" || t.status === "RUNNING",
  );

  return {
    tasks,
    activeTasks,
    isConnected,
    isLoading,
    error,
    connect,
    disconnect,
    cancelTask,
    refetch: fetchTasks,
  };
}

/**
 * Get human-readable status message
 */
export function getAgentStatusMessage(
  status: AgentStatusType,
  step?: string,
): string {
  if (step) return step;
  return STATUS_MESSAGES[status] ?? "Unknown status";
}

export default useAgents;
