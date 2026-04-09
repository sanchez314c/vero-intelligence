/**
 * Case Service
 *
 * Core CRUD operations for case management.
 * Handles case creation, retrieval, updates, and soft deletion.
 *
 * @module @vero/case-service/services
 */

import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from "@nestjs/common";
import { v4 as uuidv4 } from "uuid";
import type { Database as DatabaseType } from "better-sqlite3";

import {
  CaseEntity,
  CaseWithCounts,
  mapRowToCase,
  mapCaseToRow,
  CASE_TABLE_SQL,
  CASE_STATUS_HISTORY_TABLE_SQL,
  CASE_ASSIGNMENT_HISTORY_TABLE_SQL,
  hasClassificationAccess,
  CaseClassification,
} from "../entities/case.entity";
import { CreateCaseDto, validateCreateCaseDto } from "../dto/create-case.dto";
import { UpdateCaseDto, validateUpdateCaseDto } from "../dto/update-case.dto";
import {
  CaseFilterDto,
  CaseFilterWithOffset,
  buildCaseFilterSql,
  validateCaseFilterDto,
} from "../dto/case-filter.dto";
import {
  CaseListResponse,
  CaseResponse,
  createPaginationMeta,
  toCaseResponse,
  toCaseSummaryResponse,
} from "../dto/case-response.dto";

/**
 * User context for authorization
 */
export interface UserContext {
  id: string;
  organizationId: string;
  clearance: CaseClassification;
  permissions: string[];
}

/**
 * Case Service
 *
 * Provides comprehensive case management functionality including:
 * - CRUD operations
 * - Filtering and pagination
 * - Soft deletion
 * - Classification-based access control
 */
@Injectable()
export class CaseService {
  private db: DatabaseType;

  /**
   * Initialize the Case Service
   *
   * @param database - Better-sqlite3 database instance
   */
  constructor(database: DatabaseType) {
    this.db = database;
    this.ensureTables();
  }

  /**
   * Ensure required tables exist
   */
  private ensureTables(): void {
    this.db.exec(CASE_TABLE_SQL);
    this.db.exec(CASE_STATUS_HISTORY_TABLE_SQL);
    this.db.exec(CASE_ASSIGNMENT_HISTORY_TABLE_SQL);
  }

  /**
   * Create a new case
   *
   * @param data - Case creation data
   * @param userContext - User context for authorization
   * @returns Created case with computed fields
   * @throws ForbiddenException if user lacks required permissions or clearance
   */
  async create(
    data: CreateCaseDto,
    userContext: UserContext,
  ): Promise<CaseResponse> {
    const validated = validateCreateCaseDto(data);

    // Verify organization access
    if (validated.organizationId !== userContext.organizationId) {
      throw new ForbiddenException(
        "Cannot create cases in other organizations",
      );
    }

    // Verify classification clearance
    if (
      !hasClassificationAccess(userContext.clearance, validated.classification)
    ) {
      throw new ForbiddenException(
        `Insufficient clearance for ${validated.classification} classification`,
      );
    }

    const now = new Date();
    const caseEntity: CaseEntity = {
      id: uuidv4(),
      title: validated.title,
      description: validated.description,
      status: validated.status,
      priority: validated.priority,
      classification: validated.classification,
      organizationId: validated.organizationId,
      createdById: validated.createdById,
      assignedToId: validated.assignedToId,
      tags: validated.tags,
      metadata: validated.metadata,
      dueDate: validated.dueDate,
      closedAt: null,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };

    const row = mapCaseToRow(caseEntity);
    const columns = Object.keys(row).join(", ");
    const placeholders = Object.keys(row)
      .map(() => "?")
      .join(", ");
    const values = Object.values(row);

    const stmt = this.db.prepare(
      `INSERT INTO cases (${columns}) VALUES (${placeholders})`,
    );
    stmt.run(...values);

    // Record initial status in history
    this.recordStatusHistory(
      caseEntity.id,
      null,
      caseEntity.status,
      userContext.id,
      "Case created",
    );

    return toCaseResponse(caseEntity, {
      evidenceCount: 0,
      hypothesisCount: 0,
      timelineEventCount: 0,
    });
  }

  /**
   * Find a case by ID
   *
   * @param id - Case UUID
   * @param userContext - User context for authorization
   * @returns Case with computed fields
   * @throws NotFoundException if case not found
   * @throws ForbiddenException if user lacks access
   */
  async findById(id: string, userContext: UserContext): Promise<CaseResponse> {
    const row = this.db
      .prepare("SELECT * FROM cases WHERE id = ? AND deleted_at IS NULL")
      .get(id) as Record<string, unknown> | undefined;

    if (!row) {
      throw new NotFoundException(`Case with ID ${id} not found`);
    }

    const caseEntity = mapRowToCase(row);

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

    const counts = this.getCaseCounts(id);
    return toCaseResponse(caseEntity, counts);
  }

  /**
   * Find cases with filtering and pagination
   *
   * @param filters - Filter and pagination options
   * @param userContext - User context for authorization
   * @returns Paginated case list
   */
  async findMany(
    filters: CaseFilterDto | CaseFilterWithOffset,
    userContext: UserContext,
  ): Promise<CaseListResponse> {
    // Ensure filters have offset computed
    const validatedFilters =
      "offset" in filters ? filters : validateCaseFilterDto(filters);

    // Always filter by organization
    const orgFilter: CaseFilterWithOffset = {
      ...validatedFilters,
      organizationId: userContext.organizationId,
    };

    const { where, params, orderBy } = buildCaseFilterSql(orgFilter);

    // Get total count
    const countStmt = this.db.prepare(
      `SELECT COUNT(*) as count FROM cases ${where}`,
    );
    const countResult = countStmt.get(...params) as { count: number };
    const totalItems = countResult.count;

    // Get paginated results
    const dataStmt = this.db.prepare(
      `SELECT * FROM cases ${where} ${orderBy} LIMIT ? OFFSET ?`,
    );
    const rows = dataStmt.all(
      ...params,
      orgFilter.limit,
      orgFilter.offset,
    ) as Record<string, unknown>[];

    // Filter by classification clearance and transform to summaries
    const items = rows
      .map((row) => {
        const caseEntity = mapRowToCase(row);
        if (
          !hasClassificationAccess(
            userContext.clearance,
            caseEntity.classification,
          )
        ) {
          return null;
        }
        const evidenceCount = this.getEvidenceCount(caseEntity.id);
        return toCaseSummaryResponse(caseEntity, evidenceCount);
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    const pagination = createPaginationMeta(
      totalItems,
      orgFilter.page,
      orgFilter.limit,
    );

    return { items, pagination };
  }

  /**
   * Update a case
   *
   * @param id - Case UUID
   * @param data - Update data
   * @param userContext - User context for authorization
   * @returns Updated case with computed fields
   * @throws NotFoundException if case not found
   * @throws ForbiddenException if user lacks access or permissions
   */
  async update(
    id: string,
    data: UpdateCaseDto,
    userContext: UserContext,
  ): Promise<CaseResponse> {
    const validated = validateUpdateCaseDto(data);
    const existing = await this.findById(id, userContext);

    // Check if user can update (owner or has EDIT_CASE permission)
    const canUpdate =
      existing.createdById === userContext.id ||
      userContext.permissions.includes("EDIT_CASE");

    if (!canUpdate) {
      throw new ForbiddenException(
        "Insufficient permissions to update this case",
      );
    }

    // Check classification change clearance
    if (validated.classification) {
      if (
        !hasClassificationAccess(
          userContext.clearance,
          validated.classification,
        )
      ) {
        throw new ForbiddenException(
          `Insufficient clearance to set ${validated.classification} classification`,
        );
      }
    }

    const now = new Date();
    const updates: Record<string, unknown> = { updated_at: now.toISOString() };

    if (validated.title !== undefined) updates["title"] = validated.title;
    if (validated.description !== undefined)
      updates["description"] = validated.description;
    if (validated.priority !== undefined)
      updates["priority"] = validated.priority;
    if (validated.classification !== undefined)
      updates["classification"] = validated.classification;
    if (validated.tags !== undefined)
      updates["tags"] = JSON.stringify(validated.tags);
    if (validated.metadata !== undefined) {
      updates["metadata"] = validated.metadata
        ? JSON.stringify(validated.metadata)
        : null;
    }
    if (validated.dueDate !== undefined) {
      updates["due_date"] = validated.dueDate?.toISOString() ?? null;
    }

    const setClauses = Object.keys(updates)
      .map((key) => `${key} = ?`)
      .join(", ");
    const values = [...Object.values(updates), id];

    const stmt = this.db.prepare(`UPDATE cases SET ${setClauses} WHERE id = ?`);
    stmt.run(...values);

    return this.findById(id, userContext);
  }

  /**
   * Soft delete a case
   *
   * @param id - Case UUID
   * @param userContext - User context for authorization
   * @throws NotFoundException if case not found
   * @throws ForbiddenException if user lacks DELETE_CASE permission
   */
  async delete(id: string, userContext: UserContext): Promise<void> {
    const existing = await this.findById(id, userContext);

    // Require DELETE_CASE permission
    if (!userContext.permissions.includes("DELETE_CASE")) {
      throw new ForbiddenException("DELETE_CASE permission required");
    }

    const now = new Date().toISOString();
    const stmt = this.db.prepare(
      "UPDATE cases SET deleted_at = ?, updated_at = ? WHERE id = ?",
    );
    stmt.run(now, now, id);
  }

  /**
   * Restore a soft-deleted case
   *
   * @param id - Case UUID
   * @param userContext - User context for authorization
   * @returns Restored case
   * @throws NotFoundException if case not found
   * @throws ForbiddenException if user lacks permissions
   */
  async restore(id: string, userContext: UserContext): Promise<CaseResponse> {
    // Require DELETE_CASE permission (same as delete for symmetry)
    if (!userContext.permissions.includes("DELETE_CASE")) {
      throw new ForbiddenException(
        "DELETE_CASE permission required to restore",
      );
    }

    const row = this.db
      .prepare("SELECT * FROM cases WHERE id = ? AND deleted_at IS NOT NULL")
      .get(id) as Record<string, unknown> | undefined;

    if (!row) {
      throw new NotFoundException(`Deleted case with ID ${id} not found`);
    }

    const caseEntity = mapRowToCase(row);

    // Verify organization access
    if (caseEntity.organizationId !== userContext.organizationId) {
      throw new ForbiddenException("Access denied to this case");
    }

    const now = new Date().toISOString();
    const stmt = this.db.prepare(
      "UPDATE cases SET deleted_at = NULL, updated_at = ? WHERE id = ?",
    );
    stmt.run(now, id);

    return this.findById(id, userContext);
  }

  /**
   * Get relationship counts for a case
   *
   * @param caseId - Case UUID
   * @returns Object with evidence, hypothesis, and timeline event counts
   */
  private getCaseCounts(caseId: string): {
    evidenceCount: number;
    hypothesisCount: number;
    timelineEventCount: number;
  } {
    // These queries assume the related tables exist
    // If they don't exist yet, return zeros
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

  /**
   * Get evidence count for a case (used in list views)
   *
   * @param caseId - Case UUID
   * @returns Evidence count
   */
  private getEvidenceCount(caseId: string): number {
    try {
      const result = this.db
        .prepare(
          "SELECT COUNT(*) as count FROM evidence WHERE case_id = ? AND deleted_at IS NULL",
        )
        .get(caseId) as { count: number } | undefined;
      return result?.count ?? 0;
    } catch {
      return 0;
    }
  }

  /**
   * Record status change in history
   *
   * @param caseId - Case UUID
   * @param fromStatus - Previous status (null for creation)
   * @param toStatus - New status
   * @param userId - User making the change
   * @param reason - Reason for change
   */
  private recordStatusHistory(
    caseId: string,
    fromStatus: string | null,
    toStatus: string,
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
   * Get raw case entity by ID (internal use)
   *
   * @param id - Case UUID
   * @returns Case entity or undefined
   */
  getRawById(id: string): CaseEntity | undefined {
    const row = this.db
      .prepare("SELECT * FROM cases WHERE id = ? AND deleted_at IS NULL")
      .get(id) as Record<string, unknown> | undefined;

    if (!row) {
      return undefined;
    }

    return mapRowToCase(row);
  }

  /**
   * Update case directly (internal use)
   *
   * @param id - Case UUID
   * @param updates - Fields to update
   */
  updateRaw(id: string, updates: Record<string, unknown>): void {
    const setClauses = Object.keys(updates)
      .map((key) => `${key} = ?`)
      .join(", ");
    const values = [...Object.values(updates), id];

    const stmt = this.db.prepare(`UPDATE cases SET ${setClauses} WHERE id = ?`);
    stmt.run(...values);
  }
}
