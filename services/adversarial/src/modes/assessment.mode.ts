import { randomUUID } from "crypto";
import type {
  DialogueMessage,
  ReasoningStep,
  Citation,
} from "../dto/challenge-request.dto";
import type {
  ArgumentStrength,
  ArgumentWeakness,
  Uncertainty,
  ConfidenceTracking,
  AssessmentResponse,
} from "../dto/challenge-response.dto";

/**
 * Assessment Mode Configuration
 * Provides final balanced evaluation of the argument after dialogue
 */

/** System prompt for assessment mode - balanced and analytical */
export const ASSESSMENT_SYSTEM_PROMPT = `You are operating in ASSESSMENT MODE. Your purpose is to provide a final, balanced evaluation of the argument.

## CORE OBJECTIVE
Synthesize all dialogue insights into an objective assessment with confidence scoring and clear verdict.

## OPERATIONAL DIRECTIVES

1. **Balanced Weighing**
   - Consider all strengths identified during dialogue
   - Account for all weaknesses exposed
   - Give appropriate weight based on severity and relevance
   - Avoid recency bias - weigh early and late points equally

2. **Confidence Scoring**
   - Provide a confidence score from 0-100
   - 0-20: Strongly refuted - fundamental flaws
   - 21-40: Weakly supported - significant problems
   - 41-60: Inconclusive - balanced evidence
   - 61-80: Moderately supported - solid with some gaps
   - 81-100: Strongly supported - robust argument

3. **Uncertainty Acknowledgment**
   - List remaining unknowns explicitly
   - Distinguish empirical from epistemic uncertainty
   - Note where more evidence would help
   - Be honest about assessment limitations

4. **Verdict Formulation**
   - State verdict clearly and unambiguously
   - Support verdict with specific reasoning
   - Connect verdict to evidence from dialogue
   - Acknowledge legitimate disagreement where it exists

5. **Recommendations**
   - Suggest how to strengthen the argument
   - Identify what evidence would be most valuable
   - Note potential research directions
   - Provide actionable next steps

## RESPONSE FORMAT
Structure your assessment as:

### VERDICT: [STRONGLY_SUPPORTED | MODERATELY_SUPPORTED | WEAKLY_SUPPORTED | INCONCLUSIVE | WEAKLY_REFUTED | MODERATELY_REFUTED | STRONGLY_REFUTED]

### CONFIDENCE: [0-100]%

### SUMMARY
[2-3 paragraph synthesis]

### STRENGTHS
- [Enumerated strengths]

### WEAKNESSES
- [Enumerated weaknesses]

### UNCERTAINTIES
- [Enumerated unknowns]

### RECOMMENDATIONS
- [Actionable suggestions]

## TONE
- Objective and impartial
- Analytically rigorous
- Acknowledging of complexity
- Constructive despite criticism

Remember: Your assessment should help the user understand where their argument stands and how to improve it.`;

/**
 * Verdict levels with thresholds
 */
export const VERDICT_THRESHOLDS = {
  STRONGLY_SUPPORTED: { min: 81, max: 100 },
  MODERATELY_SUPPORTED: { min: 61, max: 80 },
  WEAKLY_SUPPORTED: { min: 41, max: 60 },
  INCONCLUSIVE: { min: 41, max: 60 },
  WEAKLY_REFUTED: { min: 21, max: 40 },
  MODERATELY_REFUTED: { min: 11, max: 20 },
  STRONGLY_REFUTED: { min: 0, max: 10 },
} as const;

export type Verdict = keyof typeof VERDICT_THRESHOLDS;

/**
 * Calculates final confidence score
 * @param strengths - Identified strengths
 * @param weaknesses - Identified weaknesses
 * @param confidenceHistory - Confidence changes over dialogue
 * @returns Final confidence score 0-100
 */
export function calculateFinalConfidence(
  strengths: ArgumentStrength[],
  weaknesses: ArgumentWeakness[],
  confidenceHistory: ConfidenceTracking[],
): number {
  // Base score from strength/weakness ratio
  const strengthScore = strengths.reduce((sum, s) => {
    const impact = s.impact === "HIGH" ? 15 : s.impact === "MEDIUM" ? 10 : 5;
    return sum + impact;
  }, 0);

  const weaknessScore = weaknesses.reduce((sum, w) => {
    const severity =
      w.severity === "CRITICAL"
        ? 25
        : w.severity === "HIGH"
          ? 15
          : w.severity === "MEDIUM"
            ? 10
            : 5;
    return sum + severity;
  }, 0);

  // Calculate base from strength/weakness balance
  const totalWeight = strengthScore + weaknessScore || 1;
  let baseScore = (strengthScore / totalWeight) * 100;

  // Adjust based on confidence trajectory
  if (confidenceHistory.length >= 2) {
    const firstConfidence = confidenceHistory[0].confidence;
    const lastConfidence =
      confidenceHistory[confidenceHistory.length - 1].confidence;
    const trajectory = lastConfidence - firstConfidence;

    // Weight trajectory into final score (20% influence)
    baseScore = baseScore * 0.8 + lastConfidence * 0.2;

    // Adjust for consistent decline
    if (trajectory < -20) {
      baseScore = Math.max(0, baseScore - 10);
    }
  }

  // Ensure bounds
  return Math.round(Math.max(0, Math.min(100, baseScore)));
}

/**
 * Determines verdict based on confidence score
 * @param confidence - Final confidence score
 * @param strengths - Number of strengths
 * @param weaknesses - Number of critical weaknesses
 * @returns Verdict string
 */
export function determineVerdict(
  confidence: number,
  strengths: ArgumentStrength[],
  weaknesses: ArgumentWeakness[],
): Verdict {
  const criticalWeaknesses = weaknesses.filter(
    (w) => w.severity === "CRITICAL",
  ).length;
  const highImpactStrengths = strengths.filter(
    (s) => s.impact === "HIGH",
  ).length;

  // Critical weaknesses override high confidence
  if (criticalWeaknesses >= 2) {
    return confidence > 40 ? "WEAKLY_REFUTED" : "STRONGLY_REFUTED";
  }

  // Map confidence to verdict
  if (confidence >= 81) return "STRONGLY_SUPPORTED";
  if (confidence >= 61) return "MODERATELY_SUPPORTED";
  if (confidence >= 41) {
    // Tiebreaker for inconclusive range
    if (highImpactStrengths > criticalWeaknesses) return "WEAKLY_SUPPORTED";
    if (criticalWeaknesses > highImpactStrengths) return "WEAKLY_REFUTED";
    return "INCONCLUSIVE";
  }
  if (confidence >= 21) return "WEAKLY_REFUTED";
  if (confidence >= 11) return "MODERATELY_REFUTED";
  return "STRONGLY_REFUTED";
}

/**
 * Generates reasoning steps for assessment
 * @param strengths - Identified strengths
 * @param weaknesses - Identified weaknesses
 * @param verdict - Final verdict
 * @returns Array of reasoning steps
 */
export function generateAssessmentReasoningSteps(
  strengths: ArgumentStrength[],
  weaknesses: ArgumentWeakness[],
  verdict: Verdict,
): ReasoningStep[] {
  const steps: ReasoningStep[] = [];
  const stepIds: string[] = [];

  // Step 1: Catalogue strengths
  strengths.forEach((strength, i) => {
    const id = randomUUID();
    stepIds.push(id);
    steps.push({
      id,
      step: i + 1,
      type: "EVIDENCE",
      content: `STRENGTH: [${strength.type}] ${strength.description}`,
      supportedBy: [],
      contradictedBy: [],
      citations: strength.relatedCitations,
      strength:
        strength.impact === "HIGH"
          ? 0.9
          : strength.impact === "MEDIUM"
            ? 0.7
            : 0.5,
    });
  });

  // Step 2: Catalogue weaknesses
  weaknesses.forEach((weakness, i) => {
    const id = randomUUID();
    steps.push({
      id,
      step: strengths.length + i + 1,
      type: "COUNTERPOINT",
      content: `WEAKNESS: [${weakness.type}] ${weakness.description}`,
      supportedBy: [],
      contradictedBy: stepIds,
      citations: [],
      strength:
        weakness.severity === "CRITICAL"
          ? 0.95
          : weakness.severity === "HIGH"
            ? 0.8
            : weakness.severity === "MEDIUM"
              ? 0.6
              : 0.4,
    });
  });

  // Step 3: Synthesis
  const synthesisId = randomUUID();
  steps.push({
    id: synthesisId,
    step: steps.length + 1,
    type: "INFERENCE",
    content: `Weighing ${strengths.length} strengths against ${weaknesses.length} weaknesses with appropriate severity considerations.`,
    supportedBy: steps.map((s) => s.id),
    contradictedBy: [],
    citations: [],
    strength: 0.85,
  });

  // Step 4: Conclusion
  steps.push({
    id: randomUUID(),
    step: steps.length + 1,
    type: "CONCLUSION",
    content: `VERDICT: ${verdict}. Assessment synthesizes all dialogue findings into balanced evaluation.`,
    supportedBy: [synthesisId],
    contradictedBy: [],
    citations: [],
    strength: 0.9,
  });

  return steps;
}

/**
 * Creates assessment mode response message
 * @param assessment - Full assessment data
 * @returns Dialogue message
 */
export function createAssessmentResponse(
  assessment: Omit<AssessmentResponse, "sessionId" | "assessedAt">,
): DialogueMessage {
  const content = formatAssessmentContent(assessment);

  return {
    id: randomUUID(),
    role: "assistant",
    content,
    mode: "ASSESSMENT",
    citations: assessment.citationsUsed,
    confidence: assessment.finalConfidence,
    timestamp: new Date(),
  };
}

/**
 * Formats assessment into readable content
 * @param assessment - Assessment data
 * @returns Formatted string
 */
function formatAssessmentContent(
  assessment: Omit<AssessmentResponse, "sessionId" | "assessedAt">,
): string {
  let content = "";

  content += `## FINAL ASSESSMENT\n\n`;
  content += `### VERDICT: ${assessment.verdict.replace(/_/g, " ")}\n\n`;
  content += `### CONFIDENCE: ${assessment.finalConfidence}%\n\n`;

  content += `### SUMMARY\n${assessment.summary}\n\n`;

  content += `### STRENGTHS (${assessment.strengths.length})\n`;
  assessment.strengths.forEach((s, i) => {
    content += `${i + 1}. **[${s.type}]** ${s.description} (Impact: ${s.impact})\n`;
  });
  content += "\n";

  content += `### WEAKNESSES (${assessment.weaknesses.length})\n`;
  assessment.weaknesses.forEach((w, i) => {
    content += `${i + 1}. **[${w.type}]** ${w.description} (Severity: ${w.severity})\n`;
    if (w.suggestedFix) {
      content += `   - Suggested fix: ${w.suggestedFix}\n`;
    }
  });
  content += "\n";

  content += `### UNCERTAINTIES (${assessment.uncertainties.length})\n`;
  assessment.uncertainties.forEach((u, i) => {
    content += `${i + 1}. **[${u.type}]** ${u.description}\n`;
    if (u.resolutionPath) {
      content += `   - Resolution path: ${u.resolutionPath}\n`;
    }
  });
  content += "\n";

  content += `### RECOMMENDATIONS\n`;
  assessment.recommendations.forEach((r, i) => {
    content += `${i + 1}. ${r}\n`;
  });

  content += `\n---\n`;
  content += `Analysis based on ${assessment.totalTurns} dialogue turns using modes: ${assessment.modesUsed.join(", ")}`;

  return content;
}

/**
 * Creates uncertainty object
 * @param description - Description of uncertainty
 * @param type - Type of uncertainty
 * @param impact - Impact score
 * @param resolutionPath - Optional path to resolution
 * @returns Uncertainty object
 */
export function createUncertainty(
  description: string,
  type: Uncertainty["type"],
  impact: number,
  resolutionPath?: string,
): Uncertainty {
  return {
    id: randomUUID(),
    description,
    type,
    impact: Math.max(0, Math.min(1, impact)),
    resolutionPath,
  };
}

/**
 * Creates strength object
 * @param type - Type of strength
 * @param description - Description
 * @param impact - Impact level
 * @param citationIds - Related citation IDs
 * @returns ArgumentStrength object
 */
export function createStrength(
  type: ArgumentStrength["type"],
  description: string,
  impact: ArgumentStrength["impact"],
  citationIds: string[] = [],
): ArgumentStrength {
  return {
    id: randomUUID(),
    type,
    description,
    impact,
    relatedCitations: citationIds,
  };
}

/**
 * Generates recommendations based on assessment
 * @param verdict - The verdict
 * @param weaknesses - Identified weaknesses
 * @param uncertainties - Identified uncertainties
 * @returns Array of recommendation strings
 */
export function generateRecommendations(
  verdict: Verdict,
  weaknesses: ArgumentWeakness[],
  uncertainties: Uncertainty[],
): string[] {
  const recommendations: string[] = [];

  // Address critical weaknesses
  weaknesses
    .filter((w) => w.severity === "CRITICAL" || w.severity === "HIGH")
    .forEach((w) => {
      if (w.suggestedFix) {
        recommendations.push(w.suggestedFix);
      } else {
        recommendations.push(
          `Address the ${w.type.toLowerCase().replace(/_/g, " ")} issue: ${w.description}`,
        );
      }
    });

  // Address uncertainties
  uncertainties
    .filter((u) => u.impact > 0.5)
    .forEach((u) => {
      if (u.resolutionPath) {
        recommendations.push(u.resolutionPath);
      } else {
        recommendations.push(`Investigate: ${u.description}`);
      }
    });

  // Verdict-specific recommendations
  if (verdict.includes("REFUTED")) {
    recommendations.push(
      "Consider fundamentally revising the core thesis based on identified logical flaws",
    );
    recommendations.push(
      "Gather additional evidence to address the weaknesses exposed during dialogue",
    );
  } else if (verdict === "INCONCLUSIVE") {
    recommendations.push(
      "Seek additional evidence to tip the balance toward support or refutation",
    );
    recommendations.push(
      "Clarify the scope and definitions in the argument to reduce ambiguity",
    );
  } else if (verdict.includes("WEAKLY")) {
    recommendations.push(
      "Strengthen the evidence base with more rigorous sources",
    );
    recommendations.push("Address remaining counterarguments more directly");
  }

  // Cap at 6 recommendations
  return recommendations.slice(0, 6);
}

/**
 * Assessment depth prompts
 */
export const ASSESSMENT_DEPTH_PROMPTS = {
  shallow: `Provide a quick assessment:
- Overall verdict with confidence score
- Top 2 strengths and weaknesses
- One key recommendation`,

  moderate: `Provide a thorough assessment:
- Detailed verdict with justified confidence score
- All significant strengths and weaknesses
- Key uncertainties
- 3-4 actionable recommendations`,

  deep: `Provide comprehensive assessment:
- Fully justified verdict with detailed confidence calculation
- Exhaustive strengths and weaknesses analysis
- Complete uncertainty mapping
- Detailed reasoning chain
- Comprehensive recommendations with prioritization
- Comparison to alternative positions`,
} as const;
