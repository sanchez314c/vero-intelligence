/**
 * Hook for managing adversarial challenge sessions
 */

"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { adversarialApi, ChallengeStartInput } from "@/lib/api";

export type AgentMode =
  | "STEELMAN"
  | "DEVIL_ADVOCATE"
  | "SOCRATIC"
  | "ASSESSMENT";

export interface ChallengeMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  confidenceDelta?: number;
  reasoning?: ReasoningStep[];
  citations?: Citation[];
}

export interface ReasoningStep {
  id: string;
  stepNumber: number;
  type: "OBSERVATION" | "INFERENCE" | "CONCLUSION" | "QUESTION" | "ASSUMPTION";
  content: string;
  confidence: number;
  supportingCitations: string[];
  dependsOn: string[];
}

export interface Citation {
  id: string;
  evidenceId?: string;
  sourceType: "EVIDENCE" | "EXTERNAL" | "INFERENCE";
  title: string;
  excerpt?: string;
  url?: string;
  confidence: number;
  relevance: number;
}

export interface ChallengeSession {
  id: string;
  hypothesisId: string;
  caseId: string;
  mode: AgentMode;
  messages: ChallengeMessage[];
  currentConfidence: number;
  initialConfidence: number;
  status: "active" | "completed" | "error";
  startedAt: Date;
  endedAt?: Date;
}

export interface UseChallengeOptions {
  onMessage?: (message: ChallengeMessage) => void;
  onError?: (error: Error) => void;
  onSessionEnd?: (session: ChallengeSession) => void;
}

export interface UseChallengeResult {
  session: ChallengeSession | null;
  isStarting: boolean;
  isSending: boolean;
  isEnding: boolean;
  error: Error | null;
  startChallenge: (
    input: Omit<ChallengeStartInput, "evidenceIds"> & {
      evidenceIds?: string[];
    },
  ) => Promise<void>;
  sendMessage: (message: string) => Promise<void>;
  endChallenge: () => Promise<void>;
  clearSession: () => void;
}

/**
 * Hook for managing adversarial challenge sessions with streaming support
 */
export function useChallenge(
  options: UseChallengeOptions = {},
): UseChallengeResult {
  const { onMessage, onError, onSessionEnd } = options;
  const [session, setSession] = useState<ChallengeSession | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const messageIdCounter = useRef(0);

  // Generate unique message ID
  const generateMessageId = useCallback(() => {
    messageIdCounter.current += 1;
    return `msg-${Date.now()}-${messageIdCounter.current}`;
  }, []);

  // Start challenge mutation
  const startMutation = useMutation({
    mutationFn: async (input: ChallengeStartInput) => {
      const response = await adversarialApi.startChallenge(input);
      return response.data.data;
    },
    onSuccess: (data) => {
      const newSession: ChallengeSession = {
        id: data.sessionId,
        hypothesisId: data.hypothesisId,
        caseId: data.caseId,
        mode: data.mode,
        messages: data.initialResponse
          ? [
              {
                id: generateMessageId(),
                role: "assistant",
                content: data.initialResponse.content,
                timestamp: new Date(),
                confidenceDelta: data.initialResponse.confidenceDelta,
                reasoning: data.initialResponse.reasoning,
                citations: data.initialResponse.citations,
              },
            ]
          : [],
        currentConfidence: data.currentConfidence ?? data.initialConfidence,
        initialConfidence: data.initialConfidence,
        status: "active",
        startedAt: new Date(),
      };
      setSession(newSession);
      setError(null);
    },
    onError: (err: Error) => {
      setError(err);
      onError?.(err);
    },
  });

  // Send message mutation
  const sendMutation = useMutation({
    mutationFn: async ({
      sessionId,
      message,
    }: {
      sessionId: string;
      message: string;
    }) => {
      const response = await adversarialApi.sendMessage(sessionId, message);
      return response.data.data;
    },
    onMutate: async ({ message }) => {
      // Optimistically add user message
      const userMessage: ChallengeMessage = {
        id: generateMessageId(),
        role: "user",
        content: message,
        timestamp: new Date(),
      };

      setSession((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          messages: [...prev.messages, userMessage],
        };
      });

      onMessage?.(userMessage);
    },
    onSuccess: (data) => {
      const assistantMessage: ChallengeMessage = {
        id: generateMessageId(),
        role: "assistant",
        content: data.content,
        timestamp: new Date(),
        confidenceDelta: data.confidenceDelta,
        reasoning: data.reasoning,
        citations: data.citations,
      };

      setSession((prev) => {
        if (!prev) return prev;
        const newConfidence =
          prev.currentConfidence + (data.confidenceDelta ?? 0);
        return {
          ...prev,
          messages: [...prev.messages, assistantMessage],
          currentConfidence: Math.max(0, Math.min(1, newConfidence)),
        };
      });

      onMessage?.(assistantMessage);
    },
    onError: (err: Error) => {
      setError(err);
      onError?.(err);
    },
  });

  // End session mutation
  const endMutation = useMutation({
    mutationFn: async (sessionId: string) => {
      const response = await adversarialApi.endSession(sessionId);
      return response.data.data;
    },
    onSuccess: (data) => {
      setSession((prev) => {
        if (!prev) return prev;
        const endedSession: ChallengeSession = {
          ...prev,
          status: "completed",
          endedAt: new Date(),
          currentConfidence: data.finalConfidence ?? prev.currentConfidence,
        };
        onSessionEnd?.(endedSession);
        return endedSession;
      });
    },
    onError: (err: Error) => {
      setError(err);
      onError?.(err);
    },
  });

  // Start challenge
  const startChallenge = useCallback(
    async (
      input: Omit<ChallengeStartInput, "evidenceIds"> & {
        evidenceIds?: string[];
      },
    ) => {
      await startMutation.mutateAsync({
        ...input,
        evidenceIds: input.evidenceIds ?? [],
      });
    },
    [startMutation],
  );

  // Send message
  const sendMessage = useCallback(
    async (message: string) => {
      if (!session?.id) {
        throw new Error("No active challenge session");
      }
      await sendMutation.mutateAsync({ sessionId: session.id, message });
    },
    [session?.id, sendMutation],
  );

  // End challenge
  const endChallenge = useCallback(async () => {
    if (!session?.id) {
      throw new Error("No active challenge session");
    }
    await endMutation.mutateAsync(session.id);
  }, [session?.id, endMutation]);

  // Clear session
  const clearSession = useCallback(() => {
    setSession(null);
    setError(null);
  }, []);

  return {
    session,
    isStarting: startMutation.isPending,
    isSending: sendMutation.isPending,
    isEnding: endMutation.isPending,
    error,
    startChallenge,
    sendMessage,
    endChallenge,
    clearSession,
  };
}

export default useChallenge;
