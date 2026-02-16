/**
 * @vero/core - Constants
 *
 * Central export point for all Vero constants and configuration values.
 */

// Case status constants
export {
  CASE_STATUS_TRANSITIONS,
  isValidStatusTransition,
  CASE_STATUS_DISPLAY,
  CASE_STATUS_COLORS,
  CASE_STATUS_ICONS,
  CASE_PRIORITY_DISPLAY,
  CASE_PRIORITY_COLORS,
  CASE_PRIORITY_ICONS,
  CASE_PRIORITY_WEIGHT,
  CASE_PRIORITY_SLA_HOURS,
  sortByPriority,
  ALL_CASE_STATUSES,
  ALL_CASE_PRIORITIES,
  DEFAULT_CASE_STATUS,
  DEFAULT_CASE_PRIORITY,
} from "./case-status.js";

// Evidence type constants
export {
  EVIDENCE_MIME_TYPES,
  isAllowedMimeType,
  EVIDENCE_MAX_FILE_SIZE,
  EVIDENCE_MAX_FILE_SIZE_DISPLAY,
  EVIDENCE_TYPE_DISPLAY,
  EVIDENCE_TYPE_ICONS,
  EVIDENCE_TYPE_COLORS,
  EVIDENCE_RELIABILITY_DISPLAY,
  EVIDENCE_RELIABILITY_COLORS,
  EVIDENCE_RELIABILITY_WEIGHT,
  EVIDENCE_FILE_EXTENSIONS,
  detectEvidenceTypeFromExtension,
  detectEvidenceTypeFromMime,
  ALL_EVIDENCE_TYPES,
  ALL_EVIDENCE_RELIABILITIES,
  DEFAULT_EVIDENCE_RELIABILITY,
  TEXT_EXTRACTABLE_TYPES,
  DURATION_TYPES,
  DIMENSION_TYPES,
} from "./evidence-types.js";

// Permission constants
export {
  Permission,
  ResourceType,
  PERMISSION_GROUPS,
  ROLE_PERMISSIONS,
  hasPermission,
  hasAllPermissions,
  hasAnyPermission,
  getPermissionsForRole,
  getMissingPermissions,
  PERMISSION_DISPLAY,
  ROLE_DISPLAY,
  ROLE_DESCRIPTIONS,
  ALL_PERMISSIONS,
  ALL_ROLES,
} from "./permissions.js";

export type { Permission as PermissionType } from "./permissions.js";

// Agent mode constants
export {
  AGENT_MODE_DISPLAY,
  AGENT_MODE_DESCRIPTIONS,
  AGENT_MODE_ICONS,
  AGENT_MODE_COLORS,
  AGENT_MODE_SYSTEM_PROMPTS,
  AGENT_TYPE_DISPLAY,
  AGENT_TYPE_DESCRIPTIONS,
  AGENT_TYPE_ICONS,
  AGENT_TYPE_COLORS,
  AGENT_TYPE_RECOMMENDED_MODES,
  AGENT_DEFAULT_CONFIG,
  AGENT_CONFIG_PRESETS,
  ALL_AGENT_MODES,
  ALL_AGENT_TYPES,
  ADVERSARIAL_MODE_PAIRS,
  getOpposingMode,
  isAdversarialMode,
} from "./agent-modes.js";
