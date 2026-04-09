/**
 * Credibility Service
 *
 * Scores source credibility based on multiple factors including
 * reputation, corroboration, recency, and bias indicators.
 */

import { z } from "zod";

/**
 * Credibility factor schema
 */
export const CredibilityFactorSchema = z.object({
  factor: z.string(),
  score: z.number().min(0).max(100),
  weight: z.number().min(0).max(1),
  weightedScore: z.number().min(0).max(100),
  explanation: z.string(),
  indicators: z.array(z.string()).default([]),
});

export type CredibilityFactor = z.infer<typeof CredibilityFactorSchema>;

/**
 * Bias indicator schema
 */
export const BiasIndicatorSchema = z.object({
  type: z.enum([
    "POLITICAL",
    "COMMERCIAL",
    "IDEOLOGICAL",
    "PERSONAL",
    "INSTITUTIONAL",
  ]),
  severity: z.enum(["LOW", "MEDIUM", "HIGH"]),
  description: z.string(),
  evidence: z.array(z.string()).default([]),
});

export type BiasIndicator = z.infer<typeof BiasIndicatorSchema>;

/**
 * Corroboration evidence schema
 */
export const CorroborationSchema = z.object({
  sourceId: z.string(),
  sourceName: z.string(),
  agreementLevel: z.enum(["FULL", "PARTIAL", "CONTRADICTS"]),
  confidence: z.number().min(0).max(1),
  evidenceId: z.string().uuid().optional(),
});

export type Corroboration = z.infer<typeof CorroborationSchema>;

/**
 * Credibility assessment result schema
 */
export const CredibilityAssessmentSchema = z.object({
  overallScore: z.number().min(0).max(100),
  grade: z.enum(["A", "B", "C", "D", "F"]),
  factors: z.array(CredibilityFactorSchema),
  biasIndicators: z.array(BiasIndicatorSchema),
  corroborations: z.array(CorroborationSchema),
  sourceId: z.string().optional(),
  sourceName: z.string(),
  sourceType: z.string(),
  assessedAt: z.string().datetime(),
  validUntil: z.string().datetime().optional(),
  notes: z.string().optional(),
});

export type CredibilityAssessment = z.infer<typeof CredibilityAssessmentSchema>;

/**
 * Source reputation schema
 */
export const SourceReputationSchema = z.object({
  sourceId: z.string(),
  sourceName: z.string(),
  sourceType: z.enum([
    "NEWS",
    "ACADEMIC",
    "GOVERNMENT",
    "CORPORATE",
    "SOCIAL",
    "INDIVIDUAL",
    "ANONYMOUS",
    "OTHER",
  ]),
  baseReputationScore: z.number().min(0).max(100),
  historicalAccuracy: z.number().min(0).max(1).optional(),
  retractionRate: z.number().min(0).max(1).optional(),
  citationCount: z.number().int().nonnegative().optional(),
  verifiedStatus: z.boolean().default(false),
  domainExpertise: z.array(z.string()).default([]),
  knownBiases: z.array(BiasIndicatorSchema).default([]),
  lastUpdated: z.string().datetime(),
});

export type SourceReputation = z.infer<typeof SourceReputationSchema>;

/**
 * Credibility history entry schema
 */
export const CredibilityHistoryEntrySchema = z.object({
  assessmentId: z.string().uuid(),
  score: z.number().min(0).max(100),
  grade: z.enum(["A", "B", "C", "D", "F"]),
  assessedAt: z.string().datetime(),
  assessedBy: z.string().optional(),
  reason: z.string().optional(),
});

export type CredibilityHistoryEntry = z.infer<
  typeof CredibilityHistoryEntrySchema
>;

/**
 * Credibility configuration schema
 */
export const CredibilityConfigSchema = z.object({
  factorWeights: z
    .object({
      reputation: z.number().min(0).max(1).default(0.3),
      corroboration: z.number().min(0).max(1).default(0.25),
      recency: z.number().min(0).max(1).default(0.15),
      bias: z.number().min(0).max(1).default(0.15),
      specificity: z.number().min(0).max(1).default(0.1),
      transparency: z.number().min(0).max(1).default(0.05),
    })
    .default({
      reputation: 0.3,
      corroboration: 0.25,
      recency: 0.15,
      bias: 0.15,
      specificity: 0.1,
      transparency: 0.05,
    }),
  recencyDecayDays: z.number().int().positive().default(365),
  minCorroborationsForBonus: z.number().int().positive().default(2),
  gradeThresholds: z
    .object({
      A: z.number().min(0).max(100).default(85),
      B: z.number().min(0).max(100).default(70),
      C: z.number().min(0).max(100).default(55),
      D: z.number().min(0).max(100).default(40),
    })
    .default({ A: 85, B: 70, C: 55, D: 40 }),
});

export type CredibilityConfig = z.infer<typeof CredibilityConfigSchema>;

/**
 * Source reputation repository interface
 */
export interface SourceReputationRepository {
  findBySourceId(sourceId: string): Promise<SourceReputation | null>;
  findByName(name: string): Promise<SourceReputation[]>;
  upsert(reputation: SourceReputation): Promise<SourceReputation>;
  updateScore(sourceId: string, newScore: number): Promise<void>;
}

/**
 * Credibility history repository interface
 */
export interface CredibilityHistoryRepository {
  save(sourceId: string, entry: CredibilityHistoryEntry): Promise<void>;
  getHistory(
    sourceId: string,
    limit?: number,
  ): Promise<CredibilityHistoryEntry[]>;
  getAverageScore(sourceId: string, days?: number): Promise<number>;
}

/**
 * Credibility Service Error
 */
export class CredibilityServiceError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "CredibilityServiceError";
  }
}

/**
 * Default reputation scores by source type
 */
const DEFAULT_REPUTATION_SCORES: Record<string, number> = {
  ACADEMIC: 80,
  GOVERNMENT: 70,
  NEWS: 60,
  CORPORATE: 50,
  SOCIAL: 40,
  INDIVIDUAL: 35,
  ANONYMOUS: 20,
  OTHER: 30,
};

/**
 * Credibility Service
 *
 * Comprehensive source credibility scoring with multi-factor analysis,
 * bias detection, and historical tracking.
 */
export class CredibilityService {
  private readonly config: CredibilityConfig;
  private reputationRepository: SourceReputationRepository | null = null;
  private historyRepository: CredibilityHistoryRepository | null = null;

  constructor(config?: Partial<CredibilityConfig>) {
    this.config = CredibilityConfigSchema.parse(config || {});
  }

  /**
   * Set repositories
   */
  setRepositories(
    reputationRepo: SourceReputationRepository,
    historyRepo: CredibilityHistoryRepository,
  ): void {
    this.reputationRepository = reputationRepo;
    this.historyRepository = historyRepo;
  }

  /**
   * Assess credibility of a source
   */
  async assessCredibility(
    sourceName: string,
    sourceType: string,
    options?: {
      sourceId?: string;
      publishedAt?: string;
      content?: string;
      corroborations?: Corroboration[];
      knownBiases?: BiasIndicator[];
    },
  ): Promise<CredibilityAssessment> {
    const factors: CredibilityFactor[] = [];
    const biasIndicators: BiasIndicator[] = options?.knownBiases || [];
    const corroborations: Corroboration[] = options?.corroborations || [];

    // Get or create source reputation
    let reputation = await this.getSourceReputation(sourceName, sourceType);

    // Factor 1: Reputation
    const reputationFactor = this.calculateReputationFactor(reputation);
    factors.push(reputationFactor);

    // Factor 2: Corroboration
    const corroborationFactor =
      this.calculateCorroborationFactor(corroborations);
    factors.push(corroborationFactor);

    // Factor 3: Recency
    const recencyFactor = this.calculateRecencyFactor(options?.publishedAt);
    factors.push(recencyFactor);

    // Factor 4: Bias
    const biasFactor = this.calculateBiasFactor(
      biasIndicators,
      reputation.knownBiases,
    );
    factors.push(biasFactor);

    // Factor 5: Specificity (based on content if available)
    const specificityFactor = this.calculateSpecificityFactor(options?.content);
    factors.push(specificityFactor);

    // Factor 6: Transparency
    const transparencyFactor = this.calculateTransparencyFactor(reputation);
    factors.push(transparencyFactor);

    // Calculate overall score
    const overallScore = factors.reduce((sum, f) => sum + f.weightedScore, 0);
    const grade = this.scoreToGrade(overallScore);

    const assessment: CredibilityAssessment = {
      overallScore: Math.round(overallScore * 100) / 100,
      grade,
      factors,
      biasIndicators: [...biasIndicators, ...reputation.knownBiases],
      corroborations,
      sourceId: options?.sourceId || reputation.sourceId,
      sourceName,
      sourceType,
      assessedAt: new Date().toISOString(),
      validUntil: this.calculateValidUntil(),
    };

    // Save to history if repository available
    if (this.historyRepository && options?.sourceId) {
      await this.historyRepository.save(options.sourceId, {
        assessmentId: crypto.randomUUID(),
        score: assessment.overallScore,
        grade,
        assessedAt: assessment.assessedAt,
      });
    }

    return assessment;
  }

  /**
   * Get or create source reputation
   */
  private async getSourceReputation(
    sourceName: string,
    sourceType: string,
  ): Promise<SourceReputation> {
    if (this.reputationRepository) {
      const existing = await this.reputationRepository.findByName(sourceName);
      if (existing.length > 0) {
        return existing[0];
      }
    }

    // Create default reputation
    return {
      sourceId: crypto.randomUUID(),
      sourceName,
      sourceType: sourceType as SourceReputation["sourceType"],
      baseReputationScore:
        DEFAULT_REPUTATION_SCORES[sourceType] ||
        DEFAULT_REPUTATION_SCORES.OTHER,
      verifiedStatus: false,
      domainExpertise: [],
      knownBiases: [],
      lastUpdated: new Date().toISOString(),
    };
  }

  /**
   * Calculate reputation factor
   */
  private calculateReputationFactor(
    reputation: SourceReputation,
  ): CredibilityFactor {
    const weight = this.config.factorWeights.reputation;
    let score = reputation.baseReputationScore;
    const indicators: string[] = [];

    // Adjust for historical accuracy
    if (reputation.historicalAccuracy !== undefined) {
      const accuracyBonus = (reputation.historicalAccuracy - 0.5) * 20;
      score += accuracyBonus;
      indicators.push(
        `Historical accuracy: ${(reputation.historicalAccuracy * 100).toFixed(1)}%`,
      );
    }

    // Adjust for retraction rate
    if (reputation.retractionRate !== undefined) {
      const retractionPenalty = reputation.retractionRate * 30;
      score -= retractionPenalty;
      indicators.push(
        `Retraction rate: ${(reputation.retractionRate * 100).toFixed(1)}%`,
      );
    }

    // Bonus for verified status
    if (reputation.verifiedStatus) {
      score += 10;
      indicators.push("Verified source");
    }

    // Ensure score is within bounds
    score = Math.max(0, Math.min(100, score));

    return {
      factor: "REPUTATION",
      score,
      weight,
      weightedScore: score * weight,
      explanation: `Source reputation based on type (${reputation.sourceType}), historical performance, and verification status.`,
      indicators,
    };
  }

  /**
   * Calculate corroboration factor
   */
  private calculateCorroborationFactor(
    corroborations: Corroboration[],
  ): CredibilityFactor {
    const weight = this.config.factorWeights.corroboration;
    const indicators: string[] = [];

    if (corroborations.length === 0) {
      return {
        factor: "CORROBORATION",
        score: 50,
        weight,
        weightedScore: 50 * weight,
        explanation: "No corroborating sources identified.",
        indicators: ["No corroboration data available"],
      };
    }

    let score = 50; // Base score

    // Count agreement types
    const fullAgreements = corroborations.filter(
      (c) => c.agreementLevel === "FULL",
    );
    const partialAgreements = corroborations.filter(
      (c) => c.agreementLevel === "PARTIAL",
    );
    const contradictions = corroborations.filter(
      (c) => c.agreementLevel === "CONTRADICTS",
    );

    // Full agreements boost score
    score += fullAgreements.length * 15;
    if (fullAgreements.length > 0) {
      indicators.push(`${fullAgreements.length} fully corroborating source(s)`);
    }

    // Partial agreements moderate boost
    score += partialAgreements.length * 8;
    if (partialAgreements.length > 0) {
      indicators.push(
        `${partialAgreements.length} partially corroborating source(s)`,
      );
    }

    // Contradictions reduce score
    score -= contradictions.length * 12;
    if (contradictions.length > 0) {
      indicators.push(`${contradictions.length} contradicting source(s)`);
    }

    // Bonus for meeting minimum corroborations
    if (fullAgreements.length >= this.config.minCorroborationsForBonus) {
      score += 10;
      indicators.push(
        `Meets minimum corroboration threshold (${this.config.minCorroborationsForBonus})`,
      );
    }

    // Weight by confidence of corroborating sources
    const avgConfidence =
      corroborations.reduce((sum, c) => sum + c.confidence, 0) /
      corroborations.length;
    score = score * (0.7 + avgConfidence * 0.3);

    score = Math.max(0, Math.min(100, score));

    return {
      factor: "CORROBORATION",
      score,
      weight,
      weightedScore: score * weight,
      explanation: `Based on ${corroborations.length} corroborating source(s) with varying agreement levels.`,
      indicators,
    };
  }

  /**
   * Calculate recency factor
   */
  private calculateRecencyFactor(publishedAt?: string): CredibilityFactor {
    const weight = this.config.factorWeights.recency;
    const indicators: string[] = [];

    if (!publishedAt) {
      return {
        factor: "RECENCY",
        score: 60,
        weight,
        weightedScore: 60 * weight,
        explanation: "Publication date unknown; moderate recency assumed.",
        indicators: ["Publication date not specified"],
      };
    }

    const published = new Date(publishedAt);
    const now = new Date();
    const daysSincePublished = Math.floor(
      (now.getTime() - published.getTime()) / (1000 * 60 * 60 * 24),
    );

    indicators.push(`Published ${daysSincePublished} day(s) ago`);

    // Calculate decay
    const decayRate = 1 / this.config.recencyDecayDays;
    let score = 100 * Math.exp(-decayRate * daysSincePublished);

    // Floor at 30 for very old but still potentially valid sources
    score = Math.max(30, score);

    return {
      factor: "RECENCY",
      score,
      weight,
      weightedScore: score * weight,
      explanation: `Information freshness based on ${daysSincePublished} days since publication.`,
      indicators,
    };
  }

  /**
   * Calculate bias factor
   */
  private calculateBiasFactor(
    contentBiases: BiasIndicator[],
    sourceBiases: BiasIndicator[],
  ): CredibilityFactor {
    const weight = this.config.factorWeights.bias;
    const allBiases = [...contentBiases, ...sourceBiases];
    const indicators: string[] = [];

    if (allBiases.length === 0) {
      return {
        factor: "BIAS",
        score: 85,
        weight,
        weightedScore: 85 * weight,
        explanation: "No significant bias indicators detected.",
        indicators: ["No detected biases"],
      };
    }

    let score = 85; // Start high

    // Penalties by severity
    const severityPenalties = { LOW: 5, MEDIUM: 12, HIGH: 22 };

    for (const bias of allBiases) {
      score -= severityPenalties[bias.severity];
      indicators.push(
        `${bias.type} bias (${bias.severity}): ${bias.description}`,
      );
    }

    score = Math.max(0, score);

    return {
      factor: "BIAS",
      score,
      weight,
      weightedScore: score * weight,
      explanation: `${allBiases.length} bias indicator(s) detected affecting objectivity.`,
      indicators,
    };
  }

  /**
   * Calculate specificity factor
   */
  private calculateSpecificityFactor(content?: string): CredibilityFactor {
    const weight = this.config.factorWeights.specificity;
    const indicators: string[] = [];

    if (!content) {
      return {
        factor: "SPECIFICITY",
        score: 50,
        weight,
        weightedScore: 50 * weight,
        explanation: "Content not available for specificity analysis.",
        indicators: ["No content provided"],
      };
    }

    let score = 50;

    // Check for specific indicators
    const datePattern =
      /\d{1,2}[-/]\d{1,2}[-/]\d{2,4}|\d{4}[-/]\d{1,2}[-/]\d{1,2}/g;
    const numberPattern = /\$?\d+([,.]\d+)?%?/g;
    const namePattern = /[A-Z][a-z]+\s[A-Z][a-z]+/g;
    const quotePattern = /"[^"]+"/g;

    const dates = content.match(datePattern) || [];
    const numbers = content.match(numberPattern) || [];
    const names = content.match(namePattern) || [];
    const quotes = content.match(quotePattern) || [];

    if (dates.length > 0) {
      score += 10;
      indicators.push(`Contains ${dates.length} date reference(s)`);
    }

    if (numbers.length > 0) {
      score += Math.min(15, numbers.length * 3);
      indicators.push(`Contains ${numbers.length} numerical value(s)`);
    }

    if (names.length > 0) {
      score += Math.min(10, names.length * 2);
      indicators.push(`Contains ${names.length} named reference(s)`);
    }

    if (quotes.length > 0) {
      score += Math.min(10, quotes.length * 5);
      indicators.push(`Contains ${quotes.length} direct quote(s)`);
    }

    score = Math.min(100, score);

    return {
      factor: "SPECIFICITY",
      score,
      weight,
      weightedScore: score * weight,
      explanation:
        "Assessment of specific details, dates, names, and verifiable facts.",
      indicators,
    };
  }

  /**
   * Calculate transparency factor
   */
  private calculateTransparencyFactor(
    reputation: SourceReputation,
  ): CredibilityFactor {
    const weight = this.config.factorWeights.transparency;
    const indicators: string[] = [];
    let score = 50;

    // Verified status
    if (reputation.verifiedStatus) {
      score += 20;
      indicators.push("Source identity verified");
    }

    // Domain expertise declared
    if (reputation.domainExpertise.length > 0) {
      score += 15;
      indicators.push(
        `Domain expertise: ${reputation.domainExpertise.join(", ")}`,
      );
    }

    // Source type transparency
    const transparentTypes = ["ACADEMIC", "GOVERNMENT"];
    if (transparentTypes.includes(reputation.sourceType)) {
      score += 10;
      indicators.push("Inherently transparent source type");
    }

    // Anonymous sources penalized
    if (reputation.sourceType === "ANONYMOUS") {
      score -= 30;
      indicators.push("Anonymous source - limited transparency");
    }

    score = Math.max(0, Math.min(100, score));

    return {
      factor: "TRANSPARENCY",
      score,
      weight,
      weightedScore: score * weight,
      explanation:
        "Level of source transparency, accountability, and disclosure.",
      indicators,
    };
  }

  /**
   * Convert score to letter grade
   */
  private scoreToGrade(score: number): "A" | "B" | "C" | "D" | "F" {
    const { gradeThresholds } = this.config;

    if (score >= gradeThresholds.A) return "A";
    if (score >= gradeThresholds.B) return "B";
    if (score >= gradeThresholds.C) return "C";
    if (score >= gradeThresholds.D) return "D";
    return "F";
  }

  /**
   * Calculate assessment validity period
   */
  private calculateValidUntil(): string {
    const validDays = 30; // Default 30 day validity
    const validUntil = new Date();
    validUntil.setDate(validUntil.getDate() + validDays);
    return validUntil.toISOString();
  }

  /**
   * Get credibility history for a source
   */
  async getCredibilityHistory(
    sourceId: string,
    limit: number = 10,
  ): Promise<CredibilityHistoryEntry[]> {
    if (!this.historyRepository) {
      return [];
    }
    return this.historyRepository.getHistory(sourceId, limit);
  }

  /**
   * Get average credibility score over time
   */
  async getAverageCredibility(
    sourceId: string,
    days: number = 90,
  ): Promise<number> {
    if (!this.historyRepository) {
      return 50; // Default when no history
    }
    return this.historyRepository.getAverageScore(sourceId, days);
  }

  /**
   * Update source reputation based on feedback
   */
  async updateReputation(
    sourceId: string,
    adjustment: {
      accuracyFeedback?: boolean;
      retractionReported?: boolean;
      biasReported?: BiasIndicator;
    },
  ): Promise<void> {
    if (!this.reputationRepository) {
      throw new CredibilityServiceError(
        "Reputation repository not configured",
        "REPOSITORY_NOT_SET",
      );
    }

    const reputation = await this.reputationRepository.findBySourceId(sourceId);
    if (!reputation) {
      throw new CredibilityServiceError(
        `Source not found: ${sourceId}`,
        "SOURCE_NOT_FOUND",
        { sourceId },
      );
    }

    let scoreAdjustment = 0;

    if (adjustment.accuracyFeedback !== undefined) {
      scoreAdjustment += adjustment.accuracyFeedback ? 2 : -3;
    }

    if (adjustment.retractionReported) {
      scoreAdjustment -= 10;
      reputation.retractionRate = (reputation.retractionRate || 0) + 0.01;
    }

    if (adjustment.biasReported) {
      reputation.knownBiases.push(adjustment.biasReported);
      scoreAdjustment -=
        adjustment.biasReported.severity === "HIGH"
          ? 8
          : adjustment.biasReported.severity === "MEDIUM"
            ? 5
            : 2;
    }

    const newScore = Math.max(
      0,
      Math.min(100, reputation.baseReputationScore + scoreAdjustment),
    );
    await this.reputationRepository.updateScore(sourceId, newScore);
  }

  /**
   * Compare credibility of multiple sources
   */
  compareCredibility(
    assessments: CredibilityAssessment[],
  ): Array<{ sourceName: string; score: number; grade: string; rank: number }> {
    const sorted = [...assessments].sort(
      (a, b) => b.overallScore - a.overallScore,
    );

    return sorted.map((a, index) => ({
      sourceName: a.sourceName,
      score: a.overallScore,
      grade: a.grade,
      rank: index + 1,
    }));
  }

  /**
   * Get aggregate credibility stats
   */
  getCredibilityStats(assessments: CredibilityAssessment[]): {
    averageScore: number;
    gradeDistribution: Record<string, number>;
    topFactors: string[];
    commonBiases: string[];
  } {
    if (assessments.length === 0) {
      return {
        averageScore: 0,
        gradeDistribution: { A: 0, B: 0, C: 0, D: 0, F: 0 },
        topFactors: [],
        commonBiases: [],
      };
    }

    const avgScore =
      assessments.reduce((sum, a) => sum + a.overallScore, 0) /
      assessments.length;

    const gradeDistribution: Record<string, number> = {
      A: 0,
      B: 0,
      C: 0,
      D: 0,
      F: 0,
    };
    for (const assessment of assessments) {
      gradeDistribution[assessment.grade]++;
    }

    // Find top contributing factors
    const factorScores = new Map<string, number>();
    for (const assessment of assessments) {
      for (const factor of assessment.factors) {
        const current = factorScores.get(factor.factor) || 0;
        factorScores.set(factor.factor, current + factor.weightedScore);
      }
    }
    const topFactors = [...factorScores.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([factor]) => factor);

    // Find common biases
    const biasCounts = new Map<string, number>();
    for (const assessment of assessments) {
      for (const bias of assessment.biasIndicators) {
        const key = `${bias.type}:${bias.severity}`;
        biasCounts.set(key, (biasCounts.get(key) || 0) + 1);
      }
    }
    const commonBiases = [...biasCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([bias]) => bias);

    return {
      averageScore: Math.round(avgScore * 100) / 100,
      gradeDistribution,
      topFactors,
      commonBiases,
    };
  }
}

// Export singleton instance with default configuration
export const credibilityService = new CredibilityService();
