/**
 * Case Status Service
 *
 * Manages case status transitions with validation and audit trail.
 * Enforces strict status transition rules.
 *
 * @module @vero/case-service/services
 */

import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
} from "@nestjs/common";
import { v4 as uuidv4 } from "uuid";
import type { Database as DatabaseType } from "better-sqlite3";

import {
  CaseStatus,
  CaseEntity,
  VALID_STATUS_TRANSITIONS,
  isValidStatusTransition,
  hasClassificationAccess,
  mapRowToCase,
} from "../entities/case.entity";
import {
  ChangeStatusDto,
  validateChangeStatusDto,
} from "../dto/update-case.dto";
import {
  StatusHistoryItem,
  CaseResponse,
  toCaseResponse,
} from "../dto/case-response.dto";
import { CaseService, UserContext } from "./case.service";

/**
 * Status transition result
 */
export interface StatusTransitionResult {
  success: boolean;
  case: CaseResponse;
  previousStatus: CaseStatus;
  newStatus: CaseStatus;
  timestamp: Date;
}

/**
 * Case Status Service
 *
 * Provides status transition management including:
 * - Validation of status transitions
 * - Audit trail recording
 * - Status history retrieval
 * - Automatic closure handling
 */
@Injectable()
export class CaseStatusService {
  private db: DatabaseType;
  private caseService: CaseService;

  /**
   * Initialize the Case Status Service
   *
   * @param database - Better-sqlite3 database instance
   * @param caseService - Case service instance
   */
  constructor(database: DatabaseType, caseService: CaseService) {
    this.db = database;
    this.caseService = caseService;
  }

  /**
   * Change the status of a case
   *
   * @param caseId - Case UUID
   * @param data - Status change data with reason
   * @param userContext - User context for authorization
   * @returns Status transition result
   * @throws NotFoundException if case not found
   * @throws BadRequestException if transition is invalid
   * @throws ForbiddenException if user lacks permissions
   */
  async changeStatus(
    caseId: string,
    data: ChangeStatusDto,
    userContext: UserContext,
  ): Promise<StatusTransitionResult> {
    const validated = validateChangeStatusDto(data);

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

    // Verify user can change status
    const canChangeStatus =
      caseEntity.createdById === userContext.id ||
      caseEntity.assignedToId === userContext.id ||
      userContext.permissions.includes("EDIT_CASE");

    if (!canChangeStatus) {
      throw new ForbiddenException(
        "Insufficient permissions to change case status",
      );
    }

    const previousStatus = caseEntity.status;
    const newStatus = validated.status;

    // Validate transition
    if (!isValidStatusTransition(previousStatus, newStatus)) {
      throw new BadRequestException(
        `Invalid status transition from ${previousStatus} to ${newStatus}. ` +
          `Valid transitions: ${VALID_STATUS_TRANSITIONS[previousStatus].join(", ")}`,
      );
    }

    // Additional validation for CLOSED status
    if (newStatus === "CLOSED") {
      const canClose =
        userContext.permissions.includes("CLOSE_CASE") ||
        caseEntity.createdById === userContext.id;

      if (!canClose) {
        throw new ForbiddenException(
          "CLOSE_CASE permission required to close cases",
        );
      }
    }

    const now = new Date();
    const updates: Record<string, unknown> = {
      status: newStatus,
      updated_at: now.toISOString(),
    };

    // Set closed_at timestamp when closing
    if (newStatus === "CLOSED") {
      updates["closed_at"] = now.toISOString();
    }

    // Clear closed_at when reopening
    if (previousStatus === "CLOSED" && newStatus === "OPEN") {
      updates["closed_at"] = null;
    }

    // Update case
    this.caseService.updateRaw(caseId, updates);

    // Record in status history
    this.recordStatusHistory(
      caseId,
      previousStatus,
      newStatus,
      userContext.id,
      validated.reason,
    );

    // Get updated case
    const updatedCase = await this.caseService.findById(caseId, userContext);

    return {
      success: true,
      case: updatedCase,
      previousStatus,
      newStatus,
      timestamp: now,
    };
  }

  /**
   * Get status history for a case
   *
   * @param caseId - Case UUID
   * @param userContext - User context for authorization
   * @returns Array of status history items
   * @throws NotFoundException if case not found
   * @throws ForbiddenException if user lacks access
   */
  async getStatusHistory(
    caseId: string,
    userContext: UserContext,
  ): Promise<StatusHistoryItem[]> {
    // Verify case access
    await this.caseService.findById(caseId, userContext);

    const rows = this.db
      .prepare(
        `
        SELECT
          csh.id,
          csh.from_status,
          csh.to_status,
          csh.changed_by_id,
          csh.reason,
          csh.created_at,
          u.email as changed_by_name
        FROM case_status_history csh
        LEFT JOIN users u ON u.id = csh.changed_by_id
        WHERE csh.case_id = ?
        ORDER BY csh.created_at DESC
      `,
      )
      .all(caseId) as Array<{
      id: string;
      from_status: string | null;
      to_status: string;
      changed_by_id: string;
      reason: string | null;
      created_at: string;
      changed_by_name: string | null;
    }>;

    return rows.map((row) => ({
      id: row.id,
      fromStatus: row.from_status as CaseStatus | null,
      toStatus: row.to_status as CaseStatus,
      changedById: row.changed_by_id,
      changedByName: row.changed_by_name ?? undefined,
      reason: row.reason,
      createdAt: new Date(row.created_at),
    }));
  }

  /**
   * Get valid transitions for current status
   *
   * @param currentStatus - Current case status
   * @returns Array of valid target statuses
   */
  getValidTransitions(currentStatus: CaseStatus): CaseStatus[] {
    return VALID_STATUS_TRANSITIONS[currentStatus];
  }

  /**
   * Check if a specific transition is valid
   *
   * @param fromStatus - Current status
   * @param toStatus - Target status
   * @returns True if transition is allowed
   */
  canTransition(fromStatus: CaseStatus, toStatus: CaseStatus): boolean {
    return isValidStatusTransition(fromStatus, toStatus);
  }

  /**
   * Bulk update status for multiple cases
   *
   * @param caseIds - Array of case UUIDs
   * @param newStatus - Target status
   * @param reason - Reason for change
   * @param userContext - User context for authorization
   * @returns Results for each case
   */
  async bulkChangeStatus(
    caseIds: string[],
    newStatus: CaseStatus,
    reason: string,
    userContext: UserContext,
  ): Promise<Array<{ caseId: string; success: boolean; error?: string }>> {
    const results: Array<{ caseId: string; success: boolean; error?: string }> =
      [];

    for (const caseId of caseIds) {
      try {
        await this.changeStatus(
          caseId,
          { status: newStatus, reason },
          userContext,
        );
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
   * Get cases by status
   *
   * @param status - Status to filter by
   * @param userContext - User context for authorization
   * @returns Array of cases with specified status
   */
  async getCasesByStatus(
    status: CaseStatus,
    userContext: UserContext,
  ): Promise<CaseResponse[]> {
    const rows = this.db
      .prepare(
        `
        SELECT * FROM cases
        WHERE organization_id = ?
          AND status = ?
          AND deleted_at IS NULL
        ORDER BY updated_at DESC
      `,
      )
      .all(userContext.organizationId, status) as Record<string, unknown>[];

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
   * Get status statistics for organization
   *
   * @param userContext - User context for authorization
   * @returns Object with count per status
   */
  async getStatusStats(
    userContext: UserContext,
  ): Promise<Record<CaseStatus, number>> {
    const rows = this.db
      .prepare(
        `
        SELECT status, COUNT(*) as count
        FROM cases
        WHERE organization_id = ? AND deleted_at IS NULL
        GROUP BY status
      `,
      )
      .all(userContext.organizationId) as Array<{
      status: string;
      count: number;
    }>;

    const stats: Record<CaseStatus, number> = {
      DRAFT: 0,
      OPEN: 0,
      IN_PROGRESS: 0,
      UNDER_REVIEW: 0,
      CLOSED: 0,
    };

    for (const row of rows) {
      stats[row.status as CaseStatus] = row.count;
    }

    return stats;
  }

  /**
   * Record status change in history
   *
   * @param caseId - Case UUID
   * @param fromStatus - Previous status
   * @param toStatus - New status
   * @param userId - User making the change
   * @param reason - Reason for change
   */
  private recordStatusHistory(
    caseId: string,
    fromStatus: CaseStatus | null,
    toStatus: CaseStatus,
    userId: string,
    reason: string,
  ): void {
    const stmt = this.db.prepare(`
      INSERT INTO case_status_history (id, case_id, from_status, to_status, changed_by_id, reason)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    stmt.run(uuidv4(), caseId, fromStatus, toStatus, userId, reason);
  }

  /**
   * Get relationship counts for a case (duplicated for independence)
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
