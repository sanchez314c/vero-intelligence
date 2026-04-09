/**
 * @file role.service.ts
 * @description Role management service with hierarchical role support
 * @module @vero/auth/services
 */

import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import {
  SystemRole,
  ROLE_HIERARCHY,
  hasRoleHierarchy,
  getEffectiveRoles,
} from "../decorators/roles.decorator";
import {
  Permission,
  PERMISSION_CATEGORIES,
} from "../decorators/permissions.decorator";

/**
 * User role assignment
 */
export interface UserRole {
  userId: string;
  role: SystemRole;
  organizationId: string;
  customRoleId?: string;
  assignedAt: Date;
  assignedBy: string;
}

/**
 * Custom role definition
 */
export interface CustomRole {
  id: string;
  name: string;
  organizationId: string;
  permissions: Permission[];
  baseRole?: SystemRole;
  createdAt: Date;
  createdBy: string;
  updatedAt: Date;
}

/**
 * Default permissions for each system role
 */
const DEFAULT_ROLE_PERMISSIONS: Record<SystemRole, Permission[]> = {
  [SystemRole.ADMIN]: Object.values(Permission),
  [SystemRole.ANALYST]: [
    Permission.CREATE_CASE,
    Permission.VIEW_CASE,
    Permission.EDIT_CASE,
    Permission.CLOSE_CASE,
    Permission.VIEW_EVIDENCE,
    Permission.UPLOAD_EVIDENCE,
    Permission.EDIT_EVIDENCE,
    Permission.DOWNLOAD_EVIDENCE,
    Permission.CREATE_HYPOTHESIS,
    Permission.VIEW_HYPOTHESIS,
    Permission.EDIT_HYPOTHESIS,
    Permission.FORK_HYPOTHESIS,
    Permission.VIEW_GRAPH,
    Permission.EDIT_GRAPH,
    Permission.CREATE_NODE,
    Permission.CREATE_EDGE,
    Permission.CREATE_REPORT,
    Permission.VIEW_REPORT,
    Permission.EXPORT_REPORT,
    Permission.RUN_AGENTS,
    Permission.VIEW_AGENT_STATUS,
    Permission.RUN_CHALLENGE,
    Permission.VIEW_CHALLENGE_RESULTS,
  ],
  [SystemRole.VIEWER]: [
    Permission.VIEW_CASE,
    Permission.VIEW_EVIDENCE,
    Permission.DOWNLOAD_EVIDENCE,
    Permission.VIEW_HYPOTHESIS,
    Permission.VIEW_GRAPH,
    Permission.VIEW_REPORT,
    Permission.VIEW_AGENT_STATUS,
    Permission.VIEW_CHALLENGE_RESULTS,
  ],
};

@Injectable()
export class RoleService {
  /**
   * In-memory storage for user roles (replace with repository in production)
   */
  private userRoles: Map<string, UserRole[]> = new Map();

  /**
   * In-memory storage for custom roles (replace with repository in production)
   */
  private customRoles: Map<string, CustomRole> = new Map();

  /**
   * Cache for role permissions lookups
   */
  private permissionCache: Map<
    string,
    { permissions: Permission[]; expiry: number }
  > = new Map();

  /**
   * Cache TTL in milliseconds (5 minutes)
   */
  private readonly CACHE_TTL = 5 * 60 * 1000;

  /**
   * Get all permissions for a system role
   *
   * @param role - The system role
   * @returns Array of permissions
   */
  getRolePermissions(role: SystemRole): Permission[] {
    return [...DEFAULT_ROLE_PERMISSIONS[role]];
  }

  /**
   * Get all permissions for a custom role
   *
   * @param customRoleId - The custom role ID
   * @returns Array of permissions
   * @throws NotFoundException if custom role not found
   */
  getCustomRolePermissions(customRoleId: string): Permission[] {
    const customRole = this.customRoles.get(customRoleId);
    if (!customRole) {
      throw new NotFoundException(`Custom role ${customRoleId} not found`);
    }

    const basePermissions = customRole.baseRole
      ? DEFAULT_ROLE_PERMISSIONS[customRole.baseRole]
      : [];

    const allPermissions = new Set([
      ...basePermissions,
      ...customRole.permissions,
    ]);
    return Array.from(allPermissions);
  }

  /**
   * Create a new organization-specific custom role
   *
   * @param name - Role name
   * @param permissions - Permissions to assign
   * @param organizationId - Organization ID
   * @param createdBy - User ID of creator
   * @param baseRole - Optional base system role
   * @returns The created custom role
   */
  createCustomRole(
    name: string,
    permissions: Permission[],
    organizationId: string,
    createdBy: string,
    baseRole?: SystemRole,
  ): CustomRole {
    const invalidPermissions = permissions.filter(
      (p) => !Object.values(Permission).includes(p),
    );
    if (invalidPermissions.length > 0) {
      throw new BadRequestException(
        `Invalid permissions: ${invalidPermissions.join(", ")}`,
      );
    }

    const id = this.generateId();
    const now = new Date();

    const customRole: CustomRole = {
      id,
      name,
      organizationId,
      permissions,
      baseRole,
      createdAt: now,
      createdBy,
      updatedAt: now,
    };

    this.customRoles.set(id, customRole);
    this.invalidatePermissionCache(organizationId);

    return customRole;
  }

  /**
   * Update a custom role
   *
   * @param customRoleId - Custom role ID
   * @param updates - Fields to update
   * @returns Updated custom role
   */
  updateCustomRole(
    customRoleId: string,
    updates: Partial<Pick<CustomRole, "name" | "permissions" | "baseRole">>,
  ): CustomRole {
    const customRole = this.customRoles.get(customRoleId);
    if (!customRole) {
      throw new NotFoundException(`Custom role ${customRoleId} not found`);
    }

    if (updates.permissions) {
      const invalidPermissions = updates.permissions.filter(
        (p) => !Object.values(Permission).includes(p),
      );
      if (invalidPermissions.length > 0) {
        throw new BadRequestException(
          `Invalid permissions: ${invalidPermissions.join(", ")}`,
        );
      }
    }

    const updated: CustomRole = {
      ...customRole,
      ...updates,
      updatedAt: new Date(),
    };

    this.customRoles.set(customRoleId, updated);
    this.invalidatePermissionCache(customRole.organizationId);

    return updated;
  }

  /**
   * Delete a custom role
   *
   * @param customRoleId - Custom role ID
   */
  deleteCustomRole(customRoleId: string): void {
    const customRole = this.customRoles.get(customRoleId);
    if (!customRole) {
      throw new NotFoundException(`Custom role ${customRoleId} not found`);
    }

    // Check if any users have this role
    for (const userRoles of this.userRoles.values()) {
      if (userRoles.some((ur) => ur.customRoleId === customRoleId)) {
        throw new BadRequestException(
          "Cannot delete role that is assigned to users",
        );
      }
    }

    this.customRoles.delete(customRoleId);
    this.invalidatePermissionCache(customRole.organizationId);
  }

  /**
   * Assign a role to a user
   *
   * @param userId - User ID
   * @param role - System role to assign
   * @param organizationId - Organization ID
   * @param assignedBy - User ID of assigner
   * @param customRoleId - Optional custom role ID
   * @returns The created user role
   */
  assignRole(
    userId: string,
    role: SystemRole,
    organizationId: string,
    assignedBy: string,
    customRoleId?: string,
  ): UserRole {
    if (!Object.values(SystemRole).includes(role)) {
      throw new BadRequestException(`Invalid role: ${role}`);
    }

    if (customRoleId && !this.customRoles.has(customRoleId)) {
      throw new NotFoundException(`Custom role ${customRoleId} not found`);
    }

    const existingRoles = this.userRoles.get(userId) || [];
    const existingOrgRole = existingRoles.find(
      (ur) => ur.organizationId === organizationId,
    );

    if (existingOrgRole) {
      throw new BadRequestException(
        "User already has a role in this organization. Remove existing role first.",
      );
    }

    const userRole: UserRole = {
      userId,
      role,
      organizationId,
      customRoleId,
      assignedAt: new Date(),
      assignedBy,
    };

    existingRoles.push(userRole);
    this.userRoles.set(userId, existingRoles);
    this.invalidateUserPermissionCache(userId);

    return userRole;
  }

  /**
   * Remove a role from a user
   *
   * @param userId - User ID
   * @param organizationId - Organization ID
   */
  removeRole(userId: string, organizationId: string): void {
    const userRoles = this.userRoles.get(userId);
    if (!userRoles) {
      throw new NotFoundException(`No roles found for user ${userId}`);
    }

    const roleIndex = userRoles.findIndex(
      (ur) => ur.organizationId === organizationId,
    );

    if (roleIndex === -1) {
      throw new NotFoundException(
        `User does not have a role in organization ${organizationId}`,
      );
    }

    userRoles.splice(roleIndex, 1);
    this.userRoles.set(userId, userRoles);
    this.invalidateUserPermissionCache(userId);
  }

  /**
   * Get all roles for a user
   *
   * @param userId - User ID
   * @returns Array of user roles
   */
  getUserRoles(userId: string): UserRole[] {
    return this.userRoles.get(userId) || [];
  }

  /**
   * Get user's role in a specific organization
   *
   * @param userId - User ID
   * @param organizationId - Organization ID
   * @returns User role or null
   */
  getUserRoleInOrganization(
    userId: string,
    organizationId: string,
  ): UserRole | null {
    const userRoles = this.userRoles.get(userId) || [];
    return userRoles.find((ur) => ur.organizationId === organizationId) || null;
  }

  /**
   * Check if user has at least the required role level
   *
   * @param userId - User ID
   * @param organizationId - Organization ID
   * @param requiredRole - Minimum required role
   * @returns True if user has sufficient role
   */
  hasMinimumRole(
    userId: string,
    organizationId: string,
    requiredRole: SystemRole,
  ): boolean {
    const userRole = this.getUserRoleInOrganization(userId, organizationId);
    if (!userRole) {
      return false;
    }
    return hasRoleHierarchy(userRole.role, requiredRole);
  }

  /**
   * Get all custom roles for an organization
   *
   * @param organizationId - Organization ID
   * @returns Array of custom roles
   */
  getOrganizationCustomRoles(organizationId: string): CustomRole[] {
    return Array.from(this.customRoles.values()).filter(
      (cr) => cr.organizationId === organizationId,
    );
  }

  /**
   * Get all users with a specific role in an organization
   *
   * @param organizationId - Organization ID
   * @param role - System role
   * @returns Array of user IDs
   */
  getUsersWithRole(organizationId: string, role: SystemRole): string[] {
    const userIds: string[] = [];
    for (const [userId, roles] of this.userRoles.entries()) {
      if (
        roles.some(
          (ur) => ur.organizationId === organizationId && ur.role === role,
        )
      ) {
        userIds.push(userId);
      }
    }
    return userIds;
  }

  /**
   * Get all system roles
   *
   * @returns Array of system role information
   */
  getSystemRoles(): Array<{
    role: SystemRole;
    weight: number;
    permissions: Permission[];
  }> {
    return Object.values(SystemRole).map((role) => ({
      role,
      weight: ROLE_HIERARCHY[role],
      permissions: DEFAULT_ROLE_PERMISSIONS[role],
    }));
  }

  /**
   * Generate unique ID
   */
  private generateId(): string {
    return `cr_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
  }

  /**
   * Invalidate permission cache for an organization
   */
  private invalidatePermissionCache(organizationId: string): void {
    for (const [key] of this.permissionCache) {
      if (key.includes(organizationId)) {
        this.permissionCache.delete(key);
      }
    }
  }

  /**
   * Invalidate permission cache for a user
   */
  private invalidateUserPermissionCache(userId: string): void {
    for (const [key] of this.permissionCache) {
      if (key.includes(userId)) {
        this.permissionCache.delete(key);
      }
    }
  }
}
