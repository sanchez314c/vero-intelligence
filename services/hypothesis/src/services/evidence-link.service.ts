/**
 * Evidence Link Service
 *
 * Manages relationships between hypotheses and evidence items,
 * including ACH ratings and relationship metadata.
 */

import {
  Injectable,
  NotFoundException,
  ConflictException,
} from "@nestjs/common";
import Database from "better-sqlite3";
import { randomUUID } from "crypto";
import {
  HypothesisEvidence,
  HYPOTHESIS_EVIDENCE_TABLE_SQL,
  mapRowToHypothesisEvidence,
  mapHypothesisEvidenceToRow,
  ACHConsistencyRating,
  EvidenceRelationType,
} from "../entities/hypothesis-evidence.entity";
import {
  LinkEvidenceDto,
  UpdateEvidenceLinkDto,
  BulkLinkEvidenceDto,
  UpdateACHRatingDto,
  BulkUpdateACHRatingsDto,
} from "../dto/link-evidence.dto";

/**
 * Query options for listing evidence links
 */
export interface EvidenceLinkQueryOptions {
  hypothesisId?: string;
  evidenceId?: string;
  relationType?: EvidenceRelationType | EvidenceRelationType[];
  achRating?: ACHConsistencyRating | ACHConsistencyRating[];
  linkedBy?: string;
  limit?: number;
  offset?: number;
}

/**
 * Evidence with link metadata
 */
export interface EvidenceWithLink {
  link: HypothesisEvidence;
  evidence: {
    id: string;
    title: string;
    type: string;
    reliability: number;
  };
}

@Injectable()
export class EvidenceLinkService {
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

    this.db.exec(HYPOTHESIS_EVIDENCE_TABLE_SQL);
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
   * Link evidence to a hypothesis
   */
  async linkEvidence(
    hypothesisId: string,
    dto: LinkEvidenceDto,
  ): Promise<HypothesisEvidence> {
    const existingStmt = this.db.prepare(
      "SELECT id FROM hypothesis_evidence WHERE hypothesis_id = ? AND evidence_id = ?",
    );
    const existing = existingStmt.get(hypothesisId, dto.evidenceId);

    if (existing) {
      throw new ConflictException(
        `Evidence ${dto.evidenceId} is already linked to hypothesis ${hypothesisId}`,
      );
    }

    const id = randomUUID();
    const now = new Date();

    const link: HypothesisEvidence = {
      id,
      hypothesisId,
      evidenceId: dto.evidenceId,
      relationType: dto.relationType ?? EvidenceRelationType.REQUIRES_ANALYSIS,
      achRating: dto.achRating ?? ACHConsistencyRating.NEUTRAL,
      strength: dto.strength ?? 0.5,
      weight: dto.weight ?? 1,
      reasoning: dto.reasoning ?? null,
      notes: dto.notes ?? null,
      linkedBy: dto.linkedBy,
      linkedAt: now,
      updatedBy: null,
      updatedAt: now,
    };

    const row = mapHypothesisEvidenceToRow(link);
    const columns = Object.keys(row);
    const placeholders = columns.map(() => "?").join(", ");
    const values = columns.map((col) => row[col]);

    const stmt = this.db.prepare(
      `INSERT INTO hypothesis_evidence (${columns.join(", ")}) VALUES (${placeholders})`,
    );
    stmt.run(...values);

    return link;
  }

  /**
   * Bulk link evidence to a hypothesis
   */
  async bulkLinkEvidence(
    dto: BulkLinkEvidenceDto,
  ): Promise<HypothesisEvidence[]> {
    const results: HypothesisEvidence[] = [];

    const transaction = this.db.transaction(() => {
      for (const linkData of dto.links) {
        const existingStmt = this.db.prepare(
          "SELECT id FROM hypothesis_evidence WHERE hypothesis_id = ? AND evidence_id = ?",
        );
        const existing = existingStmt.get(
          dto.hypothesisId,
          linkData.evidenceId,
        );

        if (existing) {
          continue;
        }

        const id = randomUUID();
        const now = new Date();

        const link: HypothesisEvidence = {
          id,
          hypothesisId: dto.hypothesisId,
          evidenceId: linkData.evidenceId,
          relationType:
            linkData.relationType ?? EvidenceRelationType.REQUIRES_ANALYSIS,
          achRating: linkData.achRating ?? ACHConsistencyRating.NEUTRAL,
          strength: linkData.strength ?? 0.5,
          weight: linkData.weight ?? 1,
          reasoning: linkData.reasoning ?? null,
          notes: linkData.notes ?? null,
          linkedBy: dto.linkedBy,
          linkedAt: now,
          updatedBy: null,
          updatedAt: now,
        };

        const row = mapHypothesisEvidenceToRow(link);
        const columns = Object.keys(row);
        const placeholders = columns.map(() => "?").join(", ");
        const values = columns.map((col) => row[col]);

        const stmt = this.db.prepare(
          `INSERT INTO hypothesis_evidence (${columns.join(", ")}) VALUES (${placeholders})`,
        );
        stmt.run(...values);

        results.push(link);
      }
    });

    transaction();
    return results;
  }

  /**
   * Update an evidence link
   */
  async updateLink(
    hypothesisId: string,
    evidenceId: string,
    dto: UpdateEvidenceLinkDto,
  ): Promise<HypothesisEvidence> {
    const existing = await this.findLink(hypothesisId, evidenceId);
    if (!existing) {
      throw new NotFoundException(
        `Link between hypothesis ${hypothesisId} and evidence ${evidenceId} not found`,
      );
    }

    const now = new Date();
    const updates: Partial<HypothesisEvidence> = {
      updatedAt: now,
      updatedBy: dto.updatedBy,
    };

    if (dto.relationType !== undefined) {
      updates.relationType = dto.relationType;
    }

    if (dto.achRating !== undefined) {
      updates.achRating = dto.achRating;
    }

    if (dto.strength !== undefined) {
      updates.strength = dto.strength;
    }

    if (dto.weight !== undefined) {
      updates.weight = dto.weight;
    }

    if (dto.reasoning !== undefined) {
      updates.reasoning = dto.reasoning;
    }

    if (dto.notes !== undefined) {
      updates.notes = dto.notes;
    }

    const row = mapHypothesisEvidenceToRow(updates);
    const setClauses = Object.keys(row).map((col) => `${col} = ?`);
    const values = Object.keys(row).map((col) => row[col]);

    const stmt = this.db.prepare(
      `UPDATE hypothesis_evidence SET ${setClauses.join(", ")} WHERE hypothesis_id = ? AND evidence_id = ?`,
    );
    stmt.run(...values, hypothesisId, evidenceId);

    return { ...existing, ...updates } as HypothesisEvidence;
  }

  /**
   * Update ACH rating for a link
   */
  async updateACHRating(dto: UpdateACHRatingDto): Promise<HypothesisEvidence> {
    const existing = await this.findLink(dto.hypothesisId, dto.evidenceId);
    if (!existing) {
      throw new NotFoundException(
        `Link between hypothesis ${dto.hypothesisId} and evidence ${dto.evidenceId} not found`,
      );
    }

    const now = new Date();
    const stmt = this.db.prepare(`
      UPDATE hypothesis_evidence
      SET ach_rating = ?, weight = COALESCE(?, weight), notes = COALESCE(?, notes), updated_by = ?, updated_at = ?
      WHERE hypothesis_id = ? AND evidence_id = ?
    `);
    stmt.run(
      dto.achRating,
      dto.weight ?? null,
      dto.notes ?? null,
      dto.updatedBy,
      now.toISOString(),
      dto.hypothesisId,
      dto.evidenceId,
    );

    return {
      ...existing,
      achRating: dto.achRating,
      weight: dto.weight ?? existing.weight,
      notes: dto.notes ?? existing.notes,
      updatedBy: dto.updatedBy,
      updatedAt: now,
    };
  }

  /**
   * Bulk update ACH ratings
   */
  async bulkUpdateACHRatings(dto: BulkUpdateACHRatingsDto): Promise<number> {
    let updatedCount = 0;

    const transaction = this.db.transaction(() => {
      const now = new Date();
      for (const rating of dto.ratings) {
        const stmt = this.db.prepare(`
          UPDATE hypothesis_evidence
          SET ach_rating = ?, weight = COALESCE(?, weight), notes = COALESCE(?, notes), updated_by = ?, updated_at = ?
          WHERE hypothesis_id = ? AND evidence_id = ?
        `);
        const result = stmt.run(
          rating.achRating,
          rating.weight ?? null,
          rating.notes ?? null,
          dto.updatedBy,
          now.toISOString(),
          rating.hypothesisId,
          rating.evidenceId,
        );

        if (result.changes > 0) {
          updatedCount++;
        }
      }
    });

    transaction();
    return updatedCount;
  }

  /**
   * Unlink evidence from a hypothesis
   */
  async unlinkEvidence(
    hypothesisId: string,
    evidenceId: string,
  ): Promise<boolean> {
    const stmt = this.db.prepare(
      "DELETE FROM hypothesis_evidence WHERE hypothesis_id = ? AND evidence_id = ?",
    );
    const result = stmt.run(hypothesisId, evidenceId);
    return result.changes > 0;
  }

  /**
   * Find a specific link
   */
  async findLink(
    hypothesisId: string,
    evidenceId: string,
  ): Promise<HypothesisEvidence | null> {
    const stmt = this.db.prepare(
      "SELECT * FROM hypothesis_evidence WHERE hypothesis_id = ? AND evidence_id = ?",
    );
    const row = stmt.get(hypothesisId, evidenceId) as
      | Record<string, unknown>
      | undefined;

    if (!row) return null;

    return mapRowToHypothesisEvidence(row);
  }

  /**
   * Find all links for a hypothesis
   */
  async findByHypothesis(hypothesisId: string): Promise<HypothesisEvidence[]> {
    const stmt = this.db.prepare(
      "SELECT * FROM hypothesis_evidence WHERE hypothesis_id = ? ORDER BY linked_at DESC",
    );
    const rows = stmt.all(hypothesisId) as Record<string, unknown>[];

    return rows.map(mapRowToHypothesisEvidence);
  }

  /**
   * Find all links for an evidence item
   */
  async findByEvidence(evidenceId: string): Promise<HypothesisEvidence[]> {
    const stmt = this.db.prepare(
      "SELECT * FROM hypothesis_evidence WHERE evidence_id = ? ORDER BY linked_at DESC",
    );
    const rows = stmt.all(evidenceId) as Record<string, unknown>[];

    return rows.map(mapRowToHypothesisEvidence);
  }

  /**
   * Find links with filtering
   */
  async findMany(
    options: EvidenceLinkQueryOptions = {},
  ): Promise<HypothesisEvidence[]> {
    const {
      hypothesisId,
      evidenceId,
      relationType,
      achRating,
      linkedBy,
      limit = 100,
      offset = 0,
    } = options;

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (hypothesisId) {
      conditions.push("hypothesis_id = ?");
      params.push(hypothesisId);
    }

    if (evidenceId) {
      conditions.push("evidence_id = ?");
      params.push(evidenceId);
    }

    if (relationType) {
      if (Array.isArray(relationType)) {
        conditions.push(
          `relation_type IN (${relationType.map(() => "?").join(", ")})`,
        );
        params.push(...relationType);
      } else {
        conditions.push("relation_type = ?");
        params.push(relationType);
      }
    }

    if (achRating) {
      if (Array.isArray(achRating)) {
        conditions.push(
          `ach_rating IN (${achRating.map(() => "?").join(", ")})`,
        );
        params.push(...achRating);
      } else {
        conditions.push("ach_rating = ?");
        params.push(achRating);
      }
    }

    if (linkedBy) {
      conditions.push("linked_by = ?");
      params.push(linkedBy);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const stmt = this.db.prepare(
      `SELECT * FROM hypothesis_evidence ${whereClause} ORDER BY linked_at DESC LIMIT ? OFFSET ?`,
    );
    const rows = stmt.all(...params, limit, offset) as Record<
      string,
      unknown
    >[];

    return rows.map(mapRowToHypothesisEvidence);
  }

  /**
   * Get evidence counts by relation type for a hypothesis
   */
  async getRelationCounts(
    hypothesisId: string,
  ): Promise<Record<EvidenceRelationType, number>> {
    const stmt = this.db.prepare(`
      SELECT relation_type, COUNT(*) as count
      FROM hypothesis_evidence
      WHERE hypothesis_id = ?
      GROUP BY relation_type
    `);
    const rows = stmt.all(hypothesisId) as Array<{
      relation_type: EvidenceRelationType;
      count: number;
    }>;

    const counts: Record<EvidenceRelationType, number> = {
      [EvidenceRelationType.SUPPORTS]: 0,
      [EvidenceRelationType.CONTRADICTS]: 0,
      [EvidenceRelationType.NEUTRAL]: 0,
      [EvidenceRelationType.REQUIRES_ANALYSIS]: 0,
    };

    for (const row of rows) {
      counts[row.relation_type] = row.count;
    }

    return counts;
  }

  /**
   * Get ACH rating counts for a hypothesis
   */
  async getACHRatingCounts(
    hypothesisId: string,
  ): Promise<Record<ACHConsistencyRating, number>> {
    const stmt = this.db.prepare(`
      SELECT ach_rating, COUNT(*) as count
      FROM hypothesis_evidence
      WHERE hypothesis_id = ?
      GROUP BY ach_rating
    `);
    const rows = stmt.all(hypothesisId) as Array<{
      ach_rating: ACHConsistencyRating;
      count: number;
    }>;

    const counts: Record<ACHConsistencyRating, number> = {
      [ACHConsistencyRating.CONSISTENT]: 0,
      [ACHConsistencyRating.INCONSISTENT]: 0,
      [ACHConsistencyRating.NEUTRAL]: 0,
      [ACHConsistencyRating.NOT_APPLICABLE]: 0,
    };

    for (const row of rows) {
      counts[row.ach_rating] = row.count;
    }

    return counts;
  }

  /**
   * Delete all links for a hypothesis
   */
  async deleteAllForHypothesis(hypothesisId: string): Promise<number> {
    const stmt = this.db.prepare(
      "DELETE FROM hypothesis_evidence WHERE hypothesis_id = ?",
    );
    const result = stmt.run(hypothesisId);
    return result.changes;
  }

  /**
   * Delete all links for an evidence item
   */
  async deleteAllForEvidence(evidenceId: string): Promise<number> {
    const stmt = this.db.prepare(
      "DELETE FROM hypothesis_evidence WHERE evidence_id = ?",
    );
    const result = stmt.run(evidenceId);
    return result.changes;
  }

  /**
   * Get the database instance for testing
   */
  getDatabase(): Database.Database {
    return this.db;
  }
}
