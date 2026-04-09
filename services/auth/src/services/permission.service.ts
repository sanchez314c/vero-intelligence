/**
 * @file permission.service.ts
 * @description Permission checking service with caching and organization/case scoping
 * @module @vero/auth/services
 */

import { Injectable, NotFoundException } from "@nestjs/common";
import { RoleService } from "./role.service";
import { Permission } from "../decorators/permissions.decorator";
import { SystemRole } from "../decorators/roles.decorator";

/**
 * Case assignment for permission checking
 */
export interface CaseAssignment {
  caseId: string;
  userId: string;
  role: "lead" | "contributor" | "viewer";
  assignedAt: Date;
}

/**
 * User context for permission checking
 */
export interface UserContext {
  id: string;
  organizationId: string;
  role?: SystemRole;
}

/**
 * Permission check result with context
 */
export interface PermissionCheckResult {
  allowed: boolean;
  reason?: string;
  checkedAt: Date;
}

@Injectable()
export class PermissionService {
  /**
   * Permission cache with TTL
   */
  private permissionCache: Map<
    string,
    { permissions: Permission[]; expiry: number }
  > = new Map();

  /**
   * Case assignments (replace with repository in production)
   */
  private caseAssignments: Map<string, CaseAssignment[]> = new Map();

  /**
   * Cache TTL in milliseconds (5 minutes)
   */
  private readonly CACHE_TTL = 5 * 60 * 1000;

  constructor(private readonly roleService: RoleService) {}

  /**
   * Check if user has a specific permission
   *
   * @param userId - User ID
   * @param permission - Permission to check
   * @param organizationId - Organization ID
   * @param resourceId - Optional resource ID for resource-specific checks
   * @returns True if user has permission
   */
  async hasPermission(
    userId: string,
    permission: Permission,
    organizationId: string,
    resourceId?: string,
  ): Promise<boolean> {
    const effectivePermissions = await this.getEffectivePermissions(
      userId,
      organizationId,
    );
    const hasBasePermission = effectivePermissions.includes(permission);

    if (!hasBasePermission) {
      return false;
    }

    // For case-related permissions, check case-level access
    if (resourceId && this.isCasePermission(permission)) {
      return this.hasCaseLevelPermission(userId, permission, resourceId);
    }

    return true;
  }

  /**
   * Check if user has all specified permissions
   *
   * @param userId - User ID
   * @param permissions - Permissions to check
   * @param organizationId - Organization ID
   * @returns True if user has all permissions
   */
  async hasAllPermissions(
    userId: string,
    permissions: Permission[],
    organizationId: string,
  ): Promise<boolean> {
    const effectivePermissions = await this.getEffectivePermissions(
      userId,
      organizationId,
    );
    return permissions.every((p) => effectivePermissions.includes(p));
  }

  /**
   * Check if user has any of the specified permissions
   *
   * @param userId - User ID
   * @param permissions - Permissions to check
   * @param organizationId - Organization ID
   * @returns True if user has any permission
   */
  async hasAnyPermission(
    userId: string,
    permissions: Permission[],
    organizationId: string,
  ): Promise<boolean> {
    const effectivePermissions = await this.getEffectivePermissions(
      userId,
      organizationId,
    );
    return permissions.some((p) => effectivePermissions.includes(p));
  }

  /**
   * Get all effective permissions for a user in an organization
   *
   * @param userId - User ID
   * @param organizationId - Organization ID
   * @returns Array of permissions
   */
  async getEffectivePermissions(
    userId: string,
    organizationId: string,
  ): Promise<Permission[]> {
    const cacheKey = this.getCacheKey(userId, organizationId);
    const cached = this.permissionCache.get(cacheKey);

    if (cached && cached.expiry > Date.now()) {
      return cached.permissions;
    }

    const userRole = this.roleService.getUserRoleInOrganization(
      userId,
      organizationId,
    );
    if (!userRole) {
      return [];
    }

    let permissions: Set<Permission> = new Set();

    // Get base role permissions
    const basePermissions = this.roleService.getRolePermissions(userRole.role);
    basePermissions.forEach((p) => permissions.add(p));

    // Add custom role permissions if applicable
    if (userRole.customRoleId) {
      const customPermissions = this.roleService.getCustomRolePermissions(
        userRole.customRoleId,
      );
      customPermissions.forEach((p) => permissions.add(p));
    }

    const permissionArray = Array.from(permissions);

    // Cache the result
    this.permissionCache.set(cacheKey, {
      permissions: permissionArray,
      expiry: Date.now() + this.CACHE_TTL,
    });

    return permissionArray;
  }

  /**
   * Check case-level permission based on assignment
   *
   * @param userId - User ID
   * @param permission - Permission to check
   * @param caseId - Case ID
   * @returns True if user has case-level permission
   */
  hasCaseLevelPermission(
    userId: string,
    permission: Permission,
    caseId: string,
  ): boolean {
    const assignments = this.caseAssignments.get(caseId) || [];
    const userAssignment = assignments.find((a) => a.userId === userId);

    if (!userAssignment) {
      return false;
    }

    // Define what each case role can do
    const caseRolePermissions: Record<CaseAssignment["role"], Permission[]> = {
      lead: [
        Permission.VIEW_CASE,
        Permission.EDIT_CASE,
        Permission.DELETE_CASE,
        Permission.ASSIGN_CASE,
        Permission.CLOSE_CASE,
        Permission.VIEW_EVIDENCE,
        Permission.UPLOAD_EVIDENCE,
        Permission.EDIT_EVIDENCE,
        Permission.DELETE_EVIDENCE,
        Permission.DOWNLOAD_EVIDENCE,
        Permission.CREATE_HYPOTHESIS,
        Permission.VIEW_HYPOTHESIS,
        Permission.EDIT_HYPOTHESIS,
        Permission.DELETE_HYPOTHESIS,
        Permission.FORK_HYPOTHESIS,
        Permission.VIEW_GRAPH,
        Permission.EDIT_GRAPH,
        Permission.CREATE_NODE,
        Permission.DELETE_NODE,
        Permission.CREATE_EDGE,
        Permission.DELETE_EDGE,
      ],
      contributor: [
        Permission.VIEW_CASE,
        Permission.EDIT_CASE,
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
      ],
      viewer: [
        Permission.VIEW_CASE,
        Permission.VIEW_EVIDENCE,
        Permission.DOWNLOAD_EVIDENCE,
        Permission.VIEW_HYPOTHESIS,
        Permission.VIEW_GRAPH,
      ],
    };

    return caseRolePermissions[userAssignment.role].includes(permission);
  }

  /**
   * Assign user to a case with a specific role
   *
   * @param caseId - Case ID
   * @param userId - User ID
   * @param role - Case role
   */
  assignUserToCase(
    caseId: string,
    userId: string,
    role: CaseAssignment["role"],
  ): void {
    const assignments = this.caseAssignments.get(caseId) || [];

    // Remove existing assignment if any
    const filteredAssignments = assignments.filter((a) => a.userId !== userId);

    filteredAssignments.push({
      caseId,
      userId,
      role,
      assignedAt: new Date(),
    });

    this.caseAssignments.set(caseId, filteredAssignments);
  }

  /**
   * Remove user from case
   *
   * @param caseId - Case ID
   * @param userId - User ID
   */
  removeUserFromCase(caseId: string, userId: string): void {
    const assignments = this.caseAssignments.get(caseId) || [];
    const filteredAssignments = assignments.filter((a) => a.userId !== userId);
    this.caseAssignments.set(caseId, filteredAssignments);
  }

  /**
   * Get all users assigned to a case
   *
   * @param caseId - Case ID
   * @returns Array of case assignments
   */
  getCaseAssignments(caseId: string): CaseAssignment[] {
    return this.caseAssignments.get(caseId) || [];
  }

  /**
   * Get all cases a user is assigned to
   *
   * @param userId - User ID
   * @returns Array of case IDs and roles
   */
  getUserCaseAssignments(
    userId: string,
  ): Array<{ caseId: string; role: CaseAssignment["role"] }> {
    const result: Array<{ caseId: string; role: CaseAssignment["role"] }> = [];

    for (const [caseId, assignments] of this.caseAssignments.entries()) {
      const userAssignment = assignments.find((a) => a.userId === userId);
      if (userAssignment) {
        result.push({ caseId, role: userAssignment.role });
      }
    }

    return result;
  }

  /**
   * Check if permission is case-related
   */
  private isCasePermission(permission: Permission): boolean {
    const casePermissions = [
      Permission.VIEW_CASE,
      Permission.EDIT_CASE,
      Permission.DELETE_CASE,
      Permission.ASSIGN_CASE,
      Permission.CLOSE_CASE,
      Permission.VIEW_EVIDENCE,
      Permission.UPLOAD_EVIDENCE,
      Permission.EDIT_EVIDENCE,
      Permission.DELETE_EVIDENCE,
      Permission.DOWNLOAD_EVIDENCE,
      Permission.CREATE_HYPOTHESIS,
      Permission.VIEW_HYPOTHESIS,
      Permission.EDIT_HYPOTHESIS,
      Permission.DELETE_HYPOTHESIS,
      Permission.FORK_HYPOTHESIS,
      Permission.VIEW_GRAPH,
      Permission.EDIT_GRAPH,
      Permission.CREATE_NODE,
      Permission.DELETE_NODE,
      Permission.CREATE_EDGE,
      Permission.DELETE_EDGE,
    ];
    return casePermissions.includes(permission);
  }

  /**
   * Generate cache key
   */
  private getCacheKey(userId: string, organizationId: string): string {
    return `perm:${userId}:${organizationId}`;
  }

  /**
   * Clear permission cache for a user
   *
   * @param userId - User ID
   */
  clearUserCache(userId: string): void {
    for (const [key] of this.permissionCache) {
      if (key.includes(userId)) {
        this.permissionCache.delete(key);
      }
    }
  }

  /**
   * Clear all permission cache
   */
  clearAllCache(): void {
    this.permissionCache.clear();
  }

  /**
   * Perform permission check with detailed result
   *
   * @param user - User context
   * @param permission - Permission to check
   * @param resourceId - Optional resource ID
   * @returns Detailed permission check result
   */
  async checkPermission(
    user: UserContext,
    permission: Permission,
    resourceId?: string,
  ): Promise<PermissionCheckResult> {
    const allowed = await this.hasPermission(
      user.id,
      permission,
      user.organizationId,
      resourceId,
    );

    return {
      allowed,
      reason: allowed
        ? undefined
        : `User ${user.id} does not have ${permission} permission`,
      checkedAt: new Date(),
    };
  }
}
