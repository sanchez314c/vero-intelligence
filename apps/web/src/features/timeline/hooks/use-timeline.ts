/**
 * useTimeline Hook
 * Fetches and manages timeline events for a case
 */

"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-client";
import { apiClient } from "@/lib/api-client";
import type {
  TimelineEvent,
  TimelineEventCreate,
  TimelineEventUpdate,
  TimelineFilters,
} from "../types";

interface UseTimelineOptions {
  caseId: string;
  filters?: Partial<TimelineFilters>;
  enabled?: boolean;
}

interface UseTimelineReturn {
  events: TimelineEvent[];
  total: number;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  refetch: () => void;
  createEvent: (
    data: Omit<TimelineEventCreate, "caseId">,
  ) => Promise<TimelineEvent>;
  updateEvent: (
    eventId: string,
    data: TimelineEventUpdate,
  ) => Promise<TimelineEvent>;
  deleteEvent: (eventId: string) => Promise<void>;
  isCreating: boolean;
  isUpdating: boolean;
  isDeleting: boolean;
}

export function useTimeline({
  caseId,
  filters,
  enabled = true,
}: UseTimelineOptions): UseTimelineReturn {
  const queryClient = useQueryClient();

  const queryFilters = {
    startDate: filters?.startDate?.toISOString(),
    endDate: filters?.endDate?.toISOString(),
    types: filters?.eventTypes,
    entityIds: filters?.entityIds,
    search: filters?.searchQuery,
  };

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: queryKeys.timeline.list(caseId, queryFilters),
    queryFn: () => apiClient.getTimelineEvents(caseId, queryFilters),
    enabled: enabled && !!caseId,
    staleTime: 30000,
  });

  const createMutation = useMutation({
    mutationFn: (eventData: Omit<TimelineEventCreate, "caseId">) =>
      apiClient.createTimelineEvent(caseId, { ...eventData, caseId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.timeline.lists() });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({
      eventId,
      data,
    }: {
      eventId: string;
      data: TimelineEventUpdate;
    }) => apiClient.updateTimelineEvent(eventId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.timeline.lists() });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (eventId: string) => apiClient.deleteTimelineEvent(eventId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.timeline.lists() });
    },
  });

  return {
    events: data?.data ?? [],
    total: data?.total ?? 0,
    isLoading,
    isError,
    error: error as Error | null,
    refetch,
    createEvent: (eventData) => createMutation.mutateAsync(eventData),
    updateEvent: (eventId, updateData) =>
      updateMutation.mutateAsync({ eventId, data: updateData }),
    deleteEvent: (eventId) => deleteMutation.mutateAsync(eventId),
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
  };
}

/**
 * Hook for fetching a single timeline event
 */
export function useTimelineEvent(eventId: string | null) {
  return useQuery({
    queryKey: queryKeys.timeline.detail(eventId ?? ""),
    queryFn: () => apiClient.getTimelineEvent(eventId!),
    enabled: !!eventId,
  });
}
