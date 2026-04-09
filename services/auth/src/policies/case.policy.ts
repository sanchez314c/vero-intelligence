/**
 * @file case.policy.ts
 * @description Case access policy definitions
 * @module @vero/auth/policies
 */

import { Injectable, ForbiddenException } from "@nestjs/common";
import {
  PermissionService,
  CaseAssignment,
} from "../services/permission.service";
import { RoleService } from "../services/role.service";
import { Permission } from "../decorators/permissions.decorator";
import { SystemRole } from "../decorators/roles.decorator";

/**
 * User context for policy checks
 */
export interface PolicyUser {
  id: string;
  organizationId: string;
  role?: SystemRole;
}

/**
 * Case entity for policy checks
 */
export interface PolicyCase {
  id: string;
  organizationId: string;
  status: "draft" | "active" | "closed" | "archived";
  createdBy: string;
  leadAnalystId?: string;
}

/**
 * Policy check result
 */
export interface PolicyResult {
  allowed: boolean;
  reason?: string;
}

@Injectable()
export class CasePolicy {
  constructor(
    private readonly permissionService: PermissionService,
    private readonly roleService: RoleService,
  ) {}

  /**
   * Check if user can view a case
   *
   * Rules:
   * - Admins can view all cases in their org
   * - Analysts can view cases they're assigned to
   * - Viewers can view cases they're assigned to
   * - Cross-org access is never allowed
   *
   * @param user - User context
   * @param caseEntity - Case to check
   * @returns Policy result
   */
  async canView(
    user: PolicyUser,
    caseEntity: PolicyCase,
  ): Promise<PolicyResult> {
    // Rule: Cross-org access is never allowed
    if (user.organizationId !== caseEntity.organizationId) {
      return {
        allowed: false,
        reason: "Cross-organization access is not permitted",
      };
    }

    // Rule: Admins can view all cases in their org
    if (user.role === SystemRole.ADMIN) {
      return { allowed: true };
    }

    // Check base permission
    const hasBasePermission = await this.permissionService.hasPermission(
      user.id,
      Permission.VIEW_CASE,
      user.organizationId,
    );

    if (!hasBasePermission) {
      return {
        allowed: false,
        reason: "User does not have VIEW_CASE permission",
      };
    }

    // Check case-level assignment
    const assignments = this.permissionService.getCaseAssignments(
      caseEntity.id,
    );
    const userAssignment = assignments.find((a) => a.userId === user.id);

    if (userAssignment) {
      return { allowed: true };
    }

    // Check if user created the case
    if (caseEntity.createdBy === user.id) {
      return { allowed: true };
    }

    // Check if user is lead analyst
    if (caseEntity.leadAnalystId === user.id) {
      return { allowed: true };
    }

    return {
      allowed: false,
      reason: "User is not assigned to this case",
    };
  }

  /**
   * Check if user can edit a case
   *
   * Rules:
   * - Admins can edit all cases in their org
   * - Analysts can edit cases they're assigned to (not viewers)
   * - Cannot edit archived cases
   * - Cross-org access is never allowed
   *
   * @param user - User context
   * @param caseEntity - Case to check
   * @returns Policy result
   */
  async canEdit(
    user: PolicyUser,
    caseEntity: PolicyCase,
  ): Promise<PolicyResult> {
    // Rule: Cross-org access is never allowed
    if (user.organizationId !== caseEntity.organizationId) {
      return {
        allowed: false,
        reason: "Cross-organization access is not permitted",
      };
    }

    // Rule: Cannot edit archived cases
    if (caseEntity.status === "archived") {
      return {
        allowed: false,
        reason: "Cannot edit archived cases",
      };
    }

    // Rule: Admins can edit all cases in their org
    if (user.role === SystemRole.ADMIN) {
      return { allowed: true };
    }

    // Check base permission
    const hasBasePermission = await this.permissionService.hasPermission(
      user.id,
      Permission.EDIT_CASE,
      user.organizationId,
    );

    if (!hasBasePermission) {
      return {
        allowed: false,
        reason: "User does not have EDIT_CASE permission",
      };
    }

    // Check case-level assignment
    const assignments = this.permissionService.getCaseAssignments(
      caseEntity.id,
    );
    const userAssignment = assignments.find((a) => a.userId === user.id);

    // Viewers cannot edit
    if (userAssignment && userAssignment.role === "viewer") {
      return {
        allowed: false,
        reason: "Viewers cannot edit cases",
      };
    }

    if (
      userAssignment &&
      (userAssignment.role === "lead" || userAssignment.role === "contributor")
    ) {
      return { allowed: true };
    }

    // Check if user is lead analyst
    if (caseEntity.leadAnalystId === user.id) {
      return { allowed: true };
    }

    return {
      allowed: false,
      reason: "User is not assigned as lead or contributor to this case",
    };
  }

  /**
   * Check if user can delete a case
   *
   * Rules:
   * - Only admins can delete cases
   * - Cannot delete cases in active status (must close first)
   * - Cross-org access is never allowed
   *
   * @param user - User context
   * @param caseEntity - Case to check
   * @returns Policy result
   */
  async canDelete(
    user: PolicyUser,
    caseEntity: PolicyCase,
  ): Promise<PolicyResult> {
    // Rule: Cross-org access is never allowed
    if (user.organizationId !== caseEntity.organizationId) {
      return {
        allowed: false,
        reason: "Cross-organization access is not permitted",
      };
    }

    // Rule: Cannot delete active cases
    if (caseEntity.status === "active") {
      return {
        allowed: false,
        reason: "Cannot delete active cases. Close the case first.",
      };
    }

    // Rule: Only admins can delete
    if (user.role !== SystemRole.ADMIN) {
      return {
        allowed: false,
        reason: "Only administrators can delete cases",
      };
    }

    // Check DELETE_CASE permission
    const hasPermission = await this.permissionService.hasPermission(
      user.id,
      Permission.DELETE_CASE,
      user.organizationId,
    );

    return {
      allowed: hasPermission,
      reason: hasPermission
        ? undefined
        : "User does not have DELETE_CASE permission",
    };
  }

  /**
   * Check if user can assign users to a case
   *
   * Rules:
   * - Admins can assign anyone to any case in their org
   * - Lead analysts can assign users to their cases
   * - Cannot assign to archived cases
   * - Cross-org access is never allowed
   *
   * @param user - User context
   * @param caseEntity - Case to check
   * @returns Policy result
   */
  async canAssign(
    user: PolicyUser,
    caseEntity: PolicyCase,
  ): Promise<PolicyResult> {
    // Rule: Cross-org access is never allowed
    if (user.organizationId !== caseEntity.organizationId) {
      return {
        allowed: false,
        reason: "Cross-organization access is not permitted",
      };
    }

    // Rule: Cannot assign to archived cases
    if (caseEntity.status === "archived") {
      return {
        allowed: false,
        reason: "Cannot assign users to archived cases",
      };
    }

    // Rule: Admins can assign anyone
    if (user.role === SystemRole.ADMIN) {
      return { allowed: true };
    }

    // Check base permission
    const hasBasePermission = await this.permissionService.hasPermission(
      user.id,
      Permission.ASSIGN_CASE,
      user.organizationId,
    );

    if (!hasBasePermission) {
      return {
        allowed: false,
        reason: "User does not have ASSIGN_CASE permission",
      };
    }

    // Check if user is lead analyst
    if (caseEntity.leadAnalystId === user.id) {
      return { allowed: true };
    }

    // Check if user is case lead
    const assignments = this.permissionService.getCaseAssignments(
      caseEntity.id,
    );
    const userAssignment = assignments.find((a) => a.userId === user.id);

    if (userAssignment && userAssignment.role === "lead") {
      return { allowed: true };
    }

    return {
      allowed: false,
      reason: "User must be case lead or administrator to assign users",
    };
  }

  /**
   * Check if user can close a case
   *
   * @param user - User context
   * @param caseEntity - Case to check
   * @returns Policy result
   */
  async canClose(
    user: PolicyUser,
    caseEntity: PolicyCase,
  ): Promise<PolicyResult> {
    // Rule: Cross-org access is never allowed
    if (user.organizationId !== caseEntity.organizationId) {
      return {
        allowed: false,
        reason: "Cross-organization access is not permitted",
      };
    }

    // Rule: Can only close active or draft cases
    if (caseEntity.status === "archived" || caseEntity.status === "closed") {
      return {
        allowed: false,
        reason: `Cannot close a case that is already ${caseEntity.status}`,
      };
    }

    // Rule: Admins can close any case
    if (user.role === SystemRole.ADMIN) {
      return { allowed: true };
    }

    // Check base permission
    const hasBasePermission = await this.permissionService.hasPermission(
      user.id,
      Permission.CLOSE_CASE,
      user.organizationId,
    );

    if (!hasBasePermission) {
      return {
        allowed: false,
        reason: "User does not have CLOSE_CASE permission",
      };
    }

    // Only leads can close cases
    const assignments = this.permissionService.getCaseAssignments(
      caseEntity.id,
    );
    const userAssignment = assignments.find((a) => a.userId === user.id);

    if (userAssignment && userAssignment.role === "lead") {
      return { allowed: true };
    }

    if (caseEntity.leadAnalystId === user.id) {
      return { allowed: true };
    }

    return {
      allowed: false,
      reason: "Only case leads can close cases",
    };
  }

  /**
   * Check if user can archive a case
   *
   * @param user - User context
   * @param caseEntity - Case to check
   * @returns Policy result
   */
  async canArchive(
    user: PolicyUser,
    caseEntity: PolicyCase,
  ): Promise<PolicyResult> {
    // Rule: Cross-org access is never allowed
    if (user.organizationId !== caseEntity.organizationId) {
      return {
        allowed: false,
        reason: "Cross-organization access is not permitted",
      };
    }

    // Rule: Can only archive closed cases
    if (caseEntity.status !== "closed") {
      return {
        allowed: false,
        reason: "Only closed cases can be archived",
      };
    }

    // Rule: Only admins can archive
    if (user.role !== SystemRole.ADMIN) {
      return {
        allowed: false,
        reason: "Only administrators can archive cases",
      };
    }

    const hasPermission = await this.permissionService.hasPermission(
      user.id,
      Permission.ARCHIVE_CASE,
      user.organizationId,
    );

    return {
      allowed: hasPermission,
      reason: hasPermission
        ? undefined
        : "User does not have ARCHIVE_CASE permission",
    };
  }

  /**
   * Check if user can create a new case
   *
   * @param user - User context
   * @returns Policy result
   */
  async canCreate(user: PolicyUser): Promise<PolicyResult> {
    // Admins and analysts can create cases
    if (user.role === SystemRole.ADMIN || user.role === SystemRole.ANALYST) {
      const hasPermission = await this.permissionService.hasPermission(
        user.id,
        Permission.CREATE_CASE,
        user.organizationId,
      );

      return {
        allowed: hasPermission,
        reason: hasPermission
          ? undefined
          : "User does not have CREATE_CASE permission",
      };
    }

    return {
      allowed: false,
      reason: "Viewers cannot create cases",
    };
  }

  /**
   * Assert view permission (throws if not allowed)
   */
  async assertCanView(user: PolicyUser, caseEntity: PolicyCase): Promise<void> {
    const result = await this.canView(user, caseEntity);
    if (!result.allowed) {
      throw new ForbiddenException(result.reason);
    }
  }

  /**
   * Assert edit permission (throws if not allowed)
   */
  async assertCanEdit(user: PolicyUser, caseEntity: PolicyCase): Promise<void> {
    const result = await this.canEdit(user, caseEntity);
    if (!result.allowed) {
      throw new ForbiddenException(result.reason);
    }
  }

  /**
   * Assert delete permission (throws if not allowed)
   */
  async assertCanDelete(
    user: PolicyUser,
    caseEntity: PolicyCase,
  ): Promise<void> {
    const result = await this.canDelete(user, caseEntity);
    if (!result.allowed) {
      throw new ForbiddenException(result.reason);
    }
  }

  /**
   * Assert assign permission (throws if not allowed)
   */
  async assertCanAssign(
    user: PolicyUser,
    caseEntity: PolicyCase,
  ): Promise<void> {
    const result = await this.canAssign(user, caseEntity);
    if (!result.allowed) {
      throw new ForbiddenException(result.reason);
    }
  }
}
