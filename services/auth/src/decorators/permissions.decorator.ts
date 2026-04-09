/**
 * @file permissions.decorator.ts
 * @description Fine-grained permission decorator for NestJS controllers
 * @module @vero/auth/decorators
 */

import { SetMetadata } from "@nestjs/common";

/**
 * Metadata key for permissions
 */
export const PERMISSIONS_KEY = "permissions";

/**
 * All available system permissions
 */
export enum Permission {
  // Case permissions
  CREATE_CASE = "CREATE_CASE",
  VIEW_CASE = "VIEW_CASE",
  EDIT_CASE = "EDIT_CASE",
  DELETE_CASE = "DELETE_CASE",
  ASSIGN_CASE = "ASSIGN_CASE",
  CLOSE_CASE = "CLOSE_CASE",
  ARCHIVE_CASE = "ARCHIVE_CASE",

  // Evidence permissions
  VIEW_EVIDENCE = "VIEW_EVIDENCE",
  UPLOAD_EVIDENCE = "UPLOAD_EVIDENCE",
  EDIT_EVIDENCE = "EDIT_EVIDENCE",
  DELETE_EVIDENCE = "DELETE_EVIDENCE",
  DOWNLOAD_EVIDENCE = "DOWNLOAD_EVIDENCE",

  // Hypothesis permissions
  CREATE_HYPOTHESIS = "CREATE_HYPOTHESIS",
  VIEW_HYPOTHESIS = "VIEW_HYPOTHESIS",
  EDIT_HYPOTHESIS = "EDIT_HYPOTHESIS",
  DELETE_HYPOTHESIS = "DELETE_HYPOTHESIS",
  FORK_HYPOTHESIS = "FORK_HYPOTHESIS",

  // Graph permissions
  VIEW_GRAPH = "VIEW_GRAPH",
  EDIT_GRAPH = "EDIT_GRAPH",
  CREATE_NODE = "CREATE_NODE",
  DELETE_NODE = "DELETE_NODE",
  CREATE_EDGE = "CREATE_EDGE",
  DELETE_EDGE = "DELETE_EDGE",

  // Report permissions
  CREATE_REPORT = "CREATE_REPORT",
  VIEW_REPORT = "VIEW_REPORT",
  EXPORT_REPORT = "EXPORT_REPORT",

  // User/Admin permissions
  VIEW_USERS = "VIEW_USERS",
  MANAGE_USERS = "MANAGE_USERS",
  VIEW_AUDIT_LOG = "VIEW_AUDIT_LOG",
  MANAGE_ORGANIZATION = "MANAGE_ORGANIZATION",
  MANAGE_ROLES = "MANAGE_ROLES",

  // Agent permissions
  RUN_AGENTS = "RUN_AGENTS",
  VIEW_AGENT_STATUS = "VIEW_AGENT_STATUS",
  CONFIGURE_AGENTS = "CONFIGURE_AGENTS",

  // Adversarial permissions
  RUN_CHALLENGE = "RUN_CHALLENGE",
  VIEW_CHALLENGE_RESULTS = "VIEW_CHALLENGE_RESULTS",
}

/**
 * Permission categories for grouping
 */
export const PERMISSION_CATEGORIES: Record<string, Permission[]> = {
  CASE: [
    Permission.CREATE_CASE,
    Permission.VIEW_CASE,
    Permission.EDIT_CASE,
    Permission.DELETE_CASE,
    Permission.ASSIGN_CASE,
    Permission.CLOSE_CASE,
    Permission.ARCHIVE_CASE,
  ],
  EVIDENCE: [
    Permission.VIEW_EVIDENCE,
    Permission.UPLOAD_EVIDENCE,
    Permission.EDIT_EVIDENCE,
    Permission.DELETE_EVIDENCE,
    Permission.DOWNLOAD_EVIDENCE,
  ],
  HYPOTHESIS: [
    Permission.CREATE_HYPOTHESIS,
    Permission.VIEW_HYPOTHESIS,
    Permission.EDIT_HYPOTHESIS,
    Permission.DELETE_HYPOTHESIS,
    Permission.FORK_HYPOTHESIS,
  ],
  GRAPH: [
    Permission.VIEW_GRAPH,
    Permission.EDIT_GRAPH,
    Permission.CREATE_NODE,
    Permission.DELETE_NODE,
    Permission.CREATE_EDGE,
    Permission.DELETE_EDGE,
  ],
  REPORT: [
    Permission.CREATE_REPORT,
    Permission.VIEW_REPORT,
    Permission.EXPORT_REPORT,
  ],
  ADMIN: [
    Permission.VIEW_USERS,
    Permission.MANAGE_USERS,
    Permission.VIEW_AUDIT_LOG,
    Permission.MANAGE_ORGANIZATION,
    Permission.MANAGE_ROLES,
  ],
  AGENT: [
    Permission.RUN_AGENTS,
    Permission.VIEW_AGENT_STATUS,
    Permission.CONFIGURE_AGENTS,
  ],
  ADVERSARIAL: [Permission.RUN_CHALLENGE, Permission.VIEW_CHALLENGE_RESULTS],
};

/**
 * Decorator to specify required permissions for a route
 *
 * @param permissions - One or more permissions required to access the route
 * @returns NestJS SetMetadata decorator
 *
 * @example
 * ```typescript
 * @Permissions(Permission.CREATE_CASE, Permission.VIEW_CASE)
 * @Post('cases')
 * createCase() {}
 *
 * @Permissions(Permission.DELETE_EVIDENCE)
 * @Delete('evidence/:id')
 * deleteEvidence() {}
 * ```
 */
export const Permissions = (
  ...permissions: Permission[]
): ReturnType<typeof SetMetadata> => SetMetadata(PERMISSIONS_KEY, permissions);

/**
 * Check if a permission belongs to a specific category
 *
 * @param permission - The permission to check
 * @param category - The category name
 * @returns True if permission belongs to category
 */
export function isPermissionInCategory(
  permission: Permission,
  category: string,
): boolean {
  const categoryPermissions = PERMISSION_CATEGORIES[category];
  return categoryPermissions ? categoryPermissions.includes(permission) : false;
}

/**
 * Get all permissions for a category
 *
 * @param category - The category name
 * @returns Array of permissions in that category
 */
export function getPermissionsForCategory(category: string): Permission[] {
  return PERMISSION_CATEGORIES[category] || [];
}
