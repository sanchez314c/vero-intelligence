import { EvidenceType, EvidenceReliability } from "../types/evidence.types.js";

/**
 * Allowed MIME types per evidence type
 */
export const EVIDENCE_MIME_TYPES: Record<EvidenceType, readonly string[]> = {
  [EvidenceType.DOCUMENT]: [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/vnd.ms-powerpoint",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "application/rtf",
    "text/plain",
    "text/csv",
    "application/json",
    "application/xml",
    "text/xml",
  ],
  [EvidenceType.IMAGE]: [
    "image/jpeg",
    "image/png",
    "image/gif",
    "image/webp",
    "image/svg+xml",
    "image/tiff",
    "image/bmp",
    "image/heic",
    "image/heif",
  ],
  [EvidenceType.VIDEO]: [
    "video/mp4",
    "video/mpeg",
    "video/quicktime",
    "video/webm",
    "video/x-msvideo",
    "video/x-ms-wmv",
    "video/x-flv",
  ],
  [EvidenceType.AUDIO]: [
    "audio/mpeg",
    "audio/mp3",
    "audio/wav",
    "audio/ogg",
    "audio/webm",
    "audio/aac",
    "audio/flac",
    "audio/x-m4a",
  ],
  [EvidenceType.TEXT]: [
    "text/plain",
    "text/html",
    "text/markdown",
    "text/csv",
    "application/json",
  ],
  [EvidenceType.LINK]: [],
} as const;

/**
 * Check if a MIME type is allowed for an evidence type
 */
export function isAllowedMimeType(
  evidenceType: EvidenceType,
  mimeType: string,
): boolean {
  const allowed = EVIDENCE_MIME_TYPES[evidenceType];
  if (allowed.length === 0) return true;
  return allowed.includes(mimeType);
}

/**
 * Maximum file sizes per evidence type (in bytes)
 */
export const EVIDENCE_MAX_FILE_SIZE: Record<EvidenceType, number> = {
  [EvidenceType.DOCUMENT]: 100 * 1024 * 1024, // 100 MB
  [EvidenceType.IMAGE]: 50 * 1024 * 1024, // 50 MB
  [EvidenceType.VIDEO]: 2 * 1024 * 1024 * 1024, // 2 GB
  [EvidenceType.AUDIO]: 500 * 1024 * 1024, // 500 MB
  [EvidenceType.TEXT]: 10 * 1024 * 1024, // 10 MB
  [EvidenceType.LINK]: 0, // No file
} as const;

/**
 * Human-readable file size limits
 */
export const EVIDENCE_MAX_FILE_SIZE_DISPLAY: Record<EvidenceType, string> = {
  [EvidenceType.DOCUMENT]: "100 MB",
  [EvidenceType.IMAGE]: "50 MB",
  [EvidenceType.VIDEO]: "2 GB",
  [EvidenceType.AUDIO]: "500 MB",
  [EvidenceType.TEXT]: "10 MB",
  [EvidenceType.LINK]: "N/A",
} as const;

/**
 * Display names for evidence types
 */
export const EVIDENCE_TYPE_DISPLAY: Record<EvidenceType, string> = {
  [EvidenceType.DOCUMENT]: "Document",
  [EvidenceType.IMAGE]: "Image",
  [EvidenceType.VIDEO]: "Video",
  [EvidenceType.AUDIO]: "Audio",
  [EvidenceType.TEXT]: "Text",
  [EvidenceType.LINK]: "Link",
} as const;

/**
 * Icons for evidence types (Lucide icon names)
 */
export const EVIDENCE_TYPE_ICONS: Record<EvidenceType, string> = {
  [EvidenceType.DOCUMENT]: "file-text",
  [EvidenceType.IMAGE]: "image",
  [EvidenceType.VIDEO]: "video",
  [EvidenceType.AUDIO]: "music",
  [EvidenceType.TEXT]: "align-left",
  [EvidenceType.LINK]: "link",
} as const;

/**
 * Colors for evidence type badges
 */
export const EVIDENCE_TYPE_COLORS: Record<
  EvidenceType,
  { bg: string; text: string; border: string }
> = {
  [EvidenceType.DOCUMENT]: {
    bg: "bg-blue-100",
    text: "text-blue-700",
    border: "border-blue-300",
  },
  [EvidenceType.IMAGE]: {
    bg: "bg-purple-100",
    text: "text-purple-700",
    border: "border-purple-300",
  },
  [EvidenceType.VIDEO]: {
    bg: "bg-red-100",
    text: "text-red-700",
    border: "border-red-300",
  },
  [EvidenceType.AUDIO]: {
    bg: "bg-green-100",
    text: "text-green-700",
    border: "border-green-300",
  },
  [EvidenceType.TEXT]: {
    bg: "bg-gray-100",
    text: "text-gray-700",
    border: "border-gray-300",
  },
  [EvidenceType.LINK]: {
    bg: "bg-cyan-100",
    text: "text-cyan-700",
    border: "border-cyan-300",
  },
} as const;

/**
 * Display names for evidence reliability levels
 */
export const EVIDENCE_RELIABILITY_DISPLAY: Record<EvidenceReliability, string> =
  {
    [EvidenceReliability.UNVERIFIED]: "Unverified",
    [EvidenceReliability.LOW]: "Low Reliability",
    [EvidenceReliability.MEDIUM]: "Medium Reliability",
    [EvidenceReliability.HIGH]: "High Reliability",
    [EvidenceReliability.CONFIRMED]: "Confirmed",
  } as const;

/**
 * Colors for reliability badges
 */
export const EVIDENCE_RELIABILITY_COLORS: Record<
  EvidenceReliability,
  { bg: string; text: string; border: string }
> = {
  [EvidenceReliability.UNVERIFIED]: {
    bg: "bg-gray-100",
    text: "text-gray-600",
    border: "border-gray-300",
  },
  [EvidenceReliability.LOW]: {
    bg: "bg-red-100",
    text: "text-red-700",
    border: "border-red-300",
  },
  [EvidenceReliability.MEDIUM]: {
    bg: "bg-yellow-100",
    text: "text-yellow-700",
    border: "border-yellow-300",
  },
  [EvidenceReliability.HIGH]: {
    bg: "bg-blue-100",
    text: "text-blue-700",
    border: "border-blue-300",
  },
  [EvidenceReliability.CONFIRMED]: {
    bg: "bg-green-100",
    text: "text-green-700",
    border: "border-green-300",
  },
} as const;

/**
 * Numeric weight for reliability sorting (higher = more reliable)
 */
export const EVIDENCE_RELIABILITY_WEIGHT: Record<EvidenceReliability, number> =
  {
    [EvidenceReliability.UNVERIFIED]: 0,
    [EvidenceReliability.LOW]: 1,
    [EvidenceReliability.MEDIUM]: 2,
    [EvidenceReliability.HIGH]: 3,
    [EvidenceReliability.CONFIRMED]: 4,
  } as const;

/**
 * File extensions per evidence type
 */
export const EVIDENCE_FILE_EXTENSIONS: Record<EvidenceType, readonly string[]> =
  {
    [EvidenceType.DOCUMENT]: [
      ".pdf",
      ".doc",
      ".docx",
      ".xls",
      ".xlsx",
      ".ppt",
      ".pptx",
      ".rtf",
      ".txt",
      ".csv",
      ".json",
      ".xml",
    ],
    [EvidenceType.IMAGE]: [
      ".jpg",
      ".jpeg",
      ".png",
      ".gif",
      ".webp",
      ".svg",
      ".tiff",
      ".bmp",
      ".heic",
      ".heif",
    ],
    [EvidenceType.VIDEO]: [
      ".mp4",
      ".mpeg",
      ".mov",
      ".webm",
      ".avi",
      ".wmv",
      ".flv",
    ],
    [EvidenceType.AUDIO]: [
      ".mp3",
      ".wav",
      ".ogg",
      ".webm",
      ".aac",
      ".flac",
      ".m4a",
    ],
    [EvidenceType.TEXT]: [".txt", ".html", ".md", ".csv", ".json"],
    [EvidenceType.LINK]: [],
  } as const;

/**
 * Detect evidence type from file extension
 */
export function detectEvidenceTypeFromExtension(
  filename: string,
): EvidenceType | null {
  const ext = filename.toLowerCase().slice(filename.lastIndexOf("."));

  for (const [type, extensions] of Object.entries(EVIDENCE_FILE_EXTENSIONS)) {
    if ((extensions as readonly string[]).includes(ext)) {
      return type as EvidenceType;
    }
  }

  return null;
}

/**
 * Detect evidence type from MIME type
 */
export function detectEvidenceTypeFromMime(
  mimeType: string,
): EvidenceType | null {
  for (const [type, mimes] of Object.entries(EVIDENCE_MIME_TYPES)) {
    if ((mimes as readonly string[]).includes(mimeType)) {
      return type as EvidenceType;
    }
  }

  return null;
}

/**
 * Get all evidence types as array
 */
export const ALL_EVIDENCE_TYPES = Object.values(EvidenceType);

/**
 * Get all reliability levels as array
 */
export const ALL_EVIDENCE_RELIABILITIES = Object.values(EvidenceReliability);

/**
 * Default reliability for new evidence
 */
export const DEFAULT_EVIDENCE_RELIABILITY = EvidenceReliability.UNVERIFIED;

/**
 * Evidence types that support text extraction
 */
export const TEXT_EXTRACTABLE_TYPES: readonly EvidenceType[] = [
  EvidenceType.DOCUMENT,
  EvidenceType.TEXT,
  EvidenceType.IMAGE,
] as const;

/**
 * Evidence types that support duration metadata
 */
export const DURATION_TYPES: readonly EvidenceType[] = [
  EvidenceType.VIDEO,
  EvidenceType.AUDIO,
] as const;

/**
 * Evidence types that support dimension metadata
 */
export const DIMENSION_TYPES: readonly EvidenceType[] = [
  EvidenceType.IMAGE,
  EvidenceType.VIDEO,
] as const;
