/**
 * Confidence Service
 *
 * Calculates and manages confidence scores for hypotheses
 * based on linked evidence and ACH analysis.
 */

import { Injectable, NotFoundException } from "@nestjs/common";
import Database from "better-sqlite3";
import { randomUUID } from "crypto";
import {
  ACHConsistencyRating,
  EvidenceRelationType,
  achRatingToScore,
} from "../entities/hypothesis-evidence.entity";
import { HypothesisStatus } from "../entities/hypothesis.entity";

/**
 * Confidence calculation factors
 */
export interface ConfidenceFactor {
  name: string;
  weight: number;
  score: number;
  notes: string | null;
}

/**
 * Confidence assessment result
 */
export interface ConfidenceAssessment {
  hypothesisId: string;
  calculatedConfidence: number;
  factors: ConfidenceFactor[];
  supportingEvidenceCount: number;
  contradictingEvidenceCount: number;
  neutralEvidenceCount: number;
  weightedEvidenceScore: number;
  reliabilityAdjustedScore: number;
  recommendation: string;
  assessedAt: Date;
}

/**
 * Confidence history entry
 */
export interface ConfidenceHistoryEntry {
  id: string;
  hypothesisId: string;
  confidence: number;
  calculationMethod: "MANUAL" | "EVIDENCE_BASED" | "ACH_WEIGHTED";
  factors: ConfidenceFactor[];
  assessedBy: string;
  assessedAt: Date;
  notes: string | null;
}

/**
 * SQL table for confidence history
 */
export const CONFIDENCE_HISTORY_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS confidence_history (
  id TEXT PRIMARY KEY NOT NULL,
  hypothesis_id TEXT NOT NULL,
  confidence INTEGER NOT NULL CHECK (confidence >= 0 AND confidence <= 100),
  calculation_method TEXT NOT NULL CHECK (calculation_method IN ('MANUAL', 'EVIDENCE_BASED', 'ACH_WEIGHTED')),
  factors TEXT NOT NULL DEFAULT '[]',
  assessed_by TEXT NOT NULL,
  assessed_at TEXT NOT NULL DEFAULT (datetime('now')),
  notes TEXT,
  FOREIGN KEY (hypothesis_id) REFERENCES hypotheses(id) ON DELETE CASCADE,
  FOREIGN KEY (assessed_by) REFERENCES users(id) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_confidence_history_hypothesis_id ON confidence_history(hypothesis_id);
CREATE INDEX IF NOT EXISTS idx_confidence_history_assessed_at ON confidence_history(assessed_at);
`;

@Injectable()
export class ConfidenceService {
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

    this.db.exec(CONFIDENCE_HISTORY_TABLE_SQL);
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
   * Calculate confidence score for a hypothesis based on evidence
   */
  async calculateConfidence(
    hypothesisId: string,
  ): Promise<ConfidenceAssessment> {
    const hypothesisStmt = this.db.prepare(
      "SELECT * FROM hypotheses WHERE id = ?",
    );
    const hypothesis = hypothesisStmt.get(hypothesisId) as
      | Record<string, unknown>
      | undefined;

    if (!hypothesis) {
      throw new NotFoundException(
        `Hypothesis with ID ${hypothesisId} not found`,
      );
    }

    const linksStmt = this.db.prepare(`
      SELECT he.*, e.reliability
      FROM hypothesis_evidence he
      LEFT JOIN evidence e ON e.id = he.evidence_id
      WHERE he.hypothesis_id = ?
    `);
    const links = linksStmt.all(hypothesisId) as Array<Record<string, unknown>>;

    const factors: ConfidenceFactor[] = [];
    let supportingCount = 0;
    let contradictingCount = 0;
    let neutralCount = 0;
    let totalWeightedScore = 0;
    let totalWeight = 0;
    let reliabilityAdjustedScore = 0;
    let reliabilityTotalWeight = 0;

    for (const link of links) {
      const relationType = link["relation_type"] as EvidenceRelationType;
      const achRating = link["ach_rating"] as ACHConsistencyRating;
      const weight = (link["weight"] as number) ?? 1;
      const strength = (link["strength"] as number) ?? 0.5;
      const reliability = (link["reliability"] as number) ?? 0.5;

      if (relationType === EvidenceRelationType.SUPPORTS) {
        supportingCount++;
      } else if (relationType === EvidenceRelationType.CONTRADICTS) {
        contradictingCount++;
      } else {
        neutralCount++;
      }

      const achScore = achRatingToScore(achRating);
      totalWeightedScore += achScore * weight * strength;
      totalWeight += weight;

      reliabilityAdjustedScore += achScore * weight * strength * reliability;
      reliabilityTotalWeight += weight * reliability;
    }

    const evidenceBalanceFactor: ConfidenceFactor = {
      name: "Evidence Balance",
      weight: 0.3,
      score: this.calculateEvidenceBalanceScore(
        supportingCount,
        contradictingCount,
        neutralCount,
      ),
      notes: `Supporting: ${supportingCount}, Contradicting: ${contradictingCount}, Neutral: ${neutralCount}`,
    };
    factors.push(evidenceBalanceFactor);

    const normalizedWeightedScore =
      totalWeight > 0 ? totalWeightedScore / totalWeight : 0;
    const achConsistencyFactor: ConfidenceFactor = {
      name: "ACH Consistency",
      weight: 0.4,
      score: (normalizedWeightedScore + 1) / 2,
      notes: `Weighted ACH score: ${normalizedWeightedScore.toFixed(3)}`,
    };
    factors.push(achConsistencyFactor);

    const normalizedReliabilityScore =
      reliabilityTotalWeight > 0
        ? reliabilityAdjustedScore / reliabilityTotalWeight
        : 0;
    const reliabilityFactor: ConfidenceFactor = {
      name: "Evidence Reliability",
      weight: 0.2,
      score: (normalizedReliabilityScore + 1) / 2,
      notes: `Reliability-adjusted score: ${normalizedReliabilityScore.toFixed(3)}`,
    };
    factors.push(reliabilityFactor);

    const evidenceVolumeFactor: ConfidenceFactor = {
      name: "Evidence Volume",
      weight: 0.1,
      score: Math.min(1, links.length / 10),
      notes: `${links.length} evidence items linked`,
    };
    factors.push(evidenceVolumeFactor);

    let calculatedConfidence = 0;
    for (const factor of factors) {
      calculatedConfidence += factor.score * factor.weight;
    }
    calculatedConfidence = Math.round(calculatedConfidence * 100);
    calculatedConfidence = Math.max(0, Math.min(100, calculatedConfidence));

    const recommendation = this.generateRecommendation(
      calculatedConfidence,
      supportingCount,
      contradictingCount,
      links.length,
    );

    return {
      hypothesisId,
      calculatedConfidence,
      factors,
      supportingEvidenceCount: supportingCount,
      contradictingEvidenceCount: contradictingCount,
      neutralEvidenceCount: neutralCount,
      weightedEvidenceScore:
        totalWeight > 0 ? totalWeightedScore / totalWeight : 0,
      reliabilityAdjustedScore:
        reliabilityTotalWeight > 0
          ? reliabilityAdjustedScore / reliabilityTotalWeight
          : 0,
      recommendation,
      assessedAt: new Date(),
    };
  }

  /**
   * Calculate evidence balance score
   */
  private calculateEvidenceBalanceScore(
    supporting: number,
    contradicting: number,
    neutral: number,
  ): number {
    const total = supporting + contradicting + neutral;
    if (total === 0) return 0.5;

    const supportRatio = supporting / total;
    const contradictRatio = contradicting / total;

    return Math.max(0, Math.min(1, supportRatio - contradictRatio + 0.5));
  }

  /**
   * Generate recommendation based on confidence assessment
   */
  private generateRecommendation(
    confidence: number,
    supporting: number,
    contradicting: number,
    total: number,
  ): string {
    if (total === 0) {
      return "Insufficient evidence. Link relevant evidence to evaluate this hypothesis.";
    }

    if (confidence >= 80) {
      return "High confidence. Consider marking as SUPPORTED if investigation supports this conclusion.";
    }

    if (confidence >= 60) {
      return "Moderate confidence. Continue gathering evidence to strengthen or refute.";
    }

    if (confidence >= 40) {
      return "Low confidence. Evidence is inconclusive. Review ACH ratings and seek additional evidence.";
    }

    if (contradicting > supporting) {
      return "Evidence predominantly contradicts this hypothesis. Consider marking as WEAKENED or REFUTED.";
    }

    return "Very low confidence. This hypothesis may need revision or refutation.";
  }

  /**
   * Record a confidence assessment in history
   */
  async recordConfidenceHistory(
    hypothesisId: string,
    confidence: number,
    method: "MANUAL" | "EVIDENCE_BASED" | "ACH_WEIGHTED",
    assessedBy: string,
    factors: ConfidenceFactor[] = [],
    notes: string | null = null,
  ): Promise<ConfidenceHistoryEntry> {
    const id = randomUUID();
    const now = new Date();

    const stmt = this.db.prepare(`
      INSERT INTO confidence_history (id, hypothesis_id, confidence, calculation_method, factors, assessed_by, assessed_at, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(
      id,
      hypothesisId,
      confidence,
      method,
      JSON.stringify(factors),
      assessedBy,
      now.toISOString(),
      notes,
    );

    return {
      id,
      hypothesisId,
      confidence,
      calculationMethod: method,
      factors,
      assessedBy,
      assessedAt: now,
      notes,
    };
  }

  /**
   * Get confidence history for a hypothesis
   */
  async getConfidenceHistory(
    hypothesisId: string,
  ): Promise<ConfidenceHistoryEntry[]> {
    const stmt = this.db.prepare(`
      SELECT * FROM confidence_history
      WHERE hypothesis_id = ?
      ORDER BY assessed_at DESC
    `);
    const rows = stmt.all(hypothesisId) as Array<Record<string, unknown>>;

    return rows.map((row) => ({
      id: row["id"] as string,
      hypothesisId: row["hypothesis_id"] as string,
      confidence: row["confidence"] as number,
      calculationMethod: row["calculation_method"] as
        | "MANUAL"
        | "EVIDENCE_BASED"
        | "ACH_WEIGHTED",
      factors: row["factors"] ? JSON.parse(row["factors"] as string) : [],
      assessedBy: row["assessed_by"] as string,
      assessedAt: new Date(row["assessed_at"] as string),
      notes: row["notes"] as string | null,
    }));
  }

  /**
   * Update hypothesis confidence and record in history
   */
  async updateHypothesisConfidence(
    hypothesisId: string,
    assessedBy: string,
    manualOverride?: number,
  ): Promise<{ confidence: number; assessment: ConfidenceAssessment }> {
    const assessment = await this.calculateConfidence(hypothesisId);

    const confidence = manualOverride ?? assessment.calculatedConfidence;
    const method: "MANUAL" | "EVIDENCE_BASED" =
      manualOverride !== undefined ? "MANUAL" : "EVIDENCE_BASED";

    const updateStmt = this.db.prepare(`
      UPDATE hypotheses SET confidence = ?, updated_at = ?, updated_by = ?
      WHERE id = ?
    `);
    updateStmt.run(
      confidence,
      new Date().toISOString(),
      assessedBy,
      hypothesisId,
    );

    await this.recordConfidenceHistory(
      hypothesisId,
      confidence,
      method,
      assessedBy,
      assessment.factors,
      assessment.recommendation,
    );

    return { confidence, assessment };
  }

  /**
   * Suggest status based on confidence and evidence
   */
  suggestStatus(assessment: ConfidenceAssessment): HypothesisStatus {
    const {
      calculatedConfidence,
      supportingEvidenceCount,
      contradictingEvidenceCount,
      neutralEvidenceCount,
    } = assessment;
    const total =
      supportingEvidenceCount +
      contradictingEvidenceCount +
      neutralEvidenceCount;

    if (total === 0) {
      return HypothesisStatus.PROPOSED;
    }

    if (total < 3) {
      return HypothesisStatus.UNDER_EVALUATION;
    }

    if (
      calculatedConfidence >= 75 &&
      supportingEvidenceCount > contradictingEvidenceCount * 2
    ) {
      return HypothesisStatus.SUPPORTED;
    }

    if (
      calculatedConfidence <= 25 &&
      contradictingEvidenceCount > supportingEvidenceCount * 2
    ) {
      return HypothesisStatus.REFUTED;
    }

    if (
      calculatedConfidence <= 40 &&
      contradictingEvidenceCount > supportingEvidenceCount
    ) {
      return HypothesisStatus.WEAKENED;
    }

    if (calculatedConfidence >= 40 && calculatedConfidence <= 60) {
      return HypothesisStatus.INCONCLUSIVE;
    }

    return HypothesisStatus.UNDER_EVALUATION;
  }

  /**
   * Batch calculate confidence for all hypotheses in a case
   */
  async calculateCaseConfidence(
    caseId: string,
  ): Promise<Map<string, ConfidenceAssessment>> {
    const hypothesesStmt = this.db.prepare(
      "SELECT id FROM hypotheses WHERE case_id = ? AND is_archived = 0",
    );
    const hypotheses = hypothesesStmt.all(caseId) as Array<{ id: string }>;

    const results = new Map<string, ConfidenceAssessment>();

    for (const hypothesis of hypotheses) {
      const assessment = await this.calculateConfidence(hypothesis.id);
      results.set(hypothesis.id, assessment);
    }

    return results;
  }

  /**
   * Get confidence trends for a hypothesis
   */
  async getConfidenceTrends(
    hypothesisId: string,
    days: number = 30,
  ): Promise<
    Array<{
      date: string;
      confidence: number;
      method: string;
    }>
  > {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    const stmt = this.db.prepare(`
      SELECT date(assessed_at) as date, confidence, calculation_method
      FROM confidence_history
      WHERE hypothesis_id = ? AND assessed_at >= ?
      ORDER BY assessed_at ASC
    `);
    const rows = stmt.all(hypothesisId, cutoffDate.toISOString()) as Array<{
      date: string;
      confidence: number;
      calculation_method: string;
    }>;

    return rows.map((row) => ({
      date: row.date,
      confidence: row.confidence,
      method: row.calculation_method,
    }));
  }

  /**
   * Get the database instance for testing
   */
  getDatabase(): Database.Database {
    return this.db;
  }
}
