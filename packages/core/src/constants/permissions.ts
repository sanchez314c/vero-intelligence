import { UserRole } from "../types/user.types.js";

/**
 * Permission actions for RBAC
 */
export const Permission = {
  // Case permissions
  CREATE_CASE: "CREATE_CASE",
  VIEW_CASE: "VIEW_CASE",
  EDIT_CASE: "EDIT_CASE",
  DELETE_CASE: "DELETE_CASE",
  ARCHIVE_CASE: "ARCHIVE_CASE",
  ASSIGN_CASE: "ASSIGN_CASE",

  // Evidence permissions
  CREATE_EVIDENCE: "CREATE_EVIDENCE",
  VIEW_EVIDENCE: "VIEW_EVIDENCE",
  EDIT_EVIDENCE: "EDIT_EVIDENCE",
  DELETE_EVIDENCE: "DELETE_EVIDENCE",
  EXPORT_EVIDENCE: "EXPORT_EVIDENCE",

  // Hypothesis permissions
  CREATE_HYPOTHESIS: "CREATE_HYPOTHESIS",
  VIEW_HYPOTHESIS: "VIEW_HYPOTHESIS",
  EDIT_HYPOTHESIS: "EDIT_HYPOTHESIS",
  DELETE_HYPOTHESIS: "DELETE_HYPOTHESIS",
  VALIDATE_HYPOTHESIS: "VALIDATE_HYPOTHESIS",
  REFUTE_HYPOTHESIS: "REFUTE_HYPOTHESIS",

  // Graph permissions
  VIEW_GRAPH: "VIEW_GRAPH",
  EDIT_GRAPH: "EDIT_GRAPH",
  CREATE_NODE: "CREATE_NODE",
  DELETE_NODE: "DELETE_NODE",
  CREATE_EDGE: "CREATE_EDGE",
  DELETE_EDGE: "DELETE_EDGE",

  // Agent permissions
  RUN_AGENT: "RUN_AGENT",
  VIEW_AGENT_RESULTS: "VIEW_AGENT_RESULTS",
  CANCEL_AGENT_TASK: "CANCEL_AGENT_TASK",
  CONFIGURE_AGENT: "CONFIGURE_AGENT",

  // User management permissions
  VIEW_USERS: "VIEW_USERS",
  INVITE_USER: "INVITE_USER",
  EDIT_USER: "EDIT_USER",
  DELETE_USER: "DELETE_USER",
  CHANGE_USER_ROLE: "CHANGE_USER_ROLE",

  // Organization permissions
  VIEW_ORGANIZATION: "VIEW_ORGANIZATION",
  EDIT_ORGANIZATION: "EDIT_ORGANIZATION",
  MANAGE_BILLING: "MANAGE_BILLING",
  VIEW_AUDIT_LOGS: "VIEW_AUDIT_LOGS",

  // System permissions
  VIEW_ANALYTICS: "VIEW_ANALYTICS",
  EXPORT_DATA: "EXPORT_DATA",
  IMPORT_DATA: "IMPORT_DATA",
  MANAGE_INTEGRATIONS: "MANAGE_INTEGRATIONS",
  ACCESS_API: "ACCESS_API",
} as const;

export type Permission = (typeof Permission)[keyof typeof Permission];

/**
 * Resource types for permission scoping
 */
export const ResourceType = {
  CASE: "CASE",
  EVIDENCE: "EVIDENCE",
  HYPOTHESIS: "HYPOTHESIS",
  GRAPH: "GRAPH",
  NODE: "NODE",
  EDGE: "EDGE",
  AGENT_TASK: "AGENT_TASK",
  USER: "USER",
  ORGANIZATION: "ORGANIZATION",
  AUDIT_LOG: "AUDIT_LOG",
} as const;

export type ResourceType = (typeof ResourceType)[keyof typeof ResourceType];

/**
 * Permission groups for UI organization
 */
export const PERMISSION_GROUPS: Record<string, readonly Permission[]> = {
  Cases: [
    Permission.CREATE_CASE,
    Permission.VIEW_CASE,
    Permission.EDIT_CASE,
    Permission.DELETE_CASE,
    Permission.ARCHIVE_CASE,
    Permission.ASSIGN_CASE,
  ],
  Evidence: [
    Permission.CREATE_EVIDENCE,
    Permission.VIEW_EVIDENCE,
    Permission.EDIT_EVIDENCE,
    Permission.DELETE_EVIDENCE,
    Permission.EXPORT_EVIDENCE,
  ],
  Hypotheses: [
    Permission.CREATE_HYPOTHESIS,
    Permission.VIEW_HYPOTHESIS,
    Permission.EDIT_HYPOTHESIS,
    Permission.DELETE_HYPOTHESIS,
    Permission.VALIDATE_HYPOTHESIS,
    Permission.REFUTE_HYPOTHESIS,
  ],
  Graph: [
    Permission.VIEW_GRAPH,
    Permission.EDIT_GRAPH,
    Permission.CREATE_NODE,
    Permission.DELETE_NODE,
    Permission.CREATE_EDGE,
    Permission.DELETE_EDGE,
  ],
  "AI Agents": [
    Permission.RUN_AGENT,
    Permission.VIEW_AGENT_RESULTS,
    Permission.CANCEL_AGENT_TASK,
    Permission.CONFIGURE_AGENT,
  ],
  "User Management": [
    Permission.VIEW_USERS,
    Permission.INVITE_USER,
    Permission.EDIT_USER,
    Permission.DELETE_USER,
    Permission.CHANGE_USER_ROLE,
  ],
  Organization: [
    Permission.VIEW_ORGANIZATION,
    Permission.EDIT_ORGANIZATION,
    Permission.MANAGE_BILLING,
    Permission.VIEW_AUDIT_LOGS,
  ],
  System: [
    Permission.VIEW_ANALYTICS,
    Permission.EXPORT_DATA,
    Permission.IMPORT_DATA,
    Permission.MANAGE_INTEGRATIONS,
    Permission.ACCESS_API,
  ],
} as const;

/**
 * Role to permissions mapping
 */
export const ROLE_PERMISSIONS: Record<UserRole, readonly Permission[]> = {
  [UserRole.ADMIN]: Object.values(Permission),

  [UserRole.ANALYST]: [
    // Case permissions
    Permission.CREATE_CASE,
    Permission.VIEW_CASE,
    Permission.EDIT_CASE,
    Permission.ARCHIVE_CASE,
    Permission.ASSIGN_CASE,

    // Evidence permissions
    Permission.CREATE_EVIDENCE,
    Permission.VIEW_EVIDENCE,
    Permission.EDIT_EVIDENCE,
    Permission.EXPORT_EVIDENCE,

    // Hypothesis permissions
    Permission.CREATE_HYPOTHESIS,
    Permission.VIEW_HYPOTHESIS,
    Permission.EDIT_HYPOTHESIS,
    Permission.VALIDATE_HYPOTHESIS,
    Permission.REFUTE_HYPOTHESIS,

    // Graph permissions
    Permission.VIEW_GRAPH,
    Permission.EDIT_GRAPH,
    Permission.CREATE_NODE,
    Permission.CREATE_EDGE,

    // Agent permissions
    Permission.RUN_AGENT,
    Permission.VIEW_AGENT_RESULTS,
    Permission.CANCEL_AGENT_TASK,

    // View permissions
    Permission.VIEW_USERS,
    Permission.VIEW_ORGANIZATION,
    Permission.VIEW_ANALYTICS,
    Permission.ACCESS_API,
  ],

  [UserRole.VIEWER]: [
    Permission.VIEW_CASE,
    Permission.VIEW_EVIDENCE,
    Permission.VIEW_HYPOTHESIS,
    Permission.VIEW_GRAPH,
    Permission.VIEW_AGENT_RESULTS,
    Permission.VIEW_USERS,
    Permission.VIEW_ORGANIZATION,
  ],
} as const;

/**
 * Check if a role has a specific permission
 */
export function hasPermission(role: UserRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

/**
 * Check if a role has all specified permissions
 */
export function hasAllPermissions(
  role: UserRole,
  permissions: Permission[],
): boolean {
  return permissions.every((p) => hasPermission(role, p));
}

/**
 * Check if a role has any of the specified permissions
 */
export function hasAnyPermission(
  role: UserRole,
  permissions: Permission[],
): boolean {
  return permissions.some((p) => hasPermission(role, p));
}

/**
 * Get all permissions for a role
 */
export function getPermissionsForRole(role: UserRole): readonly Permission[] {
  return ROLE_PERMISSIONS[role];
}

/**
 * Get permissions that a role is missing compared to another role
 */
export function getMissingPermissions(
  currentRole: UserRole,
  targetRole: UserRole,
): Permission[] {
  const currentPerms = new Set(ROLE_PERMISSIONS[currentRole]);
  return ROLE_PERMISSIONS[targetRole].filter((p) => !currentPerms.has(p));
}

/**
 * Display names for permissions
 */
export const PERMISSION_DISPLAY: Record<Permission, string> = {
  [Permission.CREATE_CASE]: "Create Cases",
  [Permission.VIEW_CASE]: "View Cases",
  [Permission.EDIT_CASE]: "Edit Cases",
  [Permission.DELETE_CASE]: "Delete Cases",
  [Permission.ARCHIVE_CASE]: "Archive Cases",
  [Permission.ASSIGN_CASE]: "Assign Cases",
  [Permission.CREATE_EVIDENCE]: "Create Evidence",
  [Permission.VIEW_EVIDENCE]: "View Evidence",
  [Permission.EDIT_EVIDENCE]: "Edit Evidence",
  [Permission.DELETE_EVIDENCE]: "Delete Evidence",
  [Permission.EXPORT_EVIDENCE]: "Export Evidence",
  [Permission.CREATE_HYPOTHESIS]: "Create Hypotheses",
  [Permission.VIEW_HYPOTHESIS]: "View Hypotheses",
  [Permission.EDIT_HYPOTHESIS]: "Edit Hypotheses",
  [Permission.DELETE_HYPOTHESIS]: "Delete Hypotheses",
  [Permission.VALIDATE_HYPOTHESIS]: "Validate Hypotheses",
  [Permission.REFUTE_HYPOTHESIS]: "Refute Hypotheses",
  [Permission.VIEW_GRAPH]: "View Graph",
  [Permission.EDIT_GRAPH]: "Edit Graph",
  [Permission.CREATE_NODE]: "Create Graph Nodes",
  [Permission.DELETE_NODE]: "Delete Graph Nodes",
  [Permission.CREATE_EDGE]: "Create Graph Edges",
  [Permission.DELETE_EDGE]: "Delete Graph Edges",
  [Permission.RUN_AGENT]: "Run AI Agents",
  [Permission.VIEW_AGENT_RESULTS]: "View Agent Results",
  [Permission.CANCEL_AGENT_TASK]: "Cancel Agent Tasks",
  [Permission.CONFIGURE_AGENT]: "Configure Agents",
  [Permission.VIEW_USERS]: "View Users",
  [Permission.INVITE_USER]: "Invite Users",
  [Permission.EDIT_USER]: "Edit Users",
  [Permission.DELETE_USER]: "Delete Users",
  [Permission.CHANGE_USER_ROLE]: "Change User Roles",
  [Permission.VIEW_ORGANIZATION]: "View Organization",
  [Permission.EDIT_ORGANIZATION]: "Edit Organization",
  [Permission.MANAGE_BILLING]: "Manage Billing",
  [Permission.VIEW_AUDIT_LOGS]: "View Audit Logs",
  [Permission.VIEW_ANALYTICS]: "View Analytics",
  [Permission.EXPORT_DATA]: "Export Data",
  [Permission.IMPORT_DATA]: "Import Data",
  [Permission.MANAGE_INTEGRATIONS]: "Manage Integrations",
  [Permission.ACCESS_API]: "API Access",
} as const;

/**
 * Display names for roles
 */
export const ROLE_DISPLAY: Record<UserRole, string> = {
  [UserRole.ADMIN]: "Administrator",
  [UserRole.ANALYST]: "Analyst",
  [UserRole.VIEWER]: "Viewer",
} as const;

/**
 * Role descriptions
 */
export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  [UserRole.ADMIN]:
    "Full access to all features including user management and organization settings.",
  [UserRole.ANALYST]:
    "Can create and manage cases, evidence, and hypotheses. Can run AI analysis.",
  [UserRole.VIEWER]: "Read-only access to cases and their contents.",
} as const;

/**
 * Get all permissions as array
 */
export const ALL_PERMISSIONS = Object.values(Permission);

/**
 * Get all roles as array
 */
export const ALL_ROLES = Object.values(UserRole);
