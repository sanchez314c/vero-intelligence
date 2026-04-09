/**
 * Evidence Repository
 *
 * Data access layer for Evidence entities.
 */

import { Injectable } from "@nestjs/common";
import {
  Evidence,
  mapRowToEvidence,
  mapEvidenceToRow,
  EVIDENCE_TABLE_SQL,
} from "../entities/evidence.entity";

/**
 * Evidence filter options
 */
export interface EvidenceRepositoryFilter {
  caseId?: string;
  type?: string;
  status?: string;
  reliability?: string;
  createdBy?: string;
  organizationId?: string;
  isDeleted?: boolean;
  tags?: string[];
  search?: string;
  limit?: number;
  offset?: number;
}

/**
 * Evidence Repository
 */
@Injectable()
export class EvidenceRepository {
  private db: any;
  private initialized = false;

  /**
   * Initialize repository with database connection
   */
  async initialize(database: any): Promise<void> {
    this.db = database;
    if (!this.initialized) {
      this.db.exec(EVIDENCE_TABLE_SQL);
      this.initialized = true;
    }
  }

  /**
   * Create a new evidence record
   */
  async create(evidence: Evidence): Promise<Evidence> {
    const row = mapEvidenceToRow(evidence);
    const columns = Object.keys(row);
    const placeholders = columns.map(() => "?").join(", ");
    const values = columns.map((col) => row[col]);

    const sql = `INSERT INTO evidence (${columns.join(", ")}) VALUES (${placeholders})`;
    this.db.prepare(sql).run(...values);

    return evidence;
  }

  /**
   * Find evidence by ID
   */
  async findById(id: string): Promise<Evidence | null> {
    const sql = `SELECT * FROM evidence WHERE id = ? AND is_deleted = 0`;
    const row = this.db.prepare(sql).get(id);
    return row ? mapRowToEvidence(row) : null;
  }

  /**
   * Find all evidence matching filter
   */
  async findAll(filter: EvidenceRepositoryFilter = {}): Promise<Evidence[]> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filter.caseId) {
      conditions.push("case_id = ?");
      params.push(filter.caseId);
    }
    if (filter.type) {
      conditions.push("type = ?");
      params.push(filter.type);
    }
    if (filter.status) {
      conditions.push("status = ?");
      params.push(filter.status);
    }
    if (filter.reliability) {
      conditions.push("reliability = ?");
      params.push(filter.reliability);
    }
    if (filter.createdBy) {
      conditions.push("created_by = ?");
      params.push(filter.createdBy);
    }
    if (filter.organizationId) {
      conditions.push("organization_id = ?");
      params.push(filter.organizationId);
    }
    if (filter.isDeleted !== undefined) {
      conditions.push("is_deleted = ?");
      params.push(filter.isDeleted ? 1 : 0);
    } else {
      conditions.push("is_deleted = 0");
    }
    if (filter.search) {
      conditions.push("(title LIKE ? OR description LIKE ? OR content LIKE ?)");
      const searchTerm = `%${filter.search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    let sql = "SELECT * FROM evidence";
    if (conditions.length > 0) {
      sql += ` WHERE ${conditions.join(" AND ")}`;
    }
    sql += " ORDER BY created_at DESC";

    if (filter.limit) {
      sql += ` LIMIT ?`;
      params.push(filter.limit);
    }
    if (filter.offset) {
      sql += ` OFFSET ?`;
      params.push(filter.offset);
    }

    const rows = this.db.prepare(sql).all(...params);
    return rows.map((row: Record<string, unknown>) => mapRowToEvidence(row));
  }

  /**
   * Update evidence record
   */
  async update(
    id: string,
    updates: Partial<Evidence>,
  ): Promise<Evidence | null> {
    const existing = await this.findById(id);
    if (!existing) return null;

    const row = mapEvidenceToRow({
      ...updates,
      updatedAt: new Date().toISOString(),
    });

    const setClause = Object.keys(row)
      .map((key) => `${key} = ?`)
      .join(", ");
    const values = [...Object.values(row), id];

    const sql = `UPDATE evidence SET ${setClause} WHERE id = ?`;
    this.db.prepare(sql).run(...values);

    return this.findById(id);
  }

  /**
   * Soft delete evidence
   */
  async softDelete(
    id: string,
    deletedBy: string,
    reason?: string,
  ): Promise<boolean> {
    const sql = `
      UPDATE evidence
      SET is_deleted = 1,
          deleted_at = datetime('now'),
          deleted_by = ?,
          deleted_reason = ?,
          updated_at = datetime('now')
      WHERE id = ?
    `;
    const result = this.db.prepare(sql).run(deletedBy, reason ?? null, id);
    return result.changes > 0;
  }

  /**
   * Hard delete evidence (use with caution)
   */
  async hardDelete(id: string): Promise<boolean> {
    const sql = `DELETE FROM evidence WHERE id = ?`;
    const result = this.db.prepare(sql).run(id);
    return result.changes > 0;
  }

  /**
   * Count evidence matching filter
   */
  async count(
    filter: Omit<EvidenceRepositoryFilter, "limit" | "offset"> = {},
  ): Promise<number> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filter.caseId) {
      conditions.push("case_id = ?");
      params.push(filter.caseId);
    }
    if (filter.organizationId) {
      conditions.push("organization_id = ?");
      params.push(filter.organizationId);
    }
    if (filter.isDeleted !== undefined) {
      conditions.push("is_deleted = ?");
      params.push(filter.isDeleted ? 1 : 0);
    } else {
      conditions.push("is_deleted = 0");
    }

    let sql = "SELECT COUNT(*) as count FROM evidence";
    if (conditions.length > 0) {
      sql += ` WHERE ${conditions.join(" AND ")}`;
    }

    const result = this.db.prepare(sql).get(...params) as { count: number };
    return result.count;
  }

  /**
   * Find evidence by case ID
   */
  async findByCaseId(caseId: string, limit?: number): Promise<Evidence[]> {
    return this.findAll({ caseId, limit });
  }

  /**
   * Link evidence to hypothesis
   */
  async linkToHypothesis(
    evidenceId: string,
    hypothesisId: string,
  ): Promise<boolean> {
    const evidence = await this.findById(evidenceId);
    if (!evidence) return false;

    if (!evidence.linkedHypotheses.includes(hypothesisId)) {
      evidence.linkedHypotheses.push(hypothesisId);
      await this.update(evidenceId, {
        linkedHypotheses: evidence.linkedHypotheses,
      });
    }
    return true;
  }

  /**
   * Unlink evidence from hypothesis
   */
  async unlinkFromHypothesis(
    evidenceId: string,
    hypothesisId: string,
  ): Promise<boolean> {
    const evidence = await this.findById(evidenceId);
    if (!evidence) return false;

    const index = evidence.linkedHypotheses.indexOf(hypothesisId);
    if (index > -1) {
      evidence.linkedHypotheses.splice(index, 1);
      await this.update(evidenceId, {
        linkedHypotheses: evidence.linkedHypotheses,
      });
    }
    return true;
  }
}

export default EvidenceRepository;
