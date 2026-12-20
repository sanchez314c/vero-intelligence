"use client";

/**
 * Evidence Upload Modal Component
 * Drag-and-drop file upload with metadata input
 */

import { useState, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Upload,
  File,
  FileText,
  Image,
  Video,
  Music,
  AlignLeft,
  Link as LinkIcon,
  Trash2,
  Check,
  AlertCircle,
  Loader2,
  Plus,
} from "lucide-react";
import { cn, formatFileSize } from "@/lib/utils";
import { useUploadEvidence, type UploadFile } from "../hooks";
import type { EvidenceType, EvidenceReliability } from "@vero/core";

interface UploadModalProps {
  caseId: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

const typeIcons: Record<EvidenceType, typeof FileText> = {
  DOCUMENT: FileText,
  IMAGE: Image,
  VIDEO: Video,
  AUDIO: Music,
  TEXT: AlignLeft,
  LINK: LinkIcon,
};

const reliabilities: { value: EvidenceReliability; label: string }[] = [
  { value: "UNVERIFIED", label: "Unverified" },
  { value: "LOW", label: "Low" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HIGH", label: "High" },
  { value: "CONFIRMED", label: "Confirmed" },
];

interface FileEntry {
  id: string;
  file: File;
  title: string;
  description: string;
  type: EvidenceType;
  reliability: EvidenceReliability;
  tags: string[];
  status: "pending" | "uploading" | "success" | "error";
  error?: string;
}

function detectFileType(file: File): EvidenceType {
  const mimeType = file.type;

  if (mimeType.startsWith("image/")) return "IMAGE";
  if (mimeType.startsWith("video/")) return "VIDEO";
  if (mimeType.startsWith("audio/")) return "AUDIO";
  if (
    mimeType.includes("pdf") ||
    mimeType.includes("document") ||
    mimeType.includes("spreadsheet") ||
    mimeType.includes("presentation")
  ) {
    return "DOCUMENT";
  }
  if (mimeType.startsWith("text/")) return "TEXT";

  return "DOCUMENT";
}

export function UploadModal({
  caseId,
  isOpen,
  onClose,
  onSuccess,
}: UploadModalProps) {
  const [files, setFiles] = useState<FileEntry[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadMode, setUploadMode] = useState<"file" | "link">("file");
  const [linkUrl, setLinkUrl] = useState("");
  const [linkTitle, setLinkTitle] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { uploadMultipleAsync, isUploading, progress } = useUploadEvidence({
    caseId,
    onSuccess: () => {
      onSuccess?.();
    },
    onError: (error) => {
      console.error("Upload failed:", error);
    },
  });

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);

    const droppedFiles = Array.from(e.dataTransfer.files);
    addFiles(droppedFiles);
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selectedFiles = Array.from(e.target.files);
      addFiles(selectedFiles);
    }
  };

  const addFiles = (newFiles: File[]) => {
    const entries: FileEntry[] = newFiles.map((file) => ({
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      file,
      title: file.name.replace(/\.[^/.]+$/, ""),
      description: "",
      type: detectFileType(file),
      reliability: "UNVERIFIED" as EvidenceReliability,
      tags: [],
      status: "pending" as const,
    }));

    setFiles((prev) => [...prev, ...entries]);
  };

  const removeFile = (id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const updateFile = (id: string, updates: Partial<FileEntry>) => {
    setFiles((prev) =>
      prev.map((f) => (f.id === id ? { ...f, ...updates } : f)),
    );
  };

  const handleUpload = async () => {
    if (files.length === 0) return;

    const uploadData: UploadFile[] = files
      .filter((f) => f.status === "pending")
      .map((f) => ({
        file: f.file,
        title: f.title,
        description: f.description || undefined,
        type: f.type,
        reliability: f.reliability,
        tags: f.tags,
      }));

    try {
      setFiles((prev) =>
        prev.map((f) =>
          f.status === "pending" ? { ...f, status: "uploading" } : f,
        ),
      );

      await uploadMultipleAsync(uploadData);

      setFiles((prev) =>
        prev.map((f) =>
          f.status === "uploading" ? { ...f, status: "success" } : f,
        ),
      );

      setTimeout(() => {
        setFiles([]);
        onClose();
      }, 1000);
    } catch (error) {
      setFiles((prev) =>
        prev.map((f) =>
          f.status === "uploading"
            ? { ...f, status: "error", error: "Upload failed" }
            : f,
        ),
      );
    }
  };

  const handleClose = () => {
    if (!isUploading) {
      setFiles([]);
      setLinkUrl("");
      setLinkTitle("");
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/80"
          onClick={handleClose}
        />

        {/* Modal */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="relative z-10 w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-xl border border-border bg-background shadow-2xl"
        >
          {/* Header */}
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-background px-6 py-4">
            <h2 className="text-xl font-semibold text-text-primary">
              Add Evidence
            </h2>
            <button
              onClick={handleClose}
              disabled={isUploading}
              className="rounded-lg p-2 text-text-muted transition-colors hover:bg-surface hover:text-text-primary disabled:opacity-50"
            >
              <X size={20} />
            </button>
          </div>

          {/* Mode tabs */}
          <div className="flex border-b border-border px-6">
            <button
              onClick={() => setUploadMode("file")}
              className={cn(
                "border-b-2 px-4 py-3 text-sm font-medium transition-colors",
                uploadMode === "file"
                  ? "border-emerald-500 text-emerald-400"
                  : "border-transparent text-text-muted hover:text-text-secondary",
              )}
            >
              <Upload size={16} className="mr-2 inline" />
              Upload Files
            </button>
            <button
              onClick={() => setUploadMode("link")}
              className={cn(
                "border-b-2 px-4 py-3 text-sm font-medium transition-colors",
                uploadMode === "link"
                  ? "border-emerald-500 text-emerald-400"
                  : "border-transparent text-text-muted hover:text-text-secondary",
              )}
            >
              <LinkIcon size={16} className="mr-2 inline" />
              Add Link
            </button>
          </div>

          {/* Content */}
          <div className="p-6">
            {uploadMode === "file" ? (
              <>
                {/* Drop zone */}
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={cn(
                    "cursor-pointer rounded-lg border-2 border-dashed p-12 text-center transition-colors",
                    isDragOver
                      ? "border-emerald-500 bg-emerald-900/20"
                      : "border-border hover:border-border-hover",
                  )}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    onChange={handleFileSelect}
                    className="hidden"
                    accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.json"
                  />
                  <Upload
                    size={48}
                    className={cn(
                      "mx-auto mb-4",
                      isDragOver ? "text-emerald-400" : "text-text-muted",
                    )}
                  />
                  <p className="text-lg font-medium text-text-secondary">
                    Drag and drop files here
                  </p>
                  <p className="mt-1 text-sm text-text-muted">
                    or click to browse your files
                  </p>
                  <p className="mt-2 text-xs text-text-muted">
                    Supports documents, images, videos, and audio files
                  </p>
                </div>

                {/* File list */}
                {files.length > 0 && (
                  <div className="mt-6 space-y-4">
                    <h3 className="text-sm font-medium text-text-secondary">
                      {files.length} file{files.length > 1 ? "s" : ""} selected
                    </h3>

                    <div className="max-h-64 space-y-3 overflow-y-auto">
                      {files.map((entry) => {
                        const TypeIcon = typeIcons[entry.type];

                        return (
                          <div
                            key={entry.id}
                            className="rounded-lg border border-border bg-surface p-4"
                          >
                            <div className="flex items-start gap-3">
                              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-surface-hover">
                                <TypeIcon
                                  size={20}
                                  className="text-text-muted"
                                />
                              </div>
                              <div className="min-w-0 flex-1">
                                <input
                                  type="text"
                                  value={entry.title}
                                  onChange={(e) =>
                                    updateFile(entry.id, {
                                      title: e.target.value,
                                    })
                                  }
                                  className="w-full bg-transparent text-sm font-medium text-text-primary outline-none"
                                  placeholder="Enter title"
                                />
                                <p className="mt-0.5 text-xs text-text-muted">
                                  {entry.file.name} -{" "}
                                  {formatFileSize(entry.file.size)}
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                {entry.status === "uploading" && (
                                  <Loader2
                                    size={16}
                                    className="animate-spin text-emerald-400"
                                  />
                                )}
                                {entry.status === "success" && (
                                  <Check
                                    size={16}
                                    className="text-emerald-400"
                                  />
                                )}
                                {entry.status === "error" && (
                                  <AlertCircle
                                    size={16}
                                    className="text-red-400"
                                  />
                                )}
                                <button
                                  onClick={() => removeFile(entry.id)}
                                  disabled={entry.status === "uploading"}
                                  className="rounded p-1 text-text-muted hover:bg-surface-hover hover:text-text-primary disabled:opacity-50"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            </div>

                            {/* Metadata row */}
                            <div className="mt-3 flex gap-3">
                              <select
                                value={entry.type}
                                onChange={(e) =>
                                  updateFile(entry.id, {
                                    type: e.target.value as EvidenceType,
                                  })
                                }
                                className="rounded-lg border border-border bg-surface-hover px-3 py-1.5 text-xs text-text-primary"
                              >
                                {Object.keys(typeIcons).map((type) => (
                                  <option key={type} value={type}>
                                    {type}
                                  </option>
                                ))}
                              </select>
                              <select
                                value={entry.reliability}
                                onChange={(e) =>
                                  updateFile(entry.id, {
                                    reliability: e.target
                                      .value as EvidenceReliability,
                                  })
                                }
                                className="rounded-lg border border-border bg-surface-hover px-3 py-1.5 text-xs text-text-primary"
                              >
                                {reliabilities.map((r) => (
                                  <option key={r.value} value={r.value}>
                                    {r.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Progress bar */}
                {isUploading && (
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-sm text-text-muted">
                      <span>Uploading...</span>
                      <span>{progress}%</span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface-hover">
                      <div
                        className="h-full bg-emerald-500 transition-all duration-300"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                )}
              </>
            ) : (
              /* Link mode */
              <div className="space-y-4">
                <div>
                  <label className="mb-2 block text-sm font-medium text-text-secondary">
                    URL
                  </label>
                  <input
                    type="url"
                    value={linkUrl}
                    onChange={(e) => setLinkUrl(e.target.value)}
                    placeholder="https://example.com/source"
                    className="w-full rounded-lg border border-border bg-surface px-4 py-2.5 text-text-primary placeholder:text-text-muted focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-text-secondary">
                    Title
                  </label>
                  <input
                    type="text"
                    value={linkTitle}
                    onChange={(e) => setLinkTitle(e.target.value)}
                    placeholder="Enter a title for this link"
                    className="w-full rounded-lg border border-border bg-surface px-4 py-2.5 text-text-primary placeholder:text-text-muted focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="sticky bottom-0 flex items-center justify-end gap-3 border-t border-border bg-background px-6 py-4">
            <button
              onClick={handleClose}
              disabled={isUploading}
              className="rounded-lg bg-surface-hover px-4 py-2 text-sm font-medium text-text-secondary hover:bg-surface-secondary disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={handleUpload}
              disabled={
                isUploading ||
                (uploadMode === "file"
                  ? files.length === 0
                  : !linkUrl || !linkTitle)
              }
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {isUploading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Plus size={16} />
                  {uploadMode === "file"
                    ? `Upload ${files.length} file${files.length !== 1 ? "s" : ""}`
                    : "Add Link"}
                </>
              )}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

export default UploadModal;
