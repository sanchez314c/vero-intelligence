/**
 * @file roles.decorator.ts
 * @description Role-based access decorator for NestJS controllers
 * @module @vero/auth/decorators
 */

import { SetMetadata } from "@nestjs/common";

/**
 * Metadata key for roles
 */
export const ROLES_KEY = "roles";

/**
 * System role hierarchy (admin > analyst > viewer)
 */
export enum SystemRole {
  ADMIN = "admin",
  ANALYST = "analyst",
  VIEWER = "viewer",
}

/**
 * Role hierarchy weights for comparison
 * Higher value = more permissions
 */
export const ROLE_HIERARCHY: Record<SystemRole, number> = {
  [SystemRole.ADMIN]: 100,
  [SystemRole.ANALYST]: 50,
  [SystemRole.VIEWER]: 10,
};

/**
 * Decorator to specify required roles for a route
 *
 * @param roles - One or more roles that can access the route
 * @returns NestJS SetMetadata decorator
 *
 * @example
 * ```typescript
 * @Roles('admin')
 * @Get('admin-only')
 * adminEndpoint() {}
 *
 * @Roles('admin', 'analyst')
 * @Get('analysts')
 * analystEndpoint() {}
 * ```
 */
export const Roles = (...roles: string[]): ReturnType<typeof SetMetadata> =>
  SetMetadata(ROLES_KEY, roles);

/**
 * Check if a role has sufficient hierarchy level
 *
 * @param userRole - The user's current role
 * @param requiredRole - The minimum required role
 * @returns True if user role is sufficient
 */
export function hasRoleHierarchy(
  userRole: SystemRole,
  requiredRole: SystemRole,
): boolean {
  return ROLE_HIERARCHY[userRole] >= ROLE_HIERARCHY[requiredRole];
}

/**
 * Get all roles a user implicitly has based on hierarchy
 *
 * @param role - The user's assigned role
 * @returns Array of all roles the user effectively has
 */
export function getEffectiveRoles(role: SystemRole): SystemRole[] {
  const userWeight = ROLE_HIERARCHY[role];
  return Object.entries(ROLE_HIERARCHY)
    .filter(([_, weight]) => weight <= userWeight)
    .map(([r]) => r as SystemRole);
}
