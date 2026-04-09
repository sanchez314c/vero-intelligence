/**
 * Case Assignment Service
 *
 * Manages case assignments to users and teams.
 * Maintains assignment history for audit purposes.
 *
 * @module @vero/case-service/services
 */

import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from "@nestjs/common";
import { v4 as uuidv4 } from "uuid";
import type { Database as DatabaseType } from "better-sqlite3";

import {
  CaseEntity,
  hasClassificationAccess,
  mapRowToCase,
} from "../entities/case.entity";
import { AssignCaseDto, validateAssignCaseDto } from "../dto/update-case.dto";
import {
  AssignmentHistoryItem,
  CaseResponse,
  toCaseResponse,
} from "../dto/case-response.dto";
import { CaseService, UserContext } from "./case.service";

/**
 * Assignment result
 */
export interface AssignmentResult {
  success: boolean;
  case: CaseResponse;
  previousAssignee: string | null;
  newAssignee: string | null;
  timestamp: Date;
}

/**
 * User info for assignment validation
 */
export interface AssigneeInfo {
  id: string;
  organizationId: string;
  clearance: string;
  isActive: boolean;
}

/**
 * Case Assignment Service
 *
 * Provides case assignment management including:
 * - Assignment to individual users
 * - Unassignment (back to pool)
 * - Assignment history tracking
 * - Workload distribution queries
 */
@Injectable()
export class CaseAssignmentService {
  private db: DatabaseType;
  private caseService: CaseService;

  /**
   * Initialize the Case Assignment Service
   *
   * @param database - Better-sqlite3 database instance
   * @param caseService - Case service instance
   */
  constructor(database: DatabaseType, caseService: CaseService) {
    this.db = database;
    this.caseService = caseService;
  }

  /**
   * Assign a case to a user
   *
   * @param caseId - Case UUID
   * @param data - Assignment data
   * @param userContext - User context for authorization
   * @returns Assignment result
   * @throws NotFoundException if case or assignee not found
   * @throws ForbiddenException if user lacks permissions
   * @throws BadRequestException if assignee is invalid
   */
  async assignCase(
    caseId: string,
    data: AssignCaseDto,
    userContext: UserContext,
  ): Promise<AssignmentResult> {
    const validated = validateAssignCaseDto(data);

    // Get current case state
    const caseEntity = this.caseService.getRawById(caseId);
    if (!caseEntity) {
      throw new NotFoundException(`Case with ID ${caseId} not found`);
    }

    // Verify organization access
    if (caseEntity.organizationId !== userContext.organizationId) {
      throw new ForbiddenException("Access denied to this case");
    }

    // Verify classification clearance
    if (
      !hasClassificationAccess(userContext.clearance, caseEntity.classification)
    ) {
      throw new ForbiddenException(
        `Insufficient clearance for ${caseEntity.classification} classification`,
      );
    }

    // Verify user can assign
    const canAssign =
      caseEntity.createdById === userContext.id ||
      userContext.permissions.includes("ASSIGN_CASE");

    if (!canAssign) {
      throw new ForbiddenException("ASSIGN_CASE permission required");
    }

    const previousAssignee = caseEntity.assignedToId;
    const newAssignee = validated.assigneeId;

    // Validate assignee if not unassigning
    if (newAssignee !== null) {
      const assigneeInfo = await this.validateAssignee(
        newAssignee,
        caseEntity.organizationId,
        caseEntity.classification,
      );

      if (!assigneeInfo) {
        throw new NotFoundException(`User with ID ${newAssignee} not found`);
      }

      if (!assigneeInfo.isActive) {
        throw new BadRequestException("Cannot assign case to inactive user");
      }

      if (assigneeInfo.organizationId !== caseEntity.organizationId) {
        throw new BadRequestException(
          "Cannot assign case to user from different organization",
        );
      }
    }

    const now = new Date();

    // Update case
    this.caseService.updateRaw(caseId, {
      assigned_to_id: newAssignee,
      updated_at: now.toISOString(),
    });

    // Record in assignment history
    this.recordAssignmentHistory(
      caseId,
      previousAssignee,
      newAssignee,
      userContext.id,
      validated.reason ?? null,
    );

    // Get updated case
    const updatedCase = await this.caseService.findById(caseId, userContext);

    return {
      success: true,
      case: updatedCase,
      previousAssignee,
      newAssignee,
      timestamp: now,
    };
  }

  /**
   * Unassign a case (return to pool)
   *
   * @param caseId - Case UUID
   * @param reason - Reason for unassignment
   * @param userContext - User context for authorization
   * @returns Assignment result
   */
  async unassignCase(
    caseId: string,
    reason: string | undefined,
    userContext: UserContext,
  ): Promise<AssignmentResult> {
    return this.assignCase(caseId, { assigneeId: null, reason }, userContext);
  }

  /**
   * Self-assign a case
   *
   * @param caseId - Case UUID
   * @param userContext - User context for authorization
   * @returns Assignment result
   */
  async selfAssign(
    caseId: string,
    userContext: UserContext,
  ): Promise<AssignmentResult> {
    // Get case to check if unassigned
    const caseEntity = this.caseService.getRawById(caseId);
    if (!caseEntity) {
      throw new NotFoundException(`Case with ID ${caseId} not found`);
    }

    // Can only self-assign unassigned cases
    if (caseEntity.assignedToId !== null) {
      throw new BadRequestException("Case is already assigned");
    }

    // Override permission check - anyone can self-assign unassigned cases
    // by temporarily granting ASSIGN_CASE permission
    const contextWithAssign: UserContext = {
      ...userContext,
      permissions: [...userContext.permissions, "ASSIGN_CASE"],
    };

    return this.assignCase(
      caseId,
      { assigneeId: userContext.id, reason: "Self-assigned" },
      contextWithAssign,
    );
  }

  /**
   * Get assignment history for a case
   *
   * @param caseId - Case UUID
   * @param userContext - User context for authorization
   * @returns Array of assignment history items
   * @throws NotFoundException if case not found
   * @throws ForbiddenException if user lacks access
   */
  async getAssignmentHistory(
    caseId: string,
    userContext: UserContext,
  ): Promise<AssignmentHistoryItem[]> {
    // Verify case access
    await this.caseService.findById(caseId, userContext);

    const rows = this.db
      .prepare(
        `
        SELECT
          cah.id,
          cah.from_user_id,
          cah.to_user_id,
          cah.assigned_by_id,
          cah.reason,
          cah.created_at,
          uf.email as from_user_name,
          ut.email as to_user_name,
          ua.email as assigned_by_name
        FROM case_assignment_history cah
        LEFT JOIN users uf ON uf.id = cah.from_user_id
        LEFT JOIN users ut ON ut.id = cah.to_user_id
        LEFT JOIN users ua ON ua.id = cah.assigned_by_id
        WHERE cah.case_id = ?
        ORDER BY cah.created_at DESC
      `,
      )
      .all(caseId) as Array<{
      id: string;
      from_user_id: string | null;
      to_user_id: string | null;
      assigned_by_id: string;
      reason: string | null;
      created_at: string;
      from_user_name: string | null;
      to_user_name: string | null;
      assigned_by_name: string | null;
    }>;

    return rows.map((row) => ({
      id: row.id,
      fromUserId: row.from_user_id,
      fromUserName: row.from_user_name,
      toUserId: row.to_user_id,
      toUserName: row.to_user_name,
      assignedById: row.assigned_by_id,
      assignedByName: row.assigned_by_name ?? undefined,
      reason: row.reason,
      createdAt: new Date(row.created_at),
    }));
  }

  /**
   * Get cases assigned to a specific user
   *
   * @param userId - User UUID
   * @param userContext - User context for authorization
   * @returns Array of cases assigned to user
   */
  async getCasesAssignedToUser(
    userId: string,
    userContext: UserContext,
  ): Promise<CaseResponse[]> {
    const rows = this.db
      .prepare(
        `
        SELECT * FROM cases
        WHERE organization_id = ?
          AND assigned_to_id = ?
          AND deleted_at IS NULL
        ORDER BY priority DESC, updated_at DESC
      `,
      )
      .all(userContext.organizationId, userId) as Record<string, unknown>[];

    const cases: CaseResponse[] = [];

    for (const row of rows) {
      const caseEntity = mapRowToCase(row);

      // Filter by classification
      if (
        !hasClassificationAccess(
          userContext.clearance,
          caseEntity.classification,
        )
      ) {
        continue;
      }

      const counts = this.getCaseCounts(caseEntity.id);
      cases.push(toCaseResponse(caseEntity, counts));
    }

    return cases;
  }

  /**
   * Get unassigned cases
   *
   * @param userContext - User context for authorization
   * @returns Array of unassigned cases
   */
  async getUnassignedCases(userContext: UserContext): Promise<CaseResponse[]> {
    const rows = this.db
      .prepare(
        `
        SELECT * FROM cases
        WHERE organization_id = ?
          AND assigned_to_id IS NULL
          AND status NOT IN ('DRAFT', 'CLOSED')
          AND deleted_at IS NULL
        ORDER BY priority DESC, created_at ASC
      `,
      )
      .all(userContext.organizationId) as Record<string, unknown>[];

    const cases: CaseResponse[] = [];

    for (const row of rows) {
      const caseEntity = mapRowToCase(row);

      // Filter by classification
      if (
        !hasClassificationAccess(
          userContext.clearance,
          caseEntity.classification,
        )
      ) {
        continue;
      }

      const counts = this.getCaseCounts(caseEntity.id);
      cases.push(toCaseResponse(caseEntity, counts));
    }

    return cases;
  }

  /**
   * Get workload statistics per user
   *
   * @param userContext - User context for authorization
   * @returns Object with user IDs and their case counts
   */
  async getWorkloadStats(
    userContext: UserContext,
  ): Promise<Array<{ userId: string; openCases: number; totalCases: number }>> {
    const rows = this.db
      .prepare(
        `
        SELECT
          assigned_to_id as user_id,
          COUNT(*) as total_cases,
          SUM(CASE WHEN status NOT IN ('CLOSED', 'DRAFT') THEN 1 ELSE 0 END) as open_cases
        FROM cases
        WHERE organization_id = ?
          AND assigned_to_id IS NOT NULL
          AND deleted_at IS NULL
        GROUP BY assigned_to_id
        ORDER BY open_cases DESC
      `,
      )
      .all(userContext.organizationId) as Array<{
      user_id: string;
      total_cases: number;
      open_cases: number;
    }>;

    return rows.map((row) => ({
      userId: row.user_id,
      openCases: row.open_cases,
      totalCases: row.total_cases,
    }));
  }

  /**
   * Bulk assign cases to a user
   *
   * @param caseIds - Array of case UUIDs
   * @param assigneeId - User to assign to (null to unassign)
   * @param reason - Reason for assignment
   * @param userContext - User context for authorization
   * @returns Results for each case
   */
  async bulkAssign(
    caseIds: string[],
    assigneeId: string | null,
    reason: string | undefined,
    userContext: UserContext,
  ): Promise<Array<{ caseId: string; success: boolean; error?: string }>> {
    const results: Array<{ caseId: string; success: boolean; error?: string }> =
      [];

    for (const caseId of caseIds) {
      try {
        await this.assignCase(caseId, { assigneeId, reason }, userContext);
        results.push({ caseId, success: true });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Unknown error";
        results.push({ caseId, success: false, error: message });
      }
    }

    return results;
  }

  /**
   * Validate that a user can be assigned to a case
   *
   * @param userId - User UUID
   * @param organizationId - Organization UUID
   * @param classification - Case classification
   * @returns AssigneeInfo or null if not found
   */
  private async validateAssignee(
    userId: string,
    organizationId: string,
    classification: string,
  ): Promise<AssigneeInfo | null> {
    try {
      const row = this.db
        .prepare(
          `
          SELECT id, organization_id, clearance, is_active
          FROM users
          WHERE id = ?
        `,
        )
        .get(userId) as
        | {
            id: string;
            organization_id: string;
            clearance: string;
            is_active: number;
          }
        | undefined;

      if (!row) {
        return null;
      }

      return {
        id: row.id,
        organizationId: row.organization_id,
        clearance: row.clearance ?? "UNCLASSIFIED",
        isActive: row.is_active === 1,
      };
    } catch {
      // Users table may not exist yet or have different schema
      // Allow assignment in this case (development mode)
      return {
        id: userId,
        organizationId,
        clearance: "TOP_SECRET",
        isActive: true,
      };
    }
  }

  /**
   * Record assignment change in history
   *
   * @param caseId - Case UUID
   * @param fromUserId - Previous assignee
   * @param toUserId - New assignee
   * @param assignedById - User making the assignment
   * @param reason - Reason for change
   */
  private recordAssignmentHistory(
    caseId: string,
    fromUserId: string | null,
    toUserId: string | null,
    assignedById: string,
    reason: string | null,
  ): void {
    const stmt = this.db.prepare(`
      INSERT INTO case_assignment_history (id, case_id, from_user_id, to_user_id, assigned_by_id, reason)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    stmt.run(uuidv4(), caseId, fromUserId, toUserId, assignedById, reason);
  }

  /**
   * Get relationship counts for a case
   *
   * @param caseId - Case UUID
   * @returns Object with counts
   */
  private getCaseCounts(caseId: string): {
    evidenceCount: number;
    hypothesisCount: number;
    timelineEventCount: number;
  } {
    let evidenceCount = 0;
    let hypothesisCount = 0;
    let timelineEventCount = 0;

    try {
      const evidenceResult = this.db
        .prepare(
          "SELECT COUNT(*) as count FROM evidence WHERE case_id = ? AND deleted_at IS NULL",
        )
        .get(caseId) as { count: number } | undefined;
      evidenceCount = evidenceResult?.count ?? 0;
    } catch {
      // Table may not exist yet
    }

    try {
      const hypothesisResult = this.db
        .prepare(
          "SELECT COUNT(*) as count FROM hypotheses WHERE case_id = ? AND deleted_at IS NULL",
        )
        .get(caseId) as { count: number } | undefined;
      hypothesisCount = hypothesisResult?.count ?? 0;
    } catch {
      // Table may not exist yet
    }

    try {
      const timelineResult = this.db
        .prepare(
          "SELECT COUNT(*) as count FROM timeline_events WHERE case_id = ? AND deleted_at IS NULL",
        )
        .get(caseId) as { count: number } | undefined;
      timelineEventCount = timelineResult?.count ?? 0;
    } catch {
      // Table may not exist yet
    }

    return { evidenceCount, hypothesisCount, timelineEventCount };
  }
}
