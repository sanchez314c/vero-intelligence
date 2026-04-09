/**
 * @file evidence.policy.ts
 * @description Evidence access policy definitions
 * @module @vero/auth/policies
 */

import { Injectable, ForbiddenException } from "@nestjs/common";
import { PermissionService } from "../services/permission.service";
import { RoleService } from "../services/role.service";
import { Permission } from "../decorators/permissions.decorator";
import { SystemRole } from "../decorators/roles.decorator";
import {
  CasePolicy,
  PolicyUser,
  PolicyCase,
  PolicyResult,
} from "./case.policy";

/**
 * Evidence entity for policy checks
 */
export interface PolicyEvidence {
  id: string;
  caseId: string;
  organizationId: string;
  uploadedBy: string;
  uploadedAt: Date;
  mimeType: string;
  isLocked: boolean;
  deletedAt?: Date;
}

/**
 * Evidence metadata for editing
 */
export interface EvidenceMetadata {
  title?: string;
  description?: string;
  tags?: string[];
  classification?: string;
  source?: string;
}

@Injectable()
export class EvidencePolicy {
  constructor(
    private readonly permissionService: PermissionService,
    private readonly roleService: RoleService,
    private readonly casePolicy: CasePolicy,
  ) {}

  /**
   * Check if user can view evidence
   *
   * Rules:
   * - Evidence access is derived from case access
   * - User must be able to view the parent case
   * - Deleted evidence can only be viewed by admins
   * - Cross-org access is never allowed
   *
   * @param user - User context
   * @param evidence - Evidence to check
   * @param caseEntity - Parent case
   * @returns Policy result
   */
  async canView(
    user: PolicyUser,
    evidence: PolicyEvidence,
    caseEntity: PolicyCase,
  ): Promise<PolicyResult> {
    // Rule: Cross-org access is never allowed
    if (user.organizationId !== evidence.organizationId) {
      return {
        allowed: false,
        reason: "Cross-organization access is not permitted",
      };
    }

    // Rule: Deleted evidence can only be viewed by admins
    if (evidence.deletedAt && user.role !== SystemRole.ADMIN) {
      return {
        allowed: false,
        reason: "Deleted evidence can only be viewed by administrators",
      };
    }

    // Rule: Evidence access is derived from case access
    const canViewCase = await this.casePolicy.canView(user, caseEntity);
    if (!canViewCase.allowed) {
      return {
        allowed: false,
        reason: `Cannot view evidence: ${canViewCase.reason}`,
      };
    }

    // Check VIEW_EVIDENCE permission
    const hasPermission = await this.permissionService.hasPermission(
      user.id,
      Permission.VIEW_EVIDENCE,
      user.organizationId,
      caseEntity.id,
    );

    return {
      allowed: hasPermission,
      reason: hasPermission
        ? undefined
        : "User does not have VIEW_EVIDENCE permission",
    };
  }

  /**
   * Check if user can upload evidence to a case
   *
   * Rules:
   * - User must be able to edit the case
   * - Cannot upload to archived cases
   * - Must have UPLOAD_EVIDENCE permission
   * - Cross-org access is never allowed
   *
   * @param user - User context
   * @param caseEntity - Target case
   * @returns Policy result
   */
  async canUpload(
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

    // Rule: Cannot upload to archived cases
    if (caseEntity.status === "archived") {
      return {
        allowed: false,
        reason: "Cannot upload evidence to archived cases",
      };
    }

    // Rule: Admins can always upload
    if (user.role === SystemRole.ADMIN) {
      return { allowed: true };
    }

    // Rule: User must be able to edit the case
    const canEditCase = await this.casePolicy.canEdit(user, caseEntity);
    if (!canEditCase.allowed) {
      return {
        allowed: false,
        reason: `Cannot upload evidence: ${canEditCase.reason}`,
      };
    }

    // Check UPLOAD_EVIDENCE permission
    const hasPermission = await this.permissionService.hasPermission(
      user.id,
      Permission.UPLOAD_EVIDENCE,
      user.organizationId,
      caseEntity.id,
    );

    return {
      allowed: hasPermission,
      reason: hasPermission
        ? undefined
        : "User does not have UPLOAD_EVIDENCE permission",
    };
  }

  /**
   * Check if user can delete evidence
   *
   * Rules:
   * - Only the uploader or admin can delete evidence
   * - Cannot delete locked evidence
   * - Cannot delete from archived cases
   * - Cross-org access is never allowed
   *
   * @param user - User context
   * @param evidence - Evidence to check
   * @param caseEntity - Parent case
   * @returns Policy result
   */
  async canDelete(
    user: PolicyUser,
    evidence: PolicyEvidence,
    caseEntity: PolicyCase,
  ): Promise<PolicyResult> {
    // Rule: Cross-org access is never allowed
    if (user.organizationId !== evidence.organizationId) {
      return {
        allowed: false,
        reason: "Cross-organization access is not permitted",
      };
    }

    // Rule: Cannot delete from archived cases
    if (caseEntity.status === "archived") {
      return {
        allowed: false,
        reason: "Cannot delete evidence from archived cases",
      };
    }

    // Rule: Cannot delete locked evidence
    if (evidence.isLocked) {
      return {
        allowed: false,
        reason: "Cannot delete locked evidence",
      };
    }

    // Rule: Admins can always delete
    if (user.role === SystemRole.ADMIN) {
      const hasPermission = await this.permissionService.hasPermission(
        user.id,
        Permission.DELETE_EVIDENCE,
        user.organizationId,
      );

      return {
        allowed: hasPermission,
        reason: hasPermission
          ? undefined
          : "User does not have DELETE_EVIDENCE permission",
      };
    }

    // Rule: Only the uploader can delete
    if (evidence.uploadedBy !== user.id) {
      return {
        allowed: false,
        reason: "Only the uploader or an administrator can delete evidence",
      };
    }

    // Check DELETE_EVIDENCE permission
    const hasPermission = await this.permissionService.hasPermission(
      user.id,
      Permission.DELETE_EVIDENCE,
      user.organizationId,
      caseEntity.id,
    );

    return {
      allowed: hasPermission,
      reason: hasPermission
        ? undefined
        : "User does not have DELETE_EVIDENCE permission",
    };
  }

  /**
   * Check if user can edit evidence metadata
   *
   * Rules:
   * - User must be able to edit the case
   * - Cannot edit locked evidence
   * - Cannot edit in archived cases
   * - Cross-org access is never allowed
   *
   * @param user - User context
   * @param evidence - Evidence to check
   * @param caseEntity - Parent case
   * @returns Policy result
   */
  async canEditMetadata(
    user: PolicyUser,
    evidence: PolicyEvidence,
    caseEntity: PolicyCase,
  ): Promise<PolicyResult> {
    // Rule: Cross-org access is never allowed
    if (user.organizationId !== evidence.organizationId) {
      return {
        allowed: false,
        reason: "Cross-organization access is not permitted",
      };
    }

    // Rule: Cannot edit in archived cases
    if (caseEntity.status === "archived") {
      return {
        allowed: false,
        reason: "Cannot edit evidence in archived cases",
      };
    }

    // Rule: Cannot edit locked evidence
    if (evidence.isLocked) {
      return {
        allowed: false,
        reason: "Cannot edit locked evidence metadata",
      };
    }

    // Rule: Admins can always edit
    if (user.role === SystemRole.ADMIN) {
      return { allowed: true };
    }

    // Rule: User must be able to edit the case
    const canEditCase = await this.casePolicy.canEdit(user, caseEntity);
    if (!canEditCase.allowed) {
      return {
        allowed: false,
        reason: `Cannot edit evidence: ${canEditCase.reason}`,
      };
    }

    // Check EDIT_EVIDENCE permission
    const hasPermission = await this.permissionService.hasPermission(
      user.id,
      Permission.EDIT_EVIDENCE,
      user.organizationId,
      caseEntity.id,
    );

    return {
      allowed: hasPermission,
      reason: hasPermission
        ? undefined
        : "User does not have EDIT_EVIDENCE permission",
    };
  }

  /**
   * Check if user can download evidence
   *
   * Rules:
   * - User must be able to view the evidence
   * - Must have DOWNLOAD_EVIDENCE permission
   *
   * @param user - User context
   * @param evidence - Evidence to check
   * @param caseEntity - Parent case
   * @returns Policy result
   */
  async canDownload(
    user: PolicyUser,
    evidence: PolicyEvidence,
    caseEntity: PolicyCase,
  ): Promise<PolicyResult> {
    // First check if user can view the evidence
    const canView = await this.canView(user, evidence, caseEntity);
    if (!canView.allowed) {
      return {
        allowed: false,
        reason: `Cannot download evidence: ${canView.reason}`,
      };
    }

    // Check DOWNLOAD_EVIDENCE permission
    const hasPermission = await this.permissionService.hasPermission(
      user.id,
      Permission.DOWNLOAD_EVIDENCE,
      user.organizationId,
      caseEntity.id,
    );

    return {
      allowed: hasPermission,
      reason: hasPermission
        ? undefined
        : "User does not have DOWNLOAD_EVIDENCE permission",
    };
  }

  /**
   * Check if user can lock/unlock evidence
   *
   * Rules:
   * - Only admins and case leads can lock/unlock evidence
   * - Cannot lock/unlock in archived cases
   *
   * @param user - User context
   * @param evidence - Evidence to check
   * @param caseEntity - Parent case
   * @returns Policy result
   */
  async canToggleLock(
    user: PolicyUser,
    evidence: PolicyEvidence,
    caseEntity: PolicyCase,
  ): Promise<PolicyResult> {
    // Rule: Cross-org access is never allowed
    if (user.organizationId !== evidence.organizationId) {
      return {
        allowed: false,
        reason: "Cross-organization access is not permitted",
      };
    }

    // Rule: Cannot modify in archived cases
    if (caseEntity.status === "archived") {
      return {
        allowed: false,
        reason: "Cannot modify evidence lock status in archived cases",
      };
    }

    // Rule: Admins can always toggle lock
    if (user.role === SystemRole.ADMIN) {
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

    if (caseEntity.leadAnalystId === user.id) {
      return { allowed: true };
    }

    return {
      allowed: false,
      reason: "Only administrators and case leads can lock/unlock evidence",
    };
  }

  /**
   * Check bulk operation permission for multiple evidence items
   *
   * @param user - User context
   * @param evidenceItems - Evidence items to check
   * @param caseEntity - Parent case
   * @param operation - Operation type
   * @returns Array of policy results with evidence IDs
   */
  async canBulkOperate(
    user: PolicyUser,
    evidenceItems: PolicyEvidence[],
    caseEntity: PolicyCase,
    operation: "view" | "delete" | "edit",
  ): Promise<Array<{ evidenceId: string; result: PolicyResult }>> {
    const results: Array<{ evidenceId: string; result: PolicyResult }> = [];

    for (const evidence of evidenceItems) {
      let result: PolicyResult;

      switch (operation) {
        case "view":
          result = await this.canView(user, evidence, caseEntity);
          break;
        case "delete":
          result = await this.canDelete(user, evidence, caseEntity);
          break;
        case "edit":
          result = await this.canEditMetadata(user, evidence, caseEntity);
          break;
      }

      results.push({ evidenceId: evidence.id, result });
    }

    return results;
  }

  /**
   * Assert view permission (throws if not allowed)
   */
  async assertCanView(
    user: PolicyUser,
    evidence: PolicyEvidence,
    caseEntity: PolicyCase,
  ): Promise<void> {
    const result = await this.canView(user, evidence, caseEntity);
    if (!result.allowed) {
      throw new ForbiddenException(result.reason);
    }
  }

  /**
   * Assert upload permission (throws if not allowed)
   */
  async assertCanUpload(
    user: PolicyUser,
    caseEntity: PolicyCase,
  ): Promise<void> {
    const result = await this.canUpload(user, caseEntity);
    if (!result.allowed) {
      throw new ForbiddenException(result.reason);
    }
  }

  /**
   * Assert delete permission (throws if not allowed)
   */
  async assertCanDelete(
    user: PolicyUser,
    evidence: PolicyEvidence,
    caseEntity: PolicyCase,
  ): Promise<void> {
    const result = await this.canDelete(user, evidence, caseEntity);
    if (!result.allowed) {
      throw new ForbiddenException(result.reason);
    }
  }

  /**
   * Assert edit metadata permission (throws if not allowed)
   */
  async assertCanEditMetadata(
    user: PolicyUser,
    evidence: PolicyEvidence,
    caseEntity: PolicyCase,
  ): Promise<void> {
    const result = await this.canEditMetadata(user, evidence, caseEntity);
    if (!result.allowed) {
      throw new ForbiddenException(result.reason);
    }
  }
}
