/**
 * Hook for uploading evidence with React Query mutations
 */

import { useState, useCallback } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { queryKeys } from "@/lib/query-client";
import type { Evidence, EvidenceCreate, EvidenceType } from "@vero/core";

export interface UploadFile {
  file: File;
  title: string;
  description?: string;
  type: EvidenceType;
  reliability?: string;
  tags?: string[];
}

export interface UseUploadEvidenceOptions {
  caseId: string;
  onSuccess?: (data: Evidence) => void;
  onError?: (error: Error) => void;
  onProgress?: (progress: number) => void;
}

export function useUploadEvidence({
  caseId,
  onSuccess,
  onError,
  onProgress,
}: UseUploadEvidenceOptions) {
  const queryClient = useQueryClient();
  const [uploadProgress, setUploadProgress] = useState(0);

  const handleProgress = useCallback(
    (progress: number) => {
      setUploadProgress(progress);
      onProgress?.(progress);
    },
    [onProgress],
  );

  const uploadMutation = useMutation({
    mutationFn: async (uploadData: UploadFile): Promise<Evidence> => {
      const formData = new FormData();
      formData.append("file", uploadData.file);
      formData.append("title", uploadData.title);
      formData.append("type", uploadData.type);
      if (uploadData.description) {
        formData.append("description", uploadData.description);
      }
      if (uploadData.reliability) {
        formData.append("reliability", uploadData.reliability);
      }
      if (uploadData.tags && uploadData.tags.length > 0) {
        formData.append("tags", JSON.stringify(uploadData.tags));
      }

      return await apiClient.uploadEvidence(caseId, formData, handleProgress);
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.evidence.list(caseId, {}),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.cases.detail(caseId),
      });
      setUploadProgress(0);
      onSuccess?.(data);
    },
    onError: (error: Error) => {
      setUploadProgress(0);
      onError?.(error);
    },
  });

  const uploadMultipleMutation = useMutation({
    mutationFn: async (files: UploadFile[]): Promise<Evidence[]> => {
      const results: Evidence[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const formData = new FormData();
        formData.append("file", file.file);
        formData.append("title", file.title);
        formData.append("type", file.type);
        if (file.description) {
          formData.append("description", file.description);
        }
        if (file.reliability) {
          formData.append("reliability", file.reliability);
        }
        if (file.tags && file.tags.length > 0) {
          formData.append("tags", JSON.stringify(file.tags));
        }

        const evidence = await apiClient.uploadEvidence(
          caseId,
          formData,
          (progress) => {
            const overallProgress = ((i + progress / 100) / files.length) * 100;
            handleProgress(Math.round(overallProgress));
          },
        );
        results.push(evidence);
      }
      return results;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.evidence.list(caseId, {}),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.cases.detail(caseId),
      });
      setUploadProgress(0);
      // Fixed: was silently dropping the onSuccess callback for batch uploads
      if (data.length > 0) {
        onSuccess?.(data[data.length - 1]);
      }
    },
    onError: (error: Error) => {
      setUploadProgress(0);
      onError?.(error);
    },
  });

  const reset = () => {
    setUploadProgress(0);
    uploadMutation.reset();
    uploadMultipleMutation.reset();
  };

  return {
    uploadEvidence: uploadMutation.mutate,
    uploadEvidenceAsync: uploadMutation.mutateAsync,
    uploadMultiple: uploadMultipleMutation.mutate,
    uploadMultipleAsync: uploadMultipleMutation.mutateAsync,
    isUploading: uploadMutation.isPending || uploadMultipleMutation.isPending,
    progress: uploadProgress,
    isError: uploadMutation.isError || uploadMultipleMutation.isError,
    error: uploadMutation.error || uploadMultipleMutation.error,
    reset,
  };
}

export interface UseUpdateEvidenceOptions {
  onSuccess?: (data: Evidence) => void;
  onError?: (error: Error) => void;
}

export function useUpdateEvidence(
  evidenceId: string,
  caseId: string,
  options: UseUpdateEvidenceOptions = {},
) {
  const queryClient = useQueryClient();

  const updateMutation = useMutation({
    mutationFn: async (data: Partial<Evidence>): Promise<Evidence> => {
      return await apiClient.updateEvidence(evidenceId, data);
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.evidence.detail(evidenceId),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.evidence.list(caseId, {}),
      });
      options.onSuccess?.(data);
    },
    onError: (error: Error) => {
      options.onError?.(error);
    },
  });

  return {
    updateEvidence: updateMutation.mutate,
    updateEvidenceAsync: updateMutation.mutateAsync,
    isUpdating: updateMutation.isPending,
    isError: updateMutation.isError,
    error: updateMutation.error,
  };
}

export interface UseDeleteEvidenceOptions {
  caseId: string;
  onSuccess?: () => void;
  onError?: (error: Error) => void;
}

export function useDeleteEvidence(options: UseDeleteEvidenceOptions) {
  const queryClient = useQueryClient();

  const deleteMutation = useMutation({
    mutationFn: async (evidenceId: string): Promise<void> => {
      await apiClient.deleteEvidence(evidenceId);
    },
    onSuccess: (_data, evidenceId) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.evidence.list(options.caseId, {}),
      });
      queryClient.removeQueries({
        queryKey: queryKeys.evidence.detail(evidenceId),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.cases.detail(options.caseId),
      });
      options.onSuccess?.();
    },
    onError: (error: Error) => {
      options.onError?.(error);
    },
  });

  return {
    deleteEvidence: deleteMutation.mutate,
    deleteEvidenceAsync: deleteMutation.mutateAsync,
    isDeleting: deleteMutation.isPending,
    isError: deleteMutation.isError,
    error: deleteMutation.error,
  };
}

export default useUploadEvidence;
