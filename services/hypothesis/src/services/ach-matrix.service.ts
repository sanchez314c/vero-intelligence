/**
 * ACH Matrix Service
 *
 * Analysis of Competing Hypotheses (ACH) matrix generation,
 * scoring, and comparison operations.
 */

import { Injectable, NotFoundException } from "@nestjs/common";
import Database from "better-sqlite3";
import {
  ACHConsistencyRating,
  ACHMatrix,
  ACHMatrixCell,
  achRatingToScore,
} from "../entities/hypothesis-evidence.entity";
import { HypothesisStatus } from "../entities/hypothesis.entity";
import {
  ACHMatrixResponseDto,
  ACHComparisonResultDto,
  ACHSensitivityResultDto,
  GenerateACHMatrixDto,
  ACHComparisonDto,
  ACHSensitivityAnalysisDto,
} from "../dto/ach-matrix.dto";

/**
 * Internal hypothesis summary for matrix
 */
interface HypothesisSummary {
  id: string;
  statement: string;
  status: HypothesisStatus;
  confidence: number;
}

/**
 * Internal evidence summary for matrix
 */
interface EvidenceSummary {
  id: string;
  title: string;
  type: string;
  reliability: number;
}

@Injectable()
export class ACHMatrixService {
  private db: Database.Database;

  constructor() {
    this.db = new Database(":memory:");
  }

  /**
   * Set external database instance
   */
  setDatabase(db: Database.Database): void {
    this.db = db;
  }

  /**
   * Generate ACH matrix for a case
   */
  async generateMatrix(
    dto: GenerateACHMatrixDto,
  ): Promise<ACHMatrixResponseDto> {
    const hypotheses = await this.getHypotheses(
      dto.caseId,
      dto.hypothesisIds,
      dto.includeArchived ?? false,
    );

    if (hypotheses.length === 0) {
      throw new NotFoundException(`No hypotheses found for case ${dto.caseId}`);
    }

    const evidence = await this.getEvidence(dto.caseId, dto.evidenceIds);

    const cells = await this.getCells(
      hypotheses.map((h) => h.id),
      evidence.map((e) => e.id),
    );

    const scores: Record<string, number> = {};
    const hypothesisSummaries: ACHMatrixResponseDto["hypotheses"] = [];

    for (const hypothesis of hypotheses) {
      const {
        score,
        consistentCount,
        inconsistentCount,
        neutralCount,
        notApplicableCount,
      } = this.calculateHypothesisScore(hypothesis.id, cells, evidence);

      scores[hypothesis.id] = score;

      hypothesisSummaries.push({
        id: hypothesis.id,
        statement: hypothesis.statement,
        status: hypothesis.status,
        confidence: hypothesis.confidence,
        weightedScore: score,
        consistentCount,
        inconsistentCount,
        neutralCount,
        notApplicableCount,
      });
    }

    hypothesisSummaries.sort((a, b) => b.weightedScore - a.weightedScore);

    const rankings = hypothesisSummaries.map((h, index) => ({
      hypothesisId: h.id,
      rank: index + 1,
      score: h.weightedScore,
      recommendation: this.generateRankingRecommendation(
        h,
        index + 1,
        hypothesisSummaries.length,
      ),
    }));

    const diagnosticEvidence = this.calculateDiagnosticity(
      cells,
      hypotheses,
      evidence,
    );

    const evidenceSummaries: ACHMatrixResponseDto["evidence"] = evidence.map(
      (e) => ({
        id: e.id,
        title: e.title,
        type: e.type,
        reliability: e.reliability,
        diagnosticity:
          diagnosticEvidence.find((d) => d.evidenceId === e.id)
            ?.diagnosticity ?? 0,
      }),
    );

    return {
      caseId: dto.caseId,
      hypotheses: hypothesisSummaries,
      evidence: evidenceSummaries,
      cells: cells.map((c) => ({
        hypothesisId: c.hypothesisId,
        evidenceId: c.evidenceId,
        rating: c.rating,
        weight: c.weight,
        notes: c.notes,
      })),
      scores,
      rankings,
      diagnosticEvidence,
      generatedAt: new Date(),
      generatedBy: dto.generatedBy,
    };
  }

  /**
   * Compare multiple hypotheses
   */
  async compareHypotheses(
    dto: ACHComparisonDto,
  ): Promise<ACHComparisonResultDto> {
    const hypotheses = await this.getHypothesesByIds(dto.hypothesisIds);

    if (hypotheses.length < 2) {
      throw new NotFoundException(
        "At least 2 valid hypotheses required for comparison",
      );
    }

    const evidenceStmt = this.db.prepare(`
      SELECT DISTINCT e.id, e.title, e.type, e.reliability
      FROM evidence e
      JOIN hypothesis_evidence he ON e.id = he.evidence_id
      WHERE he.hypothesis_id IN (${dto.hypothesisIds.map(() => "?").join(", ")})
    `);
    const evidence = evidenceStmt.all(
      ...dto.hypothesisIds,
    ) as EvidenceSummary[];

    const cells = await this.getCells(
      dto.hypothesisIds,
      evidence.map((e) => e.id),
    );

    const comparisonMatrix: ACHComparisonResultDto["comparisonMatrix"] = [];

    for (let i = 0; i < hypotheses.length; i++) {
      for (let j = i + 1; j < hypotheses.length; j++) {
        const hA = hypotheses[i];
        const hB = hypotheses[j];

        const comparison = this.compareTwo(hA.id, hB.id, cells, evidence);
        comparisonMatrix.push({
          hypothesisAId: hA.id,
          hypothesisBId: hB.id,
          differentiatingEvidence: comparison.differentiatingEvidence,
          agreementScore: comparison.agreementScore,
          recommendation: comparison.recommendation,
        });
      }
    }

    const scores = new Map<string, number>();
    for (const hypothesis of hypotheses) {
      const { score } = this.calculateHypothesisScore(
        hypothesis.id,
        cells,
        evidence,
      );
      scores.set(hypothesis.id, score);
    }

    const sortedHypotheses = [...hypotheses].sort(
      (a, b) => (scores.get(b.id) ?? 0) - (scores.get(a.id) ?? 0),
    );

    const mostLikely = sortedHypotheses[0];
    const leastLikely = sortedHypotheses[sortedHypotheses.length - 1];

    const hypothesisSummaries: ACHComparisonResultDto["hypotheses"] =
      hypotheses.map((h) => {
        const {
          score,
          consistentCount,
          inconsistentCount,
          neutralCount,
          notApplicableCount,
        } = this.calculateHypothesisScore(h.id, cells, evidence);
        return {
          id: h.id,
          statement: h.statement,
          status: h.status,
          confidence: h.confidence,
          weightedScore: score,
          consistentCount,
          inconsistentCount,
          neutralCount,
          notApplicableCount,
        };
      });

    return {
      caseId: dto.caseId,
      hypotheses: hypothesisSummaries,
      comparisonMatrix,
      mostLikely: {
        hypothesisId: mostLikely.id,
        confidence: (scores.get(mostLikely.id) ?? 0.5 + 0.5) / 2,
        reasoning: `Highest weighted consistency score among compared hypotheses.`,
      },
      leastLikely: {
        hypothesisId: leastLikely.id,
        confidence: Math.max(0, 0.5 - (scores.get(leastLikely.id) ?? 0) / 2),
        reasoning: `Lowest weighted consistency score among compared hypotheses.`,
      },
      generatedAt: new Date(),
      generatedBy: dto.generatedBy,
    };
  }

  /**
   * Perform sensitivity analysis for a hypothesis
   */
  async sensitivityAnalysis(
    dto: ACHSensitivityAnalysisDto,
  ): Promise<ACHSensitivityResultDto> {
    const hypothesisStmt = this.db.prepare(
      "SELECT * FROM hypotheses WHERE id = ?",
    );
    const hypothesis = hypothesisStmt.get(dto.hypothesisId) as
      | HypothesisSummary
      | undefined;

    if (!hypothesis) {
      throw new NotFoundException(`Hypothesis ${dto.hypothesisId} not found`);
    }

    const linksStmt = this.db.prepare(`
      SELECT he.*, e.title, e.reliability
      FROM hypothesis_evidence he
      JOIN evidence e ON e.id = he.evidence_id
      WHERE he.hypothesis_id = ?
    `);
    const links = linksStmt.all(dto.hypothesisId) as Array<
      Record<string, unknown>
    >;

    const baselineScore = this.calculateSingleScore(links);

    const sensitiveEvidence: ACHSensitivityResultDto["sensitiveEvidence"] = [];

    for (const link of links) {
      const evidenceId = link["evidence_id"] as string;
      const currentRating = link["ach_rating"] as ACHConsistencyRating;
      const currentWeight = link["weight"] as number;

      const linksWithoutThis = links.filter(
        (l) => l["evidence_id"] !== evidenceId,
      );
      const scoreWithoutThis = this.calculateSingleScore(linksWithoutThis);
      const impactIfRemoved = Math.abs(baselineScore - scoreWithoutThis);

      const flippedRating = this.flipRating(currentRating);
      const linksWithFlipped = links.map((l) => {
        if (l["evidence_id"] === evidenceId) {
          return { ...l, ach_rating: flippedRating };
        }
        return l;
      });
      const scoreWithFlipped = this.calculateSingleScore(linksWithFlipped);
      const impactIfFlipped = Math.abs(baselineScore - scoreWithFlipped);

      const maxImpact = Math.max(impactIfRemoved, impactIfFlipped);
      let sensitivity: "HIGH" | "MEDIUM" | "LOW" = "LOW";
      if (maxImpact > 0.3) {
        sensitivity = "HIGH";
      } else if (maxImpact > 0.15) {
        sensitivity = "MEDIUM";
      }

      sensitiveEvidence.push({
        evidenceId,
        currentRating,
        currentWeight,
        impactIfRemoved,
        impactIfFlipped,
        sensitivity,
      });
    }

    sensitiveEvidence.sort((a, b) => {
      const aMax = Math.max(a.impactIfRemoved, a.impactIfFlipped);
      const bMax = Math.max(b.impactIfRemoved, b.impactIfFlipped);
      return bMax - aMax;
    });

    const highSensitivityCount = sensitiveEvidence.filter(
      (e) => e.sensitivity === "HIGH",
    ).length;
    const robustness =
      links.length > 0 ? 1 - highSensitivityCount / links.length : 1;

    const recommendations: string[] = [];
    if (highSensitivityCount > 0) {
      recommendations.push(
        `${highSensitivityCount} evidence item(s) have high impact on this hypothesis. Review these carefully.`,
      );
    }
    if (robustness < 0.5) {
      recommendations.push(
        "This hypothesis has low robustness. Consider gathering more diverse evidence.",
      );
    }
    if (links.length < 3) {
      recommendations.push(
        "Limited evidence linked. Add more evidence for a robust assessment.",
      );
    }
    if (recommendations.length === 0) {
      recommendations.push(
        "Hypothesis assessment appears robust with current evidence.",
      );
    }

    return {
      hypothesisId: dto.hypothesisId,
      baselineScore,
      sensitiveEvidence,
      robustness,
      recommendations,
      generatedAt: new Date(),
      generatedBy: dto.generatedBy,
    };
  }

  /**
   * Get full ACH matrix for a single hypothesis
   */
  async getHypothesisACH(hypothesisId: string): Promise<{
    hypothesisId: string;
    cells: ACHMatrixCell[];
    score: number;
    summary: {
      consistent: number;
      inconsistent: number;
      neutral: number;
      notApplicable: number;
    };
  }> {
    const linksStmt = this.db.prepare(`
      SELECT he.*, e.reliability
      FROM hypothesis_evidence he
      LEFT JOIN evidence e ON e.id = he.evidence_id
      WHERE he.hypothesis_id = ?
    `);
    const links = linksStmt.all(hypothesisId) as Array<Record<string, unknown>>;

    const cells: ACHMatrixCell[] = links.map((link) => ({
      hypothesisId: link["hypothesis_id"] as string,
      evidenceId: link["evidence_id"] as string,
      rating: link["ach_rating"] as ACHConsistencyRating,
      weight: link["weight"] as number,
      notes: link["notes"] as string | null,
    }));

    let consistent = 0;
    let inconsistent = 0;
    let neutral = 0;
    let notApplicable = 0;

    for (const link of links) {
      const rating = link["ach_rating"] as ACHConsistencyRating;
      switch (rating) {
        case ACHConsistencyRating.CONSISTENT:
          consistent++;
          break;
        case ACHConsistencyRating.INCONSISTENT:
          inconsistent++;
          break;
        case ACHConsistencyRating.NEUTRAL:
          neutral++;
          break;
        case ACHConsistencyRating.NOT_APPLICABLE:
          notApplicable++;
          break;
      }
    }

    const score = this.calculateSingleScore(links);

    return {
      hypothesisId,
      cells,
      score,
      summary: {
        consistent,
        inconsistent,
        neutral,
        notApplicable,
      },
    };
  }

  /**
   * Get hypotheses for a case
   */
  private async getHypotheses(
    caseId: string,
    hypothesisIds?: string[],
    includeArchived: boolean = false,
  ): Promise<HypothesisSummary[]> {
    let query =
      "SELECT id, statement, status, confidence FROM hypotheses WHERE case_id = ?";
    const params: unknown[] = [caseId];

    if (!includeArchived) {
      query += " AND is_archived = 0";
    }

    if (hypothesisIds && hypothesisIds.length > 0) {
      query += ` AND id IN (${hypothesisIds.map(() => "?").join(", ")})`;
      params.push(...hypothesisIds);
    }

    const stmt = this.db.prepare(query);
    return stmt.all(...params) as HypothesisSummary[];
  }

  /**
   * Get hypotheses by IDs
   */
  private async getHypothesesByIds(
    hypothesisIds: string[],
  ): Promise<HypothesisSummary[]> {
    const query = `SELECT id, statement, status, confidence FROM hypotheses WHERE id IN (${hypothesisIds.map(() => "?").join(", ")})`;
    const stmt = this.db.prepare(query);
    return stmt.all(...hypothesisIds) as HypothesisSummary[];
  }

  /**
   * Get evidence for a case
   */
  private async getEvidence(
    caseId: string,
    evidenceIds?: string[],
  ): Promise<EvidenceSummary[]> {
    let query =
      "SELECT id, title, type, COALESCE(reliability, 0.5) as reliability FROM evidence WHERE case_id = ?";
    const params: unknown[] = [caseId];

    if (evidenceIds && evidenceIds.length > 0) {
      query += ` AND id IN (${evidenceIds.map(() => "?").join(", ")})`;
      params.push(...evidenceIds);
    }

    const stmt = this.db.prepare(query);
    return stmt.all(...params) as EvidenceSummary[];
  }

  /**
   * Get ACH cells for hypotheses and evidence
   */
  private async getCells(
    hypothesisIds: string[],
    evidenceIds: string[],
  ): Promise<ACHMatrixCell[]> {
    if (hypothesisIds.length === 0 || evidenceIds.length === 0) {
      return [];
    }

    const query = `
      SELECT hypothesis_id, evidence_id, ach_rating as rating, weight, notes
      FROM hypothesis_evidence
      WHERE hypothesis_id IN (${hypothesisIds.map(() => "?").join(", ")})
      AND evidence_id IN (${evidenceIds.map(() => "?").join(", ")})
    `;

    const stmt = this.db.prepare(query);
    const rows = stmt.all(...hypothesisIds, ...evidenceIds) as Array<{
      hypothesis_id: string;
      evidence_id: string;
      rating: ACHConsistencyRating;
      weight: number;
      notes: string | null;
    }>;

    return rows.map((row) => ({
      hypothesisId: row.hypothesis_id,
      evidenceId: row.evidence_id,
      rating: row.rating,
      weight: row.weight,
      notes: row.notes,
    }));
  }

  /**
   * Calculate weighted score for a hypothesis
   */
  private calculateHypothesisScore(
    hypothesisId: string,
    cells: ACHMatrixCell[],
    evidence: EvidenceSummary[],
  ): {
    score: number;
    consistentCount: number;
    inconsistentCount: number;
    neutralCount: number;
    notApplicableCount: number;
  } {
    const hypothesisCells = cells.filter(
      (c) => c.hypothesisId === hypothesisId,
    );

    let totalScore = 0;
    let totalWeight = 0;
    let consistentCount = 0;
    let inconsistentCount = 0;
    let neutralCount = 0;
    let notApplicableCount = 0;

    for (const cell of hypothesisCells) {
      const evidenceItem = evidence.find((e) => e.id === cell.evidenceId);
      const reliability = evidenceItem?.reliability ?? 0.5;
      const weight = cell.weight * reliability;

      const ratingScore = achRatingToScore(cell.rating);
      totalScore += ratingScore * weight;
      totalWeight += weight;

      switch (cell.rating) {
        case ACHConsistencyRating.CONSISTENT:
          consistentCount++;
          break;
        case ACHConsistencyRating.INCONSISTENT:
          inconsistentCount++;
          break;
        case ACHConsistencyRating.NEUTRAL:
          neutralCount++;
          break;
        case ACHConsistencyRating.NOT_APPLICABLE:
          notApplicableCount++;
          break;
      }
    }

    const score = totalWeight > 0 ? totalScore / totalWeight : 0;

    return {
      score,
      consistentCount,
      inconsistentCount,
      neutralCount,
      notApplicableCount,
    };
  }

  /**
   * Calculate score from links
   */
  private calculateSingleScore(links: Array<Record<string, unknown>>): number {
    let totalScore = 0;
    let totalWeight = 0;

    for (const link of links) {
      const rating = link["ach_rating"] as ACHConsistencyRating;
      const weight = (link["weight"] as number) ?? 1;
      const reliability = (link["reliability"] as number) ?? 0.5;

      const ratingScore = achRatingToScore(rating);
      const adjustedWeight = weight * reliability;

      totalScore += ratingScore * adjustedWeight;
      totalWeight += adjustedWeight;
    }

    return totalWeight > 0 ? totalScore / totalWeight : 0;
  }

  /**
   * Flip an ACH rating
   */
  private flipRating(rating: ACHConsistencyRating): ACHConsistencyRating {
    switch (rating) {
      case ACHConsistencyRating.CONSISTENT:
        return ACHConsistencyRating.INCONSISTENT;
      case ACHConsistencyRating.INCONSISTENT:
        return ACHConsistencyRating.CONSISTENT;
      default:
        return rating;
    }
  }

  /**
   * Compare two hypotheses
   */
  private compareTwo(
    hypothesisAId: string,
    hypothesisBId: string,
    cells: ACHMatrixCell[],
    evidence: EvidenceSummary[],
  ): {
    differentiatingEvidence: string[];
    agreementScore: number;
    recommendation: string;
  } {
    const cellsA = cells.filter((c) => c.hypothesisId === hypothesisAId);
    const cellsB = cells.filter((c) => c.hypothesisId === hypothesisBId);

    const cellMapA = new Map(cellsA.map((c) => [c.evidenceId, c]));
    const cellMapB = new Map(cellsB.map((c) => [c.evidenceId, c]));

    const differentiatingEvidence: string[] = [];
    let agreements = 0;
    let total = 0;

    for (const evidenceItem of evidence) {
      const cellA = cellMapA.get(evidenceItem.id);
      const cellB = cellMapB.get(evidenceItem.id);

      if (cellA && cellB) {
        total++;
        if (cellA.rating === cellB.rating) {
          agreements++;
        } else {
          const scoreA = achRatingToScore(cellA.rating);
          const scoreB = achRatingToScore(cellB.rating);
          if (Math.abs(scoreA - scoreB) >= 1) {
            differentiatingEvidence.push(evidenceItem.id);
          }
        }
      }
    }

    const agreementScore = total > 0 ? agreements / total : 0;

    let recommendation: string;
    if (agreementScore > 0.8) {
      recommendation =
        "Hypotheses are highly similar. Consider if they can be merged.";
    } else if (agreementScore < 0.3) {
      recommendation =
        "Hypotheses are highly differentiated. Focus on key differentiating evidence.";
    } else {
      recommendation =
        "Moderate agreement. Examine differentiating evidence to refine analysis.";
    }

    return {
      differentiatingEvidence,
      agreementScore,
      recommendation,
    };
  }

  /**
   * Calculate diagnosticity of evidence
   */
  private calculateDiagnosticity(
    cells: ACHMatrixCell[],
    hypotheses: HypothesisSummary[],
    evidence: EvidenceSummary[],
  ): Array<{ evidenceId: string; diagnosticity: number; description: string }> {
    const results: Array<{
      evidenceId: string;
      diagnosticity: number;
      description: string;
    }> = [];

    for (const evidenceItem of evidence) {
      const evidenceCells = cells.filter(
        (c) => c.evidenceId === evidenceItem.id,
      );

      if (evidenceCells.length < 2) {
        results.push({
          evidenceId: evidenceItem.id,
          diagnosticity: 0,
          description:
            "Insufficient hypothesis links to calculate diagnosticity.",
        });
        continue;
      }

      const scores = evidenceCells.map((c) => achRatingToScore(c.rating));
      const mean = scores.reduce((a, b) => a + b, 0) / scores.length;
      const variance =
        scores.reduce((sum, s) => sum + Math.pow(s - mean, 2), 0) /
        scores.length;
      const diagnosticity = Math.sqrt(variance);

      let description: string;
      if (diagnosticity > 0.7) {
        description =
          "Highly diagnostic - strongly differentiates between hypotheses.";
      } else if (diagnosticity > 0.3) {
        description = "Moderately diagnostic - provides some differentiation.";
      } else {
        description = "Low diagnosticity - affects most hypotheses similarly.";
      }

      results.push({
        evidenceId: evidenceItem.id,
        diagnosticity,
        description,
      });
    }

    results.sort((a, b) => b.diagnosticity - a.diagnosticity);

    return results;
  }

  /**
   * Generate ranking recommendation
   */
  private generateRankingRecommendation(
    hypothesis: ACHMatrixResponseDto["hypotheses"][0],
    rank: number,
    total: number,
  ): string {
    if (rank === 1 && hypothesis.weightedScore > 0.5) {
      return "Leading hypothesis with strong evidence consistency.";
    }

    if (rank === 1 && hypothesis.weightedScore <= 0.5) {
      return "Leading hypothesis but evidence is mixed. Investigate further.";
    }

    if (
      rank === total &&
      hypothesis.inconsistentCount > hypothesis.consistentCount
    ) {
      return "Lowest ranked. Consider refuting if investigation supports.";
    }

    if (hypothesis.inconsistentCount > hypothesis.consistentCount * 2) {
      return "Significant contradicting evidence. Review for potential refutation.";
    }

    return `Ranked ${rank} of ${total}. Continue evaluation.`;
  }

  /**
   * Get the database instance for testing
   */
  getDatabase(): Database.Database {
    return this.db;
  }
}
