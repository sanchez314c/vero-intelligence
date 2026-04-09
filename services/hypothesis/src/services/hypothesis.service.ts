/**
 * Hypothesis Service
 *
 * Core CRUD operations for hypotheses with version control and audit trail.
 */

import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from "@nestjs/common";
import Database from "better-sqlite3";
import { randomUUID } from "crypto";
import {
  Hypothesis,
  HypothesisStatus,
  HypothesisWithDetails,
  HypothesisVersion,
  HYPOTHESIS_TABLE_SQL,
  HYPOTHESIS_VERSION_TABLE_SQL,
  mapRowToHypothesis,
  mapHypothesisToRow,
  mapRowToHypothesisVersion,
} from "../entities/hypothesis.entity";
import {
  CreateHypothesisDto,
  ForkHypothesisDto,
  BulkCreateHypothesesDto,
} from "../dto/create-hypothesis.dto";
import {
  UpdateHypothesisDto,
  ArchiveHypothesisDto,
  BulkUpdateStatusDto,
} from "../dto/update-hypothesis.dto";

/**
 * Query options for listing hypotheses
 */
export interface HypothesisQueryOptions {
  caseId?: string;
  organizationId?: string;
  status?: HypothesisStatus | HypothesisStatus[];
  createdBy?: string;
  includeArchived?: boolean;
  search?: string;
  tags?: string[];
  limit?: number;
  offset?: number;
  sortBy?: "createdAt" | "updatedAt" | "confidence" | "status";
  sortOrder?: "asc" | "desc";
}

/**
 * Paginated result for hypothesis queries
 */
export interface PaginatedHypotheses {
  data: Hypothesis[];
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
}

@Injectable()
export class HypothesisService {
  private db: Database.Database;
  private initialized: boolean = false;

  constructor() {
    this.db = new Database(":memory:");
    this.initialize();
  }

  /**
   * Initialize database tables
   */
  private initialize(): void {
    if (this.initialized) return;

    this.db.exec(HYPOTHESIS_TABLE_SQL);
    this.db.exec(HYPOTHESIS_VERSION_TABLE_SQL);
    this.initialized = true;
  }

  /**
   * Set external database instance
   */
  setDatabase(db: Database.Database): void {
    this.db = db;
    this.initialize();
  }

  /**
   * Create a new hypothesis
   */
  async create(dto: CreateHypothesisDto): Promise<Hypothesis> {
    const id = randomUUID();
    const now = new Date();

    const hypothesis: Hypothesis = {
      id,
      caseId: dto.caseId,
      statement: dto.statement,
      rationale: dto.rationale ?? null,
      status: dto.status ?? HypothesisStatus.PROPOSED,
      confidence: dto.confidence ?? 50,
      version: 1,
      previousVersionId: null,
      organizationId: dto.organizationId,
      createdBy: dto.createdBy,
      updatedBy: null,
      tags: dto.tags ?? [],
      metadata: dto.metadata ?? {},
      isArchived: false,
      archivedAt: null,
      archivedBy: null,
      createdAt: now,
      updatedAt: now,
    };

    const row = mapHypothesisToRow(hypothesis);
    const columns = Object.keys(row);
    const placeholders = columns.map(() => "?").join(", ");
    const values = columns.map((col) => row[col]);

    const stmt = this.db.prepare(
      `INSERT INTO hypotheses (${columns.join(", ")}) VALUES (${placeholders})`,
    );
    stmt.run(...values);

    this.recordVersion(hypothesis, dto.createdBy, "Created hypothesis");

    return hypothesis;
  }

  /**
   * Bulk create hypotheses
   */
  async bulkCreate(dto: BulkCreateHypothesesDto): Promise<Hypothesis[]> {
    const results: Hypothesis[] = [];

    const transaction = this.db.transaction(() => {
      for (const item of dto.hypotheses) {
        const hypothesis = this.createSync({
          caseId: dto.caseId,
          organizationId: dto.organizationId,
          createdBy: dto.createdBy,
          statement: item.statement,
          rationale: item.rationale,
          confidence: item.confidence,
          tags: item.tags,
        });
        results.push(hypothesis);
      }
    });

    transaction();
    return results;
  }

  /**
   * Synchronous create for transaction support
   */
  private createSync(dto: CreateHypothesisDto): Hypothesis {
    const id = randomUUID();
    const now = new Date();

    const hypothesis: Hypothesis = {
      id,
      caseId: dto.caseId,
      statement: dto.statement,
      rationale: dto.rationale ?? null,
      status: dto.status ?? HypothesisStatus.PROPOSED,
      confidence: dto.confidence ?? 50,
      version: 1,
      previousVersionId: null,
      organizationId: dto.organizationId,
      createdBy: dto.createdBy,
      updatedBy: null,
      tags: dto.tags ?? [],
      metadata: dto.metadata ?? {},
      isArchived: false,
      archivedAt: null,
      archivedBy: null,
      createdAt: now,
      updatedAt: now,
    };

    const row = mapHypothesisToRow(hypothesis);
    const columns = Object.keys(row);
    const placeholders = columns.map(() => "?").join(", ");
    const values = columns.map((col) => row[col]);

    const stmt = this.db.prepare(
      `INSERT INTO hypotheses (${columns.join(", ")}) VALUES (${placeholders})`,
    );
    stmt.run(...values);

    this.recordVersion(hypothesis, dto.createdBy, "Created hypothesis");

    return hypothesis;
  }

  /**
   * Fork an existing hypothesis to create a new version
   */
  async fork(dto: ForkHypothesisDto): Promise<Hypothesis> {
    const parent = await this.findById(dto.parentHypothesisId);
    if (!parent) {
      throw new NotFoundException(
        `Hypothesis with ID ${dto.parentHypothesisId} not found`,
      );
    }

    const id = randomUUID();
    const now = new Date();

    const hypothesis: Hypothesis = {
      id,
      caseId: parent.caseId,
      statement: dto.statement ?? parent.statement,
      rationale: dto.rationale ?? parent.rationale,
      status: HypothesisStatus.PROPOSED,
      confidence: parent.confidence,
      version: parent.version + 1,
      previousVersionId: parent.id,
      organizationId: parent.organizationId,
      createdBy: dto.createdBy,
      updatedBy: null,
      tags: [...parent.tags],
      metadata: { ...parent.metadata },
      isArchived: false,
      archivedAt: null,
      archivedBy: null,
      createdAt: now,
      updatedAt: now,
    };

    const row = mapHypothesisToRow(hypothesis);
    const columns = Object.keys(row);
    const placeholders = columns.map(() => "?").join(", ");
    const values = columns.map((col) => row[col]);

    const stmt = this.db.prepare(
      `INSERT INTO hypotheses (${columns.join(", ")}) VALUES (${placeholders})`,
    );
    stmt.run(...values);

    this.recordVersion(
      hypothesis,
      dto.createdBy,
      dto.changeReason ?? "Forked hypothesis",
    );

    return hypothesis;
  }

  /**
   * Find a hypothesis by ID
   */
  async findById(id: string): Promise<Hypothesis | null> {
    const stmt = this.db.prepare("SELECT * FROM hypotheses WHERE id = ?");
    const row = stmt.get(id) as Record<string, unknown> | undefined;

    if (!row) return null;

    return mapRowToHypothesis(row);
  }

  /**
   * Find a hypothesis by ID with full details
   */
  async findByIdWithDetails(id: string): Promise<HypothesisWithDetails | null> {
    const hypothesis = await this.findById(id);
    if (!hypothesis) return null;

    const versionHistory = await this.getVersionHistory(id);
    const evidenceCounts = await this.getEvidenceCounts(id);

    return {
      ...hypothesis,
      versionHistory,
      ...evidenceCounts,
    };
  }

  /**
   * Get version history for a hypothesis
   */
  async getVersionHistory(hypothesisId: string): Promise<HypothesisVersion[]> {
    const stmt = this.db.prepare(
      "SELECT * FROM hypothesis_versions WHERE hypothesis_id = ? ORDER BY version DESC",
    );
    const rows = stmt.all(hypothesisId) as Record<string, unknown>[];

    return rows.map(mapRowToHypothesisVersion);
  }

  /**
   * Get evidence counts for a hypothesis
   */
  private async getEvidenceCounts(hypothesisId: string): Promise<{
    supportingEvidenceCount: number;
    contradictingEvidenceCount: number;
    neutralEvidenceCount: number;
  }> {
    const countStmt = this.db.prepare(`
      SELECT
        COALESCE(SUM(CASE WHEN relation_type = 'SUPPORTS' THEN 1 ELSE 0 END), 0) as supporting,
        COALESCE(SUM(CASE WHEN relation_type = 'CONTRADICTS' THEN 1 ELSE 0 END), 0) as contradicting,
        COALESCE(SUM(CASE WHEN relation_type IN ('NEUTRAL', 'REQUIRES_ANALYSIS') THEN 1 ELSE 0 END), 0) as neutral
      FROM hypothesis_evidence
      WHERE hypothesis_id = ?
    `);

    const result = countStmt.get(hypothesisId) as
      | {
          supporting: number;
          contradicting: number;
          neutral: number;
        }
      | undefined;

    return {
      supportingEvidenceCount: result?.supporting ?? 0,
      contradictingEvidenceCount: result?.contradicting ?? 0,
      neutralEvidenceCount: result?.neutral ?? 0,
    };
  }

  /**
   * List hypotheses with filtering and pagination
   */
  async findMany(
    options: HypothesisQueryOptions = {},
  ): Promise<PaginatedHypotheses> {
    const {
      caseId,
      organizationId,
      status,
      createdBy,
      includeArchived = false,
      search,
      tags,
      limit = 50,
      offset = 0,
      sortBy = "createdAt",
      sortOrder = "desc",
    } = options;

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (caseId) {
      conditions.push("case_id = ?");
      params.push(caseId);
    }

    if (organizationId) {
      conditions.push("organization_id = ?");
      params.push(organizationId);
    }

    if (status) {
      if (Array.isArray(status)) {
        conditions.push(`status IN (${status.map(() => "?").join(", ")})`);
        params.push(...status);
      } else {
        conditions.push("status = ?");
        params.push(status);
      }
    }

    if (createdBy) {
      conditions.push("created_by = ?");
      params.push(createdBy);
    }

    if (!includeArchived) {
      conditions.push("is_archived = 0");
    }

    if (search) {
      conditions.push("(statement LIKE ? OR rationale LIKE ?)");
      const searchPattern = `%${search}%`;
      params.push(searchPattern, searchPattern);
    }

    if (tags && tags.length > 0) {
      const tagConditions = tags.map(() => "tags LIKE ?");
      conditions.push(`(${tagConditions.join(" OR ")})`);
      tags.forEach((tag) => params.push(`%"${tag}"%`));
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const sortColumn = {
      createdAt: "created_at",
      updatedAt: "updated_at",
      confidence: "confidence",
      status: "status",
    }[sortBy];

    const countStmt = this.db.prepare(
      `SELECT COUNT(*) as total FROM hypotheses ${whereClause}`,
    );
    const countResult = countStmt.get(...params) as { total: number };
    const total = countResult.total;

    const dataStmt = this.db.prepare(
      `SELECT * FROM hypotheses ${whereClause} ORDER BY ${sortColumn} ${sortOrder.toUpperCase()} LIMIT ? OFFSET ?`,
    );
    const rows = dataStmt.all(...params, limit, offset) as Record<
      string,
      unknown
    >[];

    const data = rows.map(mapRowToHypothesis);

    return {
      data,
      total,
      limit,
      offset,
      hasMore: offset + data.length < total,
    };
  }

  /**
   * Update a hypothesis (creates new version in history)
   */
  async update(id: string, dto: UpdateHypothesisDto): Promise<Hypothesis> {
    const existing = await this.findById(id);
    if (!existing) {
      throw new NotFoundException(`Hypothesis with ID ${id} not found`);
    }

    if (existing.isArchived) {
      throw new BadRequestException("Cannot update archived hypothesis");
    }

    const now = new Date();
    const updates: Partial<Hypothesis> = {
      updatedAt: now,
      updatedBy: dto.updatedBy,
    };

    let hasContentChange = false;

    if (dto.statement !== undefined && dto.statement !== existing.statement) {
      updates.statement = dto.statement;
      hasContentChange = true;
    }

    if (dto.rationale !== undefined && dto.rationale !== existing.rationale) {
      updates.rationale = dto.rationale;
      hasContentChange = true;
    }

    if (dto.status !== undefined && dto.status !== existing.status) {
      updates.status = dto.status;
      hasContentChange = true;
    }

    if (
      dto.confidence !== undefined &&
      dto.confidence !== existing.confidence
    ) {
      updates.confidence = dto.confidence;
      hasContentChange = true;
    }

    if (dto.tags !== undefined) {
      updates.tags = dto.tags;
    }

    if (dto.metadata !== undefined) {
      updates.metadata = { ...existing.metadata, ...dto.metadata };
    }

    if (hasContentChange) {
      updates.version = existing.version + 1;
    }

    const row = mapHypothesisToRow(updates);
    const setClauses = Object.keys(row).map((col) => `${col} = ?`);
    const values = Object.keys(row).map((col) => row[col]);

    const stmt = this.db.prepare(
      `UPDATE hypotheses SET ${setClauses.join(", ")} WHERE id = ?`,
    );
    stmt.run(...values, id);

    const updated = { ...existing, ...updates } as Hypothesis;

    if (hasContentChange) {
      this.recordVersion(
        updated,
        dto.updatedBy,
        dto.changeReason ?? "Updated hypothesis",
      );
    }

    return updated;
  }

  /**
   * Bulk update hypothesis statuses
   */
  async bulkUpdateStatus(dto: BulkUpdateStatusDto): Promise<number> {
    let updatedCount = 0;

    const transaction = this.db.transaction(() => {
      const now = new Date();
      for (const hypothesisId of dto.hypothesisIds) {
        const existing = this.db
          .prepare("SELECT * FROM hypotheses WHERE id = ?")
          .get(hypothesisId);
        if (!existing) continue;

        const stmt = this.db.prepare(`
          UPDATE hypotheses
          SET status = ?, version = version + 1, updated_by = ?, updated_at = ?
          WHERE id = ? AND is_archived = 0
        `);
        const result = stmt.run(
          dto.status,
          dto.updatedBy,
          now.toISOString(),
          hypothesisId,
        );

        if (result.changes > 0) {
          updatedCount++;
          const hypothesis = mapRowToHypothesis(
            existing as Record<string, unknown>,
          );
          hypothesis.status = dto.status;
          hypothesis.version += 1;
          this.recordVersion(
            hypothesis,
            dto.updatedBy,
            dto.reason ?? `Status changed to ${dto.status}`,
          );
        }
      }
    });

    transaction();
    return updatedCount;
  }

  /**
   * Archive a hypothesis (soft delete)
   */
  async archive(id: string, dto: ArchiveHypothesisDto): Promise<Hypothesis> {
    const existing = await this.findById(id);
    if (!existing) {
      throw new NotFoundException(`Hypothesis with ID ${id} not found`);
    }

    if (existing.isArchived) {
      throw new ConflictException("Hypothesis is already archived");
    }

    const now = new Date();
    const stmt = this.db.prepare(`
      UPDATE hypotheses
      SET is_archived = 1, archived_at = ?, archived_by = ?, updated_at = ?
      WHERE id = ?
    `);
    stmt.run(now.toISOString(), dto.archivedBy, now.toISOString(), id);

    return {
      ...existing,
      isArchived: true,
      archivedAt: now,
      archivedBy: dto.archivedBy,
      updatedAt: now,
    };
  }

  /**
   * Restore an archived hypothesis
   */
  async restore(id: string, restoredBy: string): Promise<Hypothesis> {
    const existing = await this.findById(id);
    if (!existing) {
      throw new NotFoundException(`Hypothesis with ID ${id} not found`);
    }

    if (!existing.isArchived) {
      throw new ConflictException("Hypothesis is not archived");
    }

    const now = new Date();
    const stmt = this.db.prepare(`
      UPDATE hypotheses
      SET is_archived = 0, archived_at = NULL, archived_by = NULL, updated_at = ?, updated_by = ?
      WHERE id = ?
    `);
    stmt.run(now.toISOString(), restoredBy, id);

    return {
      ...existing,
      isArchived: false,
      archivedAt: null,
      archivedBy: null,
      updatedAt: now,
      updatedBy: restoredBy,
    };
  }

  /**
   * Permanently delete a hypothesis
   */
  async delete(id: string): Promise<boolean> {
    const stmt = this.db.prepare("DELETE FROM hypotheses WHERE id = ?");
    const result = stmt.run(id);
    return result.changes > 0;
  }

  /**
   * Count hypotheses by status for a case
   */
  async countByStatus(
    caseId: string,
  ): Promise<Record<HypothesisStatus, number>> {
    const stmt = this.db.prepare(`
      SELECT status, COUNT(*) as count
      FROM hypotheses
      WHERE case_id = ? AND is_archived = 0
      GROUP BY status
    `);
    const rows = stmt.all(caseId) as Array<{
      status: HypothesisStatus;
      count: number;
    }>;

    const counts: Record<HypothesisStatus, number> = {
      [HypothesisStatus.PROPOSED]: 0,
      [HypothesisStatus.UNDER_EVALUATION]: 0,
      [HypothesisStatus.SUPPORTED]: 0,
      [HypothesisStatus.WEAKENED]: 0,
      [HypothesisStatus.REFUTED]: 0,
      [HypothesisStatus.INCONCLUSIVE]: 0,
    };

    for (const row of rows) {
      counts[row.status] = row.count;
    }

    return counts;
  }

  /**
   * Record a version in the history
   */
  private recordVersion(
    hypothesis: Hypothesis,
    changedBy: string,
    changeReason: string,
  ): void {
    const versionId = randomUUID();
    const stmt = this.db.prepare(`
      INSERT INTO hypothesis_versions
      (id, hypothesis_id, version, statement, rationale, status, confidence, changed_by, change_reason)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(
      versionId,
      hypothesis.id,
      hypothesis.version,
      hypothesis.statement,
      hypothesis.rationale,
      hypothesis.status,
      hypothesis.confidence,
      changedBy,
      changeReason,
    );
  }

  /**
   * Get the database instance for testing
   */
  getDatabase(): Database.Database {
    return this.db;
  }
}
