"use client";

/**
 * Evidence Viewer Component
 * Full-screen modal for viewing evidence details
 */

import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Download,
  ExternalLink,
  FileText,
  Image,
  Video,
  Music,
  AlignLeft,
  Link as LinkIcon,
  Shield,
  Calendar,
  User,
  Tag,
  Edit2,
  Trash2,
} from "lucide-react";
import { cn, formatDate, formatDateTime, formatFileSize } from "@/lib/utils";
import { CustodyChain } from "./custody-chain";
import { useEvidenceById } from "../hooks";
import type { EvidenceType, EvidenceReliability } from "@vero/core";

interface EvidenceViewerProps {
  evidenceId: string;
  isOpen: boolean;
  onClose: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
}

const typeIcons: Record<EvidenceType, typeof FileText> = {
  DOCUMENT: FileText,
  IMAGE: Image,
  VIDEO: Video,
  AUDIO: Music,
  TEXT: AlignLeft,
  LINK: LinkIcon,
};

const reliabilityLabels: Record<
  EvidenceReliability,
  { label: string; color: string }
> = {
  UNVERIFIED: { label: "Unverified", color: "text-text-muted" },
  LOW: { label: "Low Reliability", color: "text-red-400" },
  MEDIUM: { label: "Medium Reliability", color: "text-yellow-400" },
  HIGH: { label: "High Reliability", color: "text-blue-400" },
  CONFIRMED: { label: "Confirmed", color: "text-emerald-400" },
};

export function EvidenceViewer({
  evidenceId,
  isOpen,
  onClose,
  onEdit,
  onDelete,
}: EvidenceViewerProps) {
  const { evidence, isLoading, isError } = useEvidenceById(evidenceId, {
    enabled: isOpen,
  });

  // Close on escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
      document.body.style.overflow = "hidden";
    }

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "";
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const TypeIcon = evidence?.type ? typeIcons[evidence.type] : FileText;
  const reliabilityInfo = evidence?.reliability
    ? reliabilityLabels[evidence.reliability]
    : reliabilityLabels.UNVERIFIED;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/80"
          onClick={onClose}
        />

        {/* Modal */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 0.2 }}
          className="relative z-10 flex h-[90vh] w-[90vw] max-w-7xl overflow-hidden rounded-xl border border-border bg-background shadow-2xl"
        >
          {/* Loading state */}
          {isLoading && (
            <div className="flex flex-1 items-center justify-center">
              <div className="h-10 w-10 animate-spin rounded-full border-4 border-emerald-500 border-t-transparent" />
            </div>
          )}

          {/* Error state */}
          {isError && (
            <div className="flex flex-1 flex-col items-center justify-center text-red-400">
              <FileText size={48} />
              <p className="mt-4 text-lg font-medium">
                Failed to load evidence
              </p>
              <button
                onClick={onClose}
                className="mt-4 rounded-lg bg-surface px-4 py-2 text-sm text-text-secondary hover:bg-surface-hover"
              >
                Close
              </button>
            </div>
          )}

          {/* Content */}
          {evidence && !isLoading && !isError && (
            <>
              {/* Preview panel */}
              <div className="flex flex-1 flex-col border-r border-border bg-background">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-border px-6 py-4">
                  <div className="flex items-center gap-3">
                    <TypeIcon size={24} className="text-text-muted" />
                    <h2 className="text-xl font-semibold text-text-primary">
                      {evidence.title}
                    </h2>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      className="rounded-lg bg-surface p-2 text-text-muted transition-colors hover:bg-surface-hover hover:text-text-primary"
                      title="Download"
                    >
                      <Download size={18} />
                    </button>
                    {evidence.source?.url && (
                      <a
                        href={evidence.source.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg bg-surface p-2 text-text-muted transition-colors hover:bg-surface-hover hover:text-text-primary"
                        title="Open source"
                      >
                        <ExternalLink size={18} />
                      </a>
                    )}
                    <button
                      onClick={onClose}
                      className="rounded-lg bg-surface p-2 text-text-muted transition-colors hover:bg-surface-hover hover:text-text-primary"
                    >
                      <X size={18} />
                    </button>
                  </div>
                </div>

                {/* Preview area */}
                <div className="flex flex-1 items-center justify-center p-8">
                  {evidence.type === "IMAGE" && evidence.storageKey ? (
                    <img
                      src={`/api/files/${evidence.storageKey}`}
                      alt={evidence.title}
                      className="max-h-full max-w-full rounded-lg object-contain"
                    />
                  ) : evidence.type === "VIDEO" && evidence.storageKey ? (
                    <video
                      src={`/api/files/${evidence.storageKey}`}
                      controls
                      className="max-h-full max-w-full rounded-lg"
                    />
                  ) : evidence.type === "AUDIO" && evidence.storageKey ? (
                    <div className="w-full max-w-lg rounded-lg bg-surface p-8">
                      <Music
                        size={64}
                        className="mx-auto mb-4 text-text-muted"
                      />
                      <audio
                        src={`/api/files/${evidence.storageKey}`}
                        controls
                        className="w-full"
                      />
                    </div>
                  ) : evidence.type === "DOCUMENT" && evidence.storageKey ? (
                    <iframe
                      src={`/api/files/${evidence.storageKey}`}
                      className="h-full w-full rounded-lg bg-white"
                      title={evidence.title}
                    />
                  ) : evidence.type === "TEXT" && evidence.content ? (
                    <div className="h-full w-full overflow-auto rounded-lg bg-surface p-6">
                      <pre className="whitespace-pre-wrap font-mono text-sm text-text-secondary">
                        {evidence.content}
                      </pre>
                    </div>
                  ) : evidence.type === "LINK" && evidence.source?.url ? (
                    <div className="rounded-lg border border-border bg-surface p-8 text-center">
                      <LinkIcon
                        size={64}
                        className="mx-auto mb-4 text-cyan-400"
                      />
                      <a
                        href={evidence.source.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-lg text-cyan-400 hover:underline"
                      >
                        {evidence.source.url}
                      </a>
                    </div>
                  ) : (
                    <div className="text-center">
                      <TypeIcon
                        size={64}
                        className="mx-auto mb-4 text-text-muted"
                      />
                      <p className="text-text-muted">Preview not available</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Metadata panel */}
              <div className="flex w-96 flex-col overflow-y-auto bg-background">
                {/* Actions */}
                <div className="flex gap-2 border-b border-border p-4">
                  {onEdit && (
                    <button
                      onClick={onEdit}
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-surface px-4 py-2 text-sm font-medium text-text-secondary hover:bg-surface-hover"
                    >
                      <Edit2 size={16} />
                      Edit
                    </button>
                  )}
                  {onDelete && (
                    <button
                      onClick={onDelete}
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-900/30 px-4 py-2 text-sm font-medium text-red-400 hover:bg-red-900/50"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>

                {/* Metadata sections */}
                <div className="flex-1 space-y-6 p-4">
                  {/* Description */}
                  {evidence.description && (
                    <section>
                      <h3 className="mb-2 text-sm font-medium uppercase text-text-muted">
                        Description
                      </h3>
                      <p className="text-sm text-text-secondary">
                        {evidence.description}
                      </p>
                    </section>
                  )}

                  {/* Details */}
                  <section>
                    <h3 className="mb-2 text-sm font-medium uppercase text-text-muted">
                      Details
                    </h3>
                    <dl className="space-y-2 text-sm">
                      <div className="flex items-center justify-between">
                        <dt className="text-text-muted">Type</dt>
                        <dd className="text-text-primary">{evidence.type}</dd>
                      </div>
                      <div className="flex items-center justify-between">
                        <dt className="flex items-center gap-1.5 text-text-muted">
                          <Shield size={12} />
                          Reliability
                        </dt>
                        <dd className={reliabilityInfo.color}>
                          {reliabilityInfo.label}
                        </dd>
                      </div>
                      {evidence.fileSize && (
                        <div className="flex items-center justify-between">
                          <dt className="text-text-muted">Size</dt>
                          <dd className="text-text-primary">
                            {formatFileSize(evidence.fileSize)}
                          </dd>
                        </div>
                      )}
                      <div className="flex items-center justify-between">
                        <dt className="flex items-center gap-1.5 text-text-muted">
                          <Calendar size={12} />
                          Created
                        </dt>
                        <dd className="text-text-primary">
                          {formatDateTime(evidence.createdAt)}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between">
                        <dt className="text-text-muted">Updated</dt>
                        <dd className="text-text-primary">
                          {formatDateTime(evidence.updatedAt)}
                        </dd>
                      </div>
                    </dl>
                  </section>

                  {/* Source */}
                  {evidence.source && (
                    <section>
                      <h3 className="mb-2 text-sm font-medium uppercase text-text-muted">
                        Source
                      </h3>
                      <dl className="space-y-2 text-sm">
                        <div className="flex items-center justify-between">
                          <dt className="flex items-center gap-1.5 text-text-muted">
                            <User size={12} />
                            Name
                          </dt>
                          <dd className="text-text-primary">
                            {evidence.source.name}
                          </dd>
                        </div>
                        {evidence.source.author && (
                          <div className="flex items-center justify-between">
                            <dt className="text-text-muted">Author</dt>
                            <dd className="text-text-primary">
                              {evidence.source.author}
                            </dd>
                          </div>
                        )}
                        {evidence.source.publishedAt && (
                          <div className="flex items-center justify-between">
                            <dt className="text-text-muted">Published</dt>
                            <dd className="text-text-primary">
                              {formatDate(evidence.source.publishedAt)}
                            </dd>
                          </div>
                        )}
                        {evidence.source.notes && (
                          <div>
                            <dt className="mb-1 text-text-muted">Notes</dt>
                            <dd className="text-text-secondary">
                              {evidence.source.notes}
                            </dd>
                          </div>
                        )}
                      </dl>
                    </section>
                  )}

                  {/* Tags */}
                  {evidence.tags && evidence.tags.length > 0 && (
                    <section>
                      <h3 className="mb-2 flex items-center gap-1.5 text-sm font-medium uppercase text-text-muted">
                        <Tag size={12} />
                        Tags
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {evidence.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full bg-surface-hover px-2.5 py-0.5 text-sm text-text-secondary"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </section>
                  )}

                  {/* Chain of Custody */}
                  {evidence.chainOfCustody &&
                    evidence.chainOfCustody.length > 0 && (
                      <section>
                        <h3 className="mb-3 text-sm font-medium uppercase text-text-muted">
                          Chain of Custody
                        </h3>
                        <CustodyChain events={evidence.chainOfCustody} />
                      </section>
                    )}
                </div>
              </div>
            </>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

export default EvidenceViewer;
