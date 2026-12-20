/**
 * useGraph Hook
 *
 * Fetches and manages graph data for a case
 */

"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import type { Graph, GraphNode, Edge } from "@vero/core";
import type {
  D3Graph,
  GraphApiResponse,
  NodeDetailResponse,
  PathsResponse,
  GraphPath,
} from "../types";
import { transformGraphToD3 } from "../lib/graph-utils";

/**
 * API client configuration
 */
const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:47231",
  headers: {
    "Content-Type": "application/json",
  },
});

/**
 * Fetch graph data for a case
 */
async function fetchGraph(caseId: string): Promise<D3Graph> {
  const response = await api.get<GraphApiResponse>(
    `/api/cases/${caseId}/graph`,
  );

  if (!response.data.success) {
    throw new Error(response.data.error || "Failed to fetch graph");
  }

  return transformGraphToD3(response.data.data);
}

/**
 * Fetch node details
 */
async function fetchNodeDetails(
  nodeId: string,
): Promise<NodeDetailResponse["data"]> {
  const response = await api.get<NodeDetailResponse>(
    `/api/graph/node/${nodeId}`,
  );

  if (!response.data.success) {
    throw new Error(response.data.error || "Failed to fetch node details");
  }

  return response.data.data;
}

/**
 * Find paths between two nodes
 */
async function findPaths(
  fromId: string,
  toId: string,
): Promise<PathsResponse["data"]> {
  const response = await api.get<PathsResponse>(`/api/graph/paths`, {
    params: { from: fromId, to: toId },
  });

  if (!response.data.success) {
    throw new Error(response.data.error || "Failed to find paths");
  }

  return response.data.data;
}

/**
 * Graph query options
 */
interface UseGraphOptions {
  caseId: string;
  enabled?: boolean;
  refetchInterval?: number;
}

/**
 * Hook return type
 */
interface UseGraphReturn {
  // Graph data
  graph: D3Graph | undefined;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;

  // Node details
  selectedNodeDetails: NodeDetailResponse["data"] | undefined;
  isLoadingNodeDetails: boolean;
  fetchNodeDetails: (nodeId: string) => void;

  // Path finding
  paths: PathsResponse["data"] | undefined;
  isLoadingPaths: boolean;
  findPathsBetween: (fromId: string, toId: string) => void;
  clearPaths: () => void;

  // Mutations
  refetch: () => void;
}

/**
 * Main graph data hook
 */
export function useGraph({
  caseId,
  enabled = true,
  refetchInterval,
}: UseGraphOptions): UseGraphReturn {
  const queryClient = useQueryClient();

  // Main graph query
  const graphQuery = useQuery({
    queryKey: ["graph", caseId],
    queryFn: () => fetchGraph(caseId),
    enabled: enabled && !!caseId,
    refetchInterval,
    staleTime: 30000, // Consider data fresh for 30 seconds
  });

  // Node details query (manually triggered)
  const nodeDetailsQuery = useQuery({
    queryKey: ["nodeDetails"],
    queryFn: () =>
      Promise.resolve(undefined as NodeDetailResponse["data"] | undefined),
    enabled: false,
    staleTime: Infinity,
  });

  // Paths query (manually triggered)
  const pathsQuery = useQuery({
    queryKey: ["paths"],
    queryFn: () =>
      Promise.resolve(undefined as PathsResponse["data"] | undefined),
    enabled: false,
    staleTime: Infinity,
  });

  // Fetch node details mutation
  const fetchNodeDetailsMutation = useMutation({
    mutationFn: fetchNodeDetails,
    onSuccess: (data) => {
      queryClient.setQueryData(["nodeDetails"], data);
    },
  });

  // Find paths mutation
  const findPathsMutation = useMutation({
    mutationFn: ({ fromId, toId }: { fromId: string; toId: string }) =>
      findPaths(fromId, toId),
    onSuccess: (data) => {
      queryClient.setQueryData(["paths"], data);
    },
  });

  return {
    // Graph data
    graph: graphQuery.data,
    isLoading: graphQuery.isLoading,
    isError: graphQuery.isError,
    error: graphQuery.error,

    // Node details
    selectedNodeDetails: nodeDetailsQuery.data,
    isLoadingNodeDetails: fetchNodeDetailsMutation.isPending,
    fetchNodeDetails: (nodeId: string) =>
      fetchNodeDetailsMutation.mutate(nodeId),

    // Path finding
    paths: pathsQuery.data,
    isLoadingPaths: findPathsMutation.isPending,
    findPathsBetween: (fromId: string, toId: string) =>
      findPathsMutation.mutate({ fromId, toId }),
    clearPaths: () => queryClient.setQueryData(["paths"], undefined),

    // Mutations
    refetch: () => graphQuery.refetch(),
  };
}

/**
 * Hook for graph statistics
 */
export function useGraphStats(caseId: string) {
  return useQuery({
    queryKey: ["graphStats", caseId],
    queryFn: async () => {
      const response = await api.get(`/api/cases/${caseId}/graph/stats`);
      return response.data.data;
    },
    enabled: !!caseId,
    staleTime: 60000,
  });
}

/**
 * Mock data hook for development/testing
 */
export function useGraphMock(caseId: string): UseGraphReturn {
  // Generate mock graph data
  const mockGraph: D3Graph = {
    nodes: [
      {
        id: "1",
        type: "PERSON",
        label: "John Smith",
        confidence: 0.95,
        isVerified: true,
        data: {} as GraphNode,
        radius: 35,
        color: "#3b82f6",
        shape: "circle",
        opacity: 0.97,
        x: 300,
        y: 300,
      },
      {
        id: "2",
        type: "ORGANIZATION",
        label: "Acme Corp",
        confidence: 0.85,
        isVerified: true,
        data: {} as GraphNode,
        radius: 40,
        color: "#8b5cf6",
        shape: "rect",
        opacity: 0.9,
        x: 500,
        y: 200,
      },
      {
        id: "3",
        type: "LOCATION",
        label: "New York Office",
        confidence: 0.9,
        isVerified: false,
        data: {} as GraphNode,
        radius: 30,
        color: "#22c55e",
        shape: "diamond",
        opacity: 0.93,
        x: 200,
        y: 450,
      },
      {
        id: "4",
        type: "EVENT",
        label: "Board Meeting",
        confidence: 0.7,
        isVerified: false,
        data: {} as GraphNode,
        radius: 28,
        color: "#f97316",
        shape: "hexagon",
        opacity: 0.79,
        x: 600,
        y: 400,
      },
      {
        id: "5",
        type: "DOCUMENT",
        label: "Contract #1234",
        confidence: 0.98,
        isVerified: true,
        data: {} as GraphNode,
        radius: 25,
        color: "#6b7280",
        shape: "rect",
        opacity: 0.99,
        x: 400,
        y: 500,
      },
      {
        id: "6",
        type: "CLAIM",
        label: "Fraud Allegation",
        confidence: 0.45,
        isVerified: false,
        data: {} as GraphNode,
        radius: 32,
        color: "#ef4444",
        shape: "triangle",
        opacity: 0.62,
        x: 150,
        y: 200,
      },
    ],
    links: [
      {
        id: "e1",
        source: "1",
        target: "2",
        type: "WORKS_FOR",
        confidence: 0.95,
        isVerified: true,
        data: {} as Edge,
        strokeWidth: 3,
        lineStyle: "solid",
        color: "#475569",
        label: "Works For",
        opacity: 0.97,
      },
      {
        id: "e2",
        source: "2",
        target: "3",
        type: "LOCATED_AT",
        confidence: 0.9,
        isVerified: true,
        data: {} as Edge,
        strokeWidth: 2.5,
        lineStyle: "solid",
        color: "#475569",
        label: "Located At",
        opacity: 0.93,
      },
      {
        id: "e3",
        source: "1",
        target: "4",
        type: "PARTICIPATED_IN",
        confidence: 0.7,
        isVerified: false,
        data: {} as Edge,
        strokeWidth: 2,
        lineStyle: "dashed",
        color: "#94a3b8",
        label: "Participated In",
        opacity: 0.79,
      },
      {
        id: "e4",
        source: "1",
        target: "5",
        type: "AUTHORED",
        confidence: 0.85,
        isVerified: true,
        data: {} as Edge,
        strokeWidth: 2.5,
        lineStyle: "solid",
        color: "#475569",
        label: "Authored",
        opacity: 0.9,
      },
      {
        id: "e5",
        source: "6",
        target: "1",
        type: "RELATED_TO",
        confidence: 0.4,
        isVerified: false,
        data: {} as Edge,
        strokeWidth: 1.5,
        lineStyle: "dotted",
        color: "#94a3b8",
        label: "Related To",
        opacity: 0.58,
      },
      {
        id: "e6",
        source: "4",
        target: "3",
        type: "LOCATED_AT",
        confidence: 0.8,
        isVerified: false,
        data: {} as Edge,
        strokeWidth: 2,
        lineStyle: "dashed",
        color: "#94a3b8",
        label: "Located At",
        opacity: 0.86,
      },
    ],
    metadata: {
      nodeCount: 6,
      edgeCount: 6,
      lastUpdated: new Date(),
    },
  };

  return {
    graph: mockGraph,
    isLoading: false,
    isError: false,
    error: null,
    selectedNodeDetails: undefined,
    isLoadingNodeDetails: false,
    fetchNodeDetails: () => {},
    paths: undefined,
    isLoadingPaths: false,
    findPathsBetween: () => {},
    clearPaths: () => {},
    refetch: () => {},
  };
}
