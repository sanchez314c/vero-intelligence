import { CaseStatus, CasePriority } from "../types/case.types.js";

/**
 * Valid state transitions for case status
 * Maps current status to allowed next statuses
 */
export const CASE_STATUS_TRANSITIONS: Record<
  CaseStatus,
  readonly CaseStatus[]
> = {
  [CaseStatus.DRAFT]: [CaseStatus.ACTIVE, CaseStatus.ARCHIVED],
  [CaseStatus.ACTIVE]: [CaseStatus.CLOSED, CaseStatus.ARCHIVED],
  [CaseStatus.CLOSED]: [CaseStatus.ACTIVE, CaseStatus.ARCHIVED],
  [CaseStatus.ARCHIVED]: [CaseStatus.ACTIVE],
} as const;

/**
 * Check if a status transition is valid
 */
export function isValidStatusTransition(
  from: CaseStatus,
  to: CaseStatus,
): boolean {
  return CASE_STATUS_TRANSITIONS[from].includes(to);
}

/**
 * Display names for case statuses
 */
export const CASE_STATUS_DISPLAY: Record<CaseStatus, string> = {
  [CaseStatus.DRAFT]: "Draft",
  [CaseStatus.ACTIVE]: "Active",
  [CaseStatus.CLOSED]: "Closed",
  [CaseStatus.ARCHIVED]: "Archived",
} as const;

/**
 * Colors for case status badges (Tailwind CSS compatible)
 */
export const CASE_STATUS_COLORS: Record<
  CaseStatus,
  { bg: string; text: string; border: string }
> = {
  [CaseStatus.DRAFT]: {
    bg: "bg-gray-100",
    text: "text-gray-700",
    border: "border-gray-300",
  },
  [CaseStatus.ACTIVE]: {
    bg: "bg-blue-100",
    text: "text-blue-700",
    border: "border-blue-300",
  },
  [CaseStatus.CLOSED]: {
    bg: "bg-green-100",
    text: "text-green-700",
    border: "border-green-300",
  },
  [CaseStatus.ARCHIVED]: {
    bg: "bg-amber-100",
    text: "text-amber-700",
    border: "border-amber-300",
  },
} as const;

/**
 * Icons for case statuses (Lucide icon names)
 */
export const CASE_STATUS_ICONS: Record<CaseStatus, string> = {
  [CaseStatus.DRAFT]: "file-edit",
  [CaseStatus.ACTIVE]: "folder-open",
  [CaseStatus.CLOSED]: "check-circle",
  [CaseStatus.ARCHIVED]: "archive",
} as const;

/**
 * Display names for case priorities
 */
export const CASE_PRIORITY_DISPLAY: Record<CasePriority, string> = {
  [CasePriority.LOW]: "Low",
  [CasePriority.MEDIUM]: "Medium",
  [CasePriority.HIGH]: "High",
  [CasePriority.CRITICAL]: "Critical",
} as const;

/**
 * Colors for case priority badges
 */
export const CASE_PRIORITY_COLORS: Record<
  CasePriority,
  { bg: string; text: string; border: string }
> = {
  [CasePriority.LOW]: {
    bg: "bg-slate-100",
    text: "text-slate-600",
    border: "border-slate-300",
  },
  [CasePriority.MEDIUM]: {
    bg: "bg-yellow-100",
    text: "text-yellow-700",
    border: "border-yellow-300",
  },
  [CasePriority.HIGH]: {
    bg: "bg-orange-100",
    text: "text-orange-700",
    border: "border-orange-300",
  },
  [CasePriority.CRITICAL]: {
    bg: "bg-red-100",
    text: "text-red-700",
    border: "border-red-300",
  },
} as const;

/**
 * Icons for case priorities
 */
export const CASE_PRIORITY_ICONS: Record<CasePriority, string> = {
  [CasePriority.LOW]: "arrow-down",
  [CasePriority.MEDIUM]: "minus",
  [CasePriority.HIGH]: "arrow-up",
  [CasePriority.CRITICAL]: "alert-triangle",
} as const;

/**
 * Numeric weight for priority sorting (higher = more urgent)
 */
export const CASE_PRIORITY_WEIGHT: Record<CasePriority, number> = {
  [CasePriority.LOW]: 1,
  [CasePriority.MEDIUM]: 2,
  [CasePriority.HIGH]: 3,
  [CasePriority.CRITICAL]: 4,
} as const;

/**
 * SLA response times by priority (in hours)
 */
export const CASE_PRIORITY_SLA_HOURS: Record<CasePriority, number> = {
  [CasePriority.LOW]: 168, // 7 days
  [CasePriority.MEDIUM]: 72, // 3 days
  [CasePriority.HIGH]: 24, // 1 day
  [CasePriority.CRITICAL]: 4, // 4 hours
} as const;

/**
 * Sort priorities by urgency (most urgent first)
 */
export function sortByPriority<T extends { priority: CasePriority }>(
  items: T[],
): T[] {
  return [...items].sort(
    (a, b) =>
      CASE_PRIORITY_WEIGHT[b.priority] - CASE_PRIORITY_WEIGHT[a.priority],
  );
}

/**
 * Get all available statuses as array
 */
export const ALL_CASE_STATUSES = Object.values(CaseStatus);

/**
 * Get all available priorities as array
 */
export const ALL_CASE_PRIORITIES = Object.values(CasePriority);

/**
 * Default case status for new cases
 */
export const DEFAULT_CASE_STATUS = CaseStatus.DRAFT;

/**
 * Default case priority for new cases
 */
export const DEFAULT_CASE_PRIORITY = CasePriority.MEDIUM;
