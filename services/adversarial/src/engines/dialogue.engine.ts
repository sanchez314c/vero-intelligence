import { Injectable, Logger } from "@nestjs/common";
import { randomUUID } from "crypto";
import type {
  AdversarialMode,
  DialogueMessage,
  ReasoningStep,
  Citation,
  InitiateChallengeRequest,
  ContinueDialogueRequest,
} from "../dto/challenge-request.dto";
import type {
  DialogueSession,
  DialogueSessionState,
  ConfidenceTracking,
  AssessmentResponse,
  ArgumentStrength,
  ArgumentWeakness,
  Uncertainty,
} from "../dto/challenge-response.dto";
import {
  STEELMAN_SYSTEM_PROMPT,
  generateSteelmanReasoningSteps,
  createSteelmanResponse,
  STEELMAN_DEPTH_PROMPTS,
} from "../modes/steelman.mode";
import {
  DEVIL_ADVOCATE_SYSTEM_PROMPT,
  generateDevilAdvocateReasoningSteps,
  createDevilAdvocateResponse,
  DEVIL_ADVOCATE_DEPTH_PROMPTS,
  createWeakness,
} from "../modes/devil-advocate.mode";
import {
  SOCRATIC_SYSTEM_PROMPT,
  generateSocraticReasoningSteps,
  createSocraticResponse,
  SOCRATIC_DEPTH_PROMPTS,
  generateFollowUpQuestions,
} from "../modes/socratic.mode";
import {
  ASSESSMENT_SYSTEM_PROMPT,
  calculateFinalConfidence,
  determineVerdict,
  generateAssessmentReasoningSteps,
  createAssessmentResponse,
  createUncertainty,
  createStrength,
  generateRecommendations,
  ASSESSMENT_DEPTH_PROMPTS,
} from "../modes/assessment.mode";

/**
 * Configuration for Z.ai API calls
 */
interface ZAIConfig {
  apiUrl: string;
  apiKey: string;
  model: string;
  maxTokens: number;
  temperature: number;
}

/**
 * Z.ai API message format
 */
interface ZAIMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

/**
 * Z.ai API response format
 */
interface ZAIResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: Array<{
    index: number;
    message: {
      role: string;
      content: string;
    };
    finish_reason: string;
  }>;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

/**
 * In-memory session storage
 * Production implementation should use persistent storage
 */
const sessionStore = new Map<string, DialogueSession>();

/**
 * DialogueEngine manages the adversarial conversation flow
 * Handles turn management, mode switching, and AI completions
 */
@Injectable()
export class DialogueEngine {
  private readonly logger = new Logger(DialogueEngine.name);
  private readonly config: ZAIConfig;

  constructor() {
    this.config = {
      apiUrl: process.env["ZAI_API_URL"] || "https://api.z.ai/v1",
      apiKey: process.env["ZAI_API_KEY"] || "",
      model: process.env["ZAI_MODEL"] || "glm-4.7",
      maxTokens: parseInt(process.env["ZAI_MAX_TOKENS"] || "4096", 10),
      temperature: parseFloat(process.env["ZAI_TEMPERATURE"] || "0.7"),
    };
  }

  /**
   * Initiates a new adversarial dialogue session
   * @param request - Challenge initiation request
   * @returns New dialogue session with initial response
   */
  async initiateDialogue(
    request: InitiateChallengeRequest,
  ): Promise<DialogueSession> {
    const sessionId = randomUUID();
    const now = new Date();

    // Create initial user message
    const userMessage: DialogueMessage = {
      id: randomUUID(),
      role: "user",
      content: request.argument,
      mode: request.mode,
      citations: request.citations,
      timestamp: now,
    };

    // Generate initial AI response
    const systemPrompt = this.getSystemPrompt(request.mode);
    const contextPrompt = request.context
      ? `\n\nADDITIONAL CONTEXT:\n${request.context}`
      : "";

    const aiResponse = await this.generateCompletion(
      systemPrompt + contextPrompt,
      [{ role: "user", content: request.argument }],
      request.mode,
    );

    // Create assistant message
    const assistantMessage: DialogueMessage = {
      id: randomUUID(),
      role: "assistant",
      content: aiResponse,
      mode: request.mode,
      citations: [],
      confidence: this.extractConfidence(aiResponse, request.mode),
      timestamp: new Date(),
    };

    // Initialize confidence tracking
    const initialConfidence = assistantMessage.confidence || 50;
    const confidenceHistory: ConfidenceTracking[] = [
      {
        turn: 0,
        confidence: initialConfidence,
        delta: 0,
        reason: "Initial assessment",
        timestamp: now,
      },
    ];

    // Create session
    const session: DialogueSession = {
      id: sessionId,
      state: "ACTIVE",
      currentMode: request.mode,
      originalArgument: request.argument,
      messages: [userMessage, assistantMessage],
      reasoningChain: [],
      citations: request.citations,
      confidenceHistory,
      currentConfidence: initialConfidence,
      turnCount: 1,
      maxTurns: request.config.maxTurns,
      hypothesisId: request.hypothesisId,
      caseId: request.caseId,
      userId: request.userId,
      organizationId: request.organizationId,
      createdAt: now,
      updatedAt: now,
    };

    // Store session
    sessionStore.set(sessionId, session);

    this.logger.log(
      `Initiated dialogue session ${sessionId} in ${request.mode} mode`,
    );
    return session;
  }

  /**
   * Continues an existing dialogue with user response
   * @param request - Continue dialogue request
   * @returns Updated session with new response
   */
  async continueDialogue(
    request: ContinueDialogueRequest,
  ): Promise<DialogueSession> {
    const session = sessionStore.get(request.sessionId);
    if (!session) {
      throw new Error(`Session ${request.sessionId} not found`);
    }

    if (session.state !== "ACTIVE") {
      throw new Error(
        `Session ${request.sessionId} is not active (state: ${session.state})`,
      );
    }

    if (session.userId !== request.userId) {
      throw new Error("Unauthorized: User does not own this session");
    }

    // Check turn limit
    if (session.turnCount >= session.maxTurns) {
      session.state = "COMPLETED";
      session.updatedAt = new Date();
      return session;
    }

    // Handle mode switch
    const activeMode = request.switchMode || session.currentMode;
    if (request.switchMode) {
      session.currentMode = request.switchMode;
      this.logger.log(
        `Session ${request.sessionId} switched to ${request.switchMode} mode`,
      );
    }

    // Create user message
    const userMessage: DialogueMessage = {
      id: randomUUID(),
      role: "user",
      content: request.message,
      mode: activeMode,
      citations: request.citations,
      timestamp: new Date(),
    };
    session.messages.push(userMessage);

    // Add new citations to session
    session.citations.push(...request.citations);

    // Build conversation history for API
    const conversationHistory: ZAIMessage[] = session.messages.map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    }));

    // Generate AI response
    const systemPrompt = this.getSystemPrompt(activeMode);
    const aiResponse = await this.generateCompletion(
      systemPrompt,
      conversationHistory,
      activeMode,
    );

    // Create assistant message
    const assistantMessage: DialogueMessage = {
      id: randomUUID(),
      role: "assistant",
      content: aiResponse,
      mode: activeMode,
      citations: [],
      confidence: this.extractConfidence(aiResponse, activeMode),
      timestamp: new Date(),
    };
    session.messages.push(assistantMessage);

    // Update confidence tracking
    const previousConfidence = session.currentConfidence || 50;
    const newConfidence = assistantMessage.confidence || previousConfidence;
    const delta = newConfidence - previousConfidence;

    session.confidenceHistory.push({
      turn: session.turnCount,
      confidence: newConfidence,
      delta,
      reason: `Response in ${activeMode} mode`,
      timestamp: new Date(),
    });
    session.currentConfidence = newConfidence;

    // Update session
    session.turnCount += 1;
    session.updatedAt = new Date();

    // Check if should auto-complete
    if (session.turnCount >= session.maxTurns) {
      session.state = "COMPLETED";
      session.completedAt = new Date();
    }

    this.logger.log(
      `Session ${request.sessionId} continued, turn ${session.turnCount}`,
    );
    return session;
  }

  /**
   * Generates final assessment for a dialogue session
   * @param sessionId - Session to assess
   * @param userId - User requesting assessment
   * @returns Complete assessment response
   */
  async generateAssessment(
    sessionId: string,
    userId: string,
  ): Promise<AssessmentResponse> {
    const session = sessionStore.get(sessionId);
    if (!session) {
      throw new Error(`Session ${sessionId} not found`);
    }

    if (session.userId !== userId) {
      throw new Error("Unauthorized: User does not own this session");
    }

    // Generate assessment using AI
    const assessmentPrompt = this.buildAssessmentPrompt(session);
    const assessmentResponse = await this.generateCompletion(
      ASSESSMENT_SYSTEM_PROMPT,
      [{ role: "user", content: assessmentPrompt }],
      "ASSESSMENT",
    );

    // Parse AI response into structured assessment
    const { strengths, weaknesses, uncertainties, summary } =
      this.parseAssessmentResponse(assessmentResponse);

    // Calculate final metrics
    const finalConfidence = calculateFinalConfidence(
      strengths,
      weaknesses,
      session.confidenceHistory,
    );
    const verdict = determineVerdict(finalConfidence, strengths, weaknesses);
    const recommendations = generateRecommendations(
      verdict,
      weaknesses,
      uncertainties,
    );
    const reasoningChain = generateAssessmentReasoningSteps(
      strengths,
      weaknesses,
      verdict,
    );

    // Build assessment response
    const assessment: AssessmentResponse = {
      sessionId,
      originalArgument: session.originalArgument,
      finalConfidence,
      verdict,
      summary,
      strengths,
      weaknesses,
      uncertainties,
      reasoningChain,
      confidenceHistory: session.confidenceHistory,
      recommendations,
      citationsUsed: session.citations,
      totalTurns: session.turnCount,
      modesUsed: this.extractModesUsed(session),
      assessedAt: new Date(),
    };

    // Update session state
    session.state = "COMPLETED";
    session.completedAt = new Date();

    this.logger.log(
      `Assessment generated for session ${sessionId}: ${verdict} (${finalConfidence}%)`,
    );
    return assessment;
  }

  /**
   * Retrieves a session by ID
   * @param sessionId - Session ID
   * @param userId - User ID for authorization
   * @returns Session if found and authorized
   */
  getSession(sessionId: string, userId: string): DialogueSession | undefined {
    const session = sessionStore.get(sessionId);
    if (session && session.userId !== userId) {
      return undefined;
    }
    return session;
  }

  /**
   * Lists sessions for a user
   * @param userId - User ID
   * @param page - Page number
   * @param pageSize - Items per page
   * @returns Paginated session list
   */
  listSessions(
    userId: string,
    page: number = 1,
    pageSize: number = 20,
  ): { sessions: DialogueSession[]; total: number; hasMore: boolean } {
    const userSessions = Array.from(sessionStore.values())
      .filter((s) => s.userId === userId)
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());

    const total = userSessions.length;
    const start = (page - 1) * pageSize;
    const sessions = userSessions.slice(start, start + pageSize);
    const hasMore = start + pageSize < total;

    return { sessions, total, hasMore };
  }

  /**
   * Pauses an active session
   * @param sessionId - Session ID
   * @param userId - User ID for authorization
   */
  pauseSession(sessionId: string, userId: string): void {
    const session = sessionStore.get(sessionId);
    if (!session) {
      throw new Error(`Session ${sessionId} not found`);
    }
    if (session.userId !== userId) {
      throw new Error("Unauthorized");
    }
    if (session.state !== "ACTIVE") {
      throw new Error("Session is not active");
    }

    session.state = "PAUSED";
    session.updatedAt = new Date();
    this.logger.log(`Session ${sessionId} paused`);
  }

  /**
   * Resumes a paused session
   * @param sessionId - Session ID
   * @param userId - User ID for authorization
   */
  resumeSession(sessionId: string, userId: string): void {
    const session = sessionStore.get(sessionId);
    if (!session) {
      throw new Error(`Session ${sessionId} not found`);
    }
    if (session.userId !== userId) {
      throw new Error("Unauthorized");
    }
    if (session.state !== "PAUSED") {
      throw new Error("Session is not paused");
    }

    session.state = "ACTIVE";
    session.updatedAt = new Date();
    this.logger.log(`Session ${sessionId} resumed`);
  }

  /**
   * Abandons a session
   * @param sessionId - Session ID
   * @param userId - User ID for authorization
   */
  abandonSession(sessionId: string, userId: string): void {
    const session = sessionStore.get(sessionId);
    if (!session) {
      throw new Error(`Session ${sessionId} not found`);
    }
    if (session.userId !== userId) {
      throw new Error("Unauthorized");
    }

    session.state = "ABANDONED";
    session.updatedAt = new Date();
    this.logger.log(`Session ${sessionId} abandoned`);
  }

  /**
   * Gets system prompt for a mode
   * @param mode - Adversarial mode
   * @returns System prompt string
   */
  private getSystemPrompt(mode: AdversarialMode): string {
    switch (mode) {
      case "STEELMAN":
        return STEELMAN_SYSTEM_PROMPT;
      case "DEVIL_ADVOCATE":
        return DEVIL_ADVOCATE_SYSTEM_PROMPT;
      case "SOCRATIC":
        return SOCRATIC_SYSTEM_PROMPT;
      case "ASSESSMENT":
        return ASSESSMENT_SYSTEM_PROMPT;
      default:
        return STEELMAN_SYSTEM_PROMPT;
    }
  }

  /**
   * Generates AI completion via Z.ai API
   * @param systemPrompt - System prompt for the mode
   * @param messages - Conversation history
   * @param mode - Current mode
   * @returns AI response content
   */
  private async generateCompletion(
    systemPrompt: string,
    messages: ZAIMessage[],
    mode: AdversarialMode,
  ): Promise<string> {
    const apiMessages: ZAIMessage[] = [
      { role: "system", content: systemPrompt },
      ...messages,
    ];

    try {
      const response = await fetch(`${this.config.apiUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.config.apiKey}`,
        },
        body: JSON.stringify({
          model: this.config.model,
          messages: apiMessages,
          max_tokens: this.config.maxTokens,
          temperature: mode === "ASSESSMENT" ? 0.5 : this.config.temperature,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Z.ai API error: ${response.status} - ${errorText}`);
      }

      const data = (await response.json()) as ZAIResponse;
      return data.choices[0]?.message?.content || "No response generated";
    } catch (error) {
      this.logger.error(`Z.ai API call failed: ${error}`);
      throw error;
    }
  }

  /**
   * Extracts confidence from AI response content
   * @param content - AI response content
   * @param mode - Current mode
   * @returns Extracted confidence or undefined
   */
  private extractConfidence(
    content: string,
    mode: AdversarialMode,
  ): number | undefined {
    // Socratic mode doesn't assert confidence
    if (mode === "SOCRATIC") {
      return undefined;
    }

    // Look for explicit confidence statements
    const confidenceMatch = content.match(/confidence[:\s]+(\d+)%?/i);
    if (confidenceMatch) {
      return Math.min(100, Math.max(0, parseInt(confidenceMatch[1], 10)));
    }

    // Estimate based on mode
    switch (mode) {
      case "STEELMAN":
        return 65; // Steelman tends to boost confidence
      case "DEVIL_ADVOCATE":
        return 35; // Devil's advocate tends to lower confidence
      case "ASSESSMENT":
        return 50; // Start neutral for assessment
      default:
        return 50;
    }
  }

  /**
   * Builds prompt for final assessment
   * @param session - Dialogue session
   * @returns Assessment prompt
   */
  private buildAssessmentPrompt(session: DialogueSession): string {
    let prompt = `Please provide a final assessment of the following argument after adversarial dialogue:\n\n`;
    prompt += `ORIGINAL ARGUMENT:\n${session.originalArgument}\n\n`;
    prompt += `DIALOGUE SUMMARY (${session.turnCount} turns):\n`;

    session.messages.forEach((msg, i) => {
      if (msg.role === "user" && i > 0) {
        prompt += `\nUSER RESPONSE:\n${msg.content.substring(0, 500)}...\n`;
      } else if (msg.role === "assistant") {
        prompt += `\n[${msg.mode}] RESPONSE:\n${msg.content.substring(0, 500)}...\n`;
      }
    });

    prompt += `\nCONFIDENCE TRAJECTORY:\n`;
    session.confidenceHistory.forEach((ch) => {
      prompt += `Turn ${ch.turn}: ${ch.confidence}% (${ch.delta >= 0 ? "+" : ""}${ch.delta})\n`;
    });

    prompt += `\nProvide structured assessment with verdict, confidence score, strengths, weaknesses, uncertainties, and recommendations.`;

    return prompt;
  }

  /**
   * Parses AI assessment response into structured data
   * @param response - AI response content
   * @returns Parsed assessment components
   */
  private parseAssessmentResponse(response: string): {
    strengths: ArgumentStrength[];
    weaknesses: ArgumentWeakness[];
    uncertainties: Uncertainty[];
    summary: string;
  } {
    const strengths: ArgumentStrength[] = [];
    const weaknesses: ArgumentWeakness[] = [];
    const uncertainties: Uncertainty[] = [];

    // Extract summary (first substantial paragraph)
    const summaryMatch = response.match(
      /(?:SUMMARY|###\s*SUMMARY)[:\s]*([\s\S]*?)(?=###|STRENGTHS|WEAKNESSES|$)/i,
    );
    const summary = summaryMatch?.[1]?.trim() || response.substring(0, 500);

    // Extract strengths
    const strengthsSection = response.match(
      /(?:STRENGTHS|###\s*STRENGTHS)[:\s]*([\s\S]*?)(?=###|WEAKNESSES|UNCERTAINTIES|$)/i,
    );
    if (strengthsSection) {
      const strengthItems = strengthsSection[1].match(/[-*]\s*(.+)/g) || [];
      strengthItems.forEach((item) => {
        const cleanItem = item.replace(/^[-*]\s*/, "").trim();
        if (cleanItem) {
          strengths.push(
            createStrength(
              "WELL_SUPPORTED",
              cleanItem,
              cleanItem.toLowerCase().includes("strong") ? "HIGH" : "MEDIUM",
            ),
          );
        }
      });
    }

    // Extract weaknesses
    const weaknessesSection = response.match(
      /(?:WEAKNESSES|###\s*WEAKNESSES)[:\s]*([\s\S]*?)(?=###|UNCERTAINTIES|RECOMMENDATIONS|$)/i,
    );
    if (weaknessesSection) {
      const weaknessItems = weaknessesSection[1].match(/[-*]\s*(.+)/g) || [];
      weaknessItems.forEach((item) => {
        const cleanItem = item.replace(/^[-*]\s*/, "").trim();
        if (cleanItem) {
          weaknesses.push(
            createWeakness(
              "OTHER",
              cleanItem,
              cleanItem.toLowerCase().includes("critical")
                ? "CRITICAL"
                : cleanItem.toLowerCase().includes("significant")
                  ? "HIGH"
                  : "MEDIUM",
            ),
          );
        }
      });
    }

    // Extract uncertainties
    const uncertaintiesSection = response.match(
      /(?:UNCERTAINTIES|###\s*UNCERTAINTIES)[:\s]*([\s\S]*?)(?=###|RECOMMENDATIONS|$)/i,
    );
    if (uncertaintiesSection) {
      const uncertaintyItems =
        uncertaintiesSection[1].match(/[-*]\s*(.+)/g) || [];
      uncertaintyItems.forEach((item) => {
        const cleanItem = item.replace(/^[-*]\s*/, "").trim();
        if (cleanItem) {
          uncertainties.push(createUncertainty(cleanItem, "EPISTEMIC", 0.5));
        }
      });
    }

    return { strengths, weaknesses, uncertainties, summary };
  }

  /**
   * Extracts unique modes used in session
   * @param session - Dialogue session
   * @returns Array of modes used
   */
  private extractModesUsed(session: DialogueSession): AdversarialMode[] {
    const modes = new Set<AdversarialMode>();
    session.messages.forEach((msg) => {
      if (msg.mode) {
        modes.add(msg.mode);
      }
    });
    return Array.from(modes);
  }
}
