import {
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
  BadRequestException,
} from "@nestjs/common";
import { randomUUID } from "crypto";
import { DialogueEngine } from "../engines/dialogue.engine";
import type {
  AdversarialMode,
  InitiateChallengeRequest,
  ContinueDialogueRequest,
  RequestAssessment,
  ModeSpecificChallengeRequest,
  validateInitiateChallengeRequest,
  validateContinueDialogueRequest,
  validateRequestAssessment,
} from "../dto/challenge-request.dto";
import type {
  DialogueSession,
  InitiateChallengeResponse,
  ContinueDialogueResponse,
  AssessmentResponse,
  ModeSpecificResponse,
  ListSessionsResponse,
  SessionSummary,
} from "../dto/challenge-response.dto";
import {
  STEELMAN_SYSTEM_PROMPT,
  STEELMAN_DEPTH_PROMPTS,
  evaluateSteelmanPotential,
} from "../modes/steelman.mode";
import {
  DEVIL_ADVOCATE_SYSTEM_PROMPT,
  DEVIL_ADVOCATE_DEPTH_PROMPTS,
  identifyAttackVectors,
} from "../modes/devil-advocate.mode";
import {
  SOCRATIC_SYSTEM_PROMPT,
  SOCRATIC_DEPTH_PROMPTS,
  selectSocraticQuestions,
  generateFollowUpQuestions,
} from "../modes/socratic.mode";
import {
  ASSESSMENT_SYSTEM_PROMPT,
  ASSESSMENT_DEPTH_PROMPTS,
} from "../modes/assessment.mode";

/**
 * Z.ai API configuration interface
 */
interface ZAIConfig {
  apiUrl: string;
  apiKey: string;
  model: string;
  maxTokens: number;
  temperature: number;
}

/**
 * AdversarialService orchestrates argument analysis and dialogue management
 * Provides high-level API for the adversarial reasoning system
 */
@Injectable()
export class AdversarialService {
  private readonly logger = new Logger(AdversarialService.name);
  private readonly dialogueEngine: DialogueEngine;
  private readonly config: ZAIConfig;

  constructor(dialogueEngine: DialogueEngine) {
    this.dialogueEngine = dialogueEngine;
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
   * @returns Challenge response with session details
   */
  async initiateChallenge(
    request: InitiateChallengeRequest,
  ): Promise<InitiateChallengeResponse> {
    this.logger.log(
      `Initiating challenge in ${request.mode} mode for user ${request.userId}`,
    );

    // Validate request
    this.validateRequest(request);

    // Initiate dialogue through engine
    const session = await this.dialogueEngine.initiateDialogue(request);

    // Get the assistant's first response
    const assistantMessage = session.messages.find(
      (m) => m.role === "assistant",
    );
    if (!assistantMessage) {
      throw new Error("Failed to generate initial response");
    }

    return {
      sessionId: session.id,
      mode: session.currentMode,
      response: assistantMessage,
      turnCount: session.turnCount,
      maxTurns: session.maxTurns,
      initialConfidence: session.currentConfidence,
    };
  }

  /**
   * Continues an existing dialogue session
   * @param request - Continue dialogue request
   * @returns Updated dialogue response
   */
  async continueDialogue(
    request: ContinueDialogueRequest,
  ): Promise<ContinueDialogueResponse> {
    this.logger.log(`Continuing dialogue ${request.sessionId}`);

    // Get current session state
    const currentSession = this.dialogueEngine.getSession(
      request.sessionId,
      request.userId,
    );
    if (!currentSession) {
      throw new NotFoundException(`Session ${request.sessionId} not found`);
    }

    // Continue dialogue
    const session = await this.dialogueEngine.continueDialogue(request);

    // Get the latest assistant response
    const assistantMessages = session.messages.filter(
      (m) => m.role === "assistant",
    );
    const latestResponse = assistantMessages[assistantMessages.length - 1];

    // Calculate confidence delta
    const previousConfidence =
      session.confidenceHistory.length >= 2
        ? session.confidenceHistory[session.confidenceHistory.length - 2]
            .confidence
        : session.confidenceHistory[0]?.confidence || 50;
    const currentConfidence = session.currentConfidence || 50;
    const confidenceDelta = currentConfidence - previousConfidence;

    // Determine if dialogue should conclude
    const isComplete =
      session.state === "COMPLETED" || session.turnCount >= session.maxTurns;

    // Suggest next mode based on dialogue progress
    const suggestedNextMode = this.suggestNextMode(session);

    return {
      sessionId: session.id,
      mode: session.currentMode,
      response: latestResponse,
      turnCount: session.turnCount,
      maxTurns: session.maxTurns,
      currentConfidence,
      confidenceDelta,
      isComplete,
      suggestedNextMode,
    };
  }

  /**
   * Requests final assessment for a dialogue session
   * @param request - Assessment request
   * @returns Complete assessment response
   */
  async requestAssessment(
    request: RequestAssessment,
  ): Promise<AssessmentResponse> {
    this.logger.log(`Generating assessment for session ${request.sessionId}`);

    const assessment = await this.dialogueEngine.generateAssessment(
      request.sessionId,
      request.userId,
    );

    return assessment;
  }

  /**
   * Performs single-turn mode-specific analysis
   * @param request - Mode-specific challenge request
   * @returns Analysis response
   */
  async performModeAnalysis(
    request: ModeSpecificChallengeRequest,
  ): Promise<ModeSpecificResponse> {
    this.logger.log(
      `Performing ${request.mode} analysis for user ${request.userId}`,
    );

    const systemPrompt = this.getSystemPrompt(request.mode);
    const depthPrompt = this.getDepthPrompt(request.mode, request.depth);

    const fullPrompt = `${depthPrompt}\n\nARGUMENT TO ANALYZE:\n${request.argument}`;

    // Generate analysis
    const analysis = await this.generateCompletion(
      systemPrompt,
      fullPrompt,
      request.mode,
    );

    // Extract key points
    const keyPoints = this.extractKeyPoints(analysis);

    // Generate follow-up questions based on mode
    const followUpQuestions = this.generateModeFollowUps(
      request.mode,
      request.argument,
    );

    // Extract confidence if applicable
    const confidence = this.extractConfidenceFromAnalysis(
      analysis,
      request.mode,
    );

    return {
      mode: request.mode,
      argument: request.argument,
      analysis,
      keyPoints,
      confidence,
      citations: [],
      followUpQuestions,
      processedAt: new Date(),
    };
  }

  /**
   * Lists dialogue sessions for a user
   * @param userId - User ID
   * @param organizationId - Organization ID
   * @param page - Page number
   * @param pageSize - Items per page
   * @returns Paginated session list
   */
  async listSessions(
    userId: string,
    organizationId: string,
    page: number = 1,
    pageSize: number = 20,
  ): Promise<ListSessionsResponse> {
    const { sessions, total, hasMore } = this.dialogueEngine.listSessions(
      userId,
      page,
      pageSize,
    );

    const summaries: SessionSummary[] = sessions.map((s) => ({
      id: s.id,
      state: s.state,
      currentMode: s.currentMode,
      argumentPreview:
        s.originalArgument.substring(0, 200) +
        (s.originalArgument.length > 200 ? "..." : ""),
      turnCount: s.turnCount,
      currentConfidence: s.currentConfidence,
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
    }));

    return {
      sessions: summaries,
      total,
      page,
      pageSize,
      hasMore,
    };
  }

  /**
   * Gets a specific session
   * @param sessionId - Session ID
   * @param userId - User ID for authorization
   * @returns Dialogue session
   */
  async getSession(
    sessionId: string,
    userId: string,
  ): Promise<DialogueSession> {
    const session = this.dialogueEngine.getSession(sessionId, userId);
    if (!session) {
      throw new NotFoundException(`Session ${sessionId} not found`);
    }
    return session;
  }

  /**
   * Pauses an active session
   * @param sessionId - Session ID
   * @param userId - User ID
   */
  async pauseSession(sessionId: string, userId: string): Promise<void> {
    try {
      this.dialogueEngine.pauseSession(sessionId, userId);
      this.logger.log(`Session ${sessionId} paused`);
    } catch (error) {
      if (error instanceof Error) {
        if (error.message.includes("not found")) {
          throw new NotFoundException(error.message);
        }
        if (error.message.includes("Unauthorized")) {
          throw new UnauthorizedException(error.message);
        }
        throw new BadRequestException(error.message);
      }
      throw error;
    }
  }

  /**
   * Resumes a paused session
   * @param sessionId - Session ID
   * @param userId - User ID
   */
  async resumeSession(sessionId: string, userId: string): Promise<void> {
    try {
      this.dialogueEngine.resumeSession(sessionId, userId);
      this.logger.log(`Session ${sessionId} resumed`);
    } catch (error) {
      if (error instanceof Error) {
        if (error.message.includes("not found")) {
          throw new NotFoundException(error.message);
        }
        if (error.message.includes("Unauthorized")) {
          throw new UnauthorizedException(error.message);
        }
        throw new BadRequestException(error.message);
      }
      throw error;
    }
  }

  /**
   * Abandons a session
   * @param sessionId - Session ID
   * @param userId - User ID
   */
  async abandonSession(sessionId: string, userId: string): Promise<void> {
    try {
      this.dialogueEngine.abandonSession(sessionId, userId);
      this.logger.log(`Session ${sessionId} abandoned`);
    } catch (error) {
      if (error instanceof Error) {
        if (error.message.includes("not found")) {
          throw new NotFoundException(error.message);
        }
        if (error.message.includes("Unauthorized")) {
          throw new UnauthorizedException(error.message);
        }
      }
      throw error;
    }
  }

  /**
   * Performs quick steelman analysis
   * @param argument - Argument to strengthen
   * @param userId - User ID
   * @returns Analysis with strengthening suggestions
   */
  async steelmanArgument(
    argument: string,
    userId: string,
  ): Promise<{
    strengthenedArgument: string;
    improvements: string[];
    potential: ReturnType<typeof evaluateSteelmanPotential>;
  }> {
    const potential = evaluateSteelmanPotential(argument);

    const response = await this.performModeAnalysis({
      argument,
      mode: "STEELMAN",
      depth: "moderate",
      userId,
      organizationId: "quick-analysis",
    });

    return {
      strengthenedArgument: response.analysis,
      improvements: response.keyPoints,
      potential,
    };
  }

  /**
   * Performs quick devil's advocate analysis
   * @param argument - Argument to challenge
   * @param userId - User ID
   * @returns Analysis with weaknesses and counterarguments
   */
  async challengeArgument(
    argument: string,
    userId: string,
  ): Promise<{
    critique: string;
    weaknesses: string[];
    attackVectors: ReturnType<typeof identifyAttackVectors>;
  }> {
    const attackVectors = identifyAttackVectors(argument);

    const response = await this.performModeAnalysis({
      argument,
      mode: "DEVIL_ADVOCATE",
      depth: "moderate",
      userId,
      organizationId: "quick-analysis",
    });

    return {
      critique: response.analysis,
      weaknesses: response.keyPoints,
      attackVectors,
    };
  }

  /**
   * Generates Socratic questions for an argument
   * @param argument - Argument to question
   * @param userId - User ID
   * @returns Questions for deeper examination
   */
  async questionArgument(
    argument: string,
    userId: string,
  ): Promise<{
    questions: string[];
    focusAreas: string[];
  }> {
    const response = await this.performModeAnalysis({
      argument,
      mode: "SOCRATIC",
      depth: "moderate",
      userId,
      organizationId: "quick-analysis",
    });

    return {
      questions: response.followUpQuestions,
      focusAreas: response.keyPoints,
    };
  }

  /**
   * Validates request data
   * @param request - Request to validate
   */
  private validateRequest(request: InitiateChallengeRequest): void {
    if (!request.argument || request.argument.trim().length === 0) {
      throw new BadRequestException("Argument is required");
    }
    if (!request.userId) {
      throw new BadRequestException("User ID is required");
    }
    if (!request.organizationId) {
      throw new BadRequestException("Organization ID is required");
    }
  }

  /**
   * Gets system prompt for mode
   * @param mode - Adversarial mode
   * @returns System prompt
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
   * Gets depth-specific prompt
   * @param mode - Adversarial mode
   * @param depth - Analysis depth
   * @returns Depth prompt
   */
  private getDepthPrompt(
    mode: AdversarialMode,
    depth: "shallow" | "moderate" | "deep",
  ): string {
    switch (mode) {
      case "STEELMAN":
        return STEELMAN_DEPTH_PROMPTS[depth];
      case "DEVIL_ADVOCATE":
        return DEVIL_ADVOCATE_DEPTH_PROMPTS[depth];
      case "SOCRATIC":
        return SOCRATIC_DEPTH_PROMPTS[depth];
      case "ASSESSMENT":
        return ASSESSMENT_DEPTH_PROMPTS[depth];
      default:
        return STEELMAN_DEPTH_PROMPTS[depth];
    }
  }

  /**
   * Generates AI completion
   * @param systemPrompt - System prompt
   * @param userPrompt - User prompt
   * @param mode - Current mode
   * @returns AI response
   */
  private async generateCompletion(
    systemPrompt: string,
    userPrompt: string,
    mode: AdversarialMode,
  ): Promise<string> {
    try {
      const response = await fetch(`${this.config.apiUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.config.apiKey}`,
        },
        body: JSON.stringify({
          model: this.config.model,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
          max_tokens: this.config.maxTokens,
          temperature: mode === "ASSESSMENT" ? 0.5 : this.config.temperature,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Z.ai API error: ${response.status} - ${errorText}`);
      }

      const data = (await response.json()) as {
        choices: Array<{ message: { content: string } }>;
      };

      return data.choices[0]?.message?.content || "No response generated";
    } catch (error) {
      this.logger.error(`Z.ai API call failed: ${error}`);
      throw error;
    }
  }

  /**
   * Extracts key points from analysis
   * @param analysis - Analysis text
   * @returns Array of key points
   */
  private extractKeyPoints(analysis: string): string[] {
    const points: string[] = [];

    // Extract numbered points
    const numberedPoints = analysis.match(/\d+\.\s*([^\n]+)/g);
    if (numberedPoints) {
      numberedPoints.forEach((p) => {
        const clean = p.replace(/^\d+\.\s*/, "").trim();
        if (clean.length > 10) {
          points.push(clean);
        }
      });
    }

    // Extract bullet points
    const bulletPoints = analysis.match(/[-*]\s*([^\n]+)/g);
    if (bulletPoints) {
      bulletPoints.forEach((p) => {
        const clean = p.replace(/^[-*]\s*/, "").trim();
        if (clean.length > 10 && !points.includes(clean)) {
          points.push(clean);
        }
      });
    }

    // Limit to top 5 points
    return points.slice(0, 5);
  }

  /**
   * Generates mode-specific follow-up questions
   * @param mode - Current mode
   * @param argument - Original argument
   * @returns Follow-up questions
   */
  private generateModeFollowUps(
    mode: AdversarialMode,
    argument: string,
  ): string[] {
    switch (mode) {
      case "STEELMAN":
        return [
          "What additional evidence could support this position?",
          "How might we preemptively address counterarguments?",
          "What assumptions should we make explicit?",
        ];
      case "DEVIL_ADVOCATE":
        return [
          "How do you respond to this counterargument?",
          "What evidence would you need to address this weakness?",
          "Is there an alternative explanation you should consider?",
        ];
      case "SOCRATIC":
        return generateFollowUpQuestions(argument);
      case "ASSESSMENT":
        return [
          "Would you like to address any of the identified weaknesses?",
          "Should we explore any uncertainties further?",
          "Would a different perspective be helpful?",
        ];
      default:
        return [];
    }
  }

  /**
   * Extracts confidence from analysis text
   * @param analysis - Analysis text
   * @param mode - Current mode
   * @returns Confidence score or undefined
   */
  private extractConfidenceFromAnalysis(
    analysis: string,
    mode: AdversarialMode,
  ): number | undefined {
    if (mode === "SOCRATIC") {
      return undefined;
    }

    const match = analysis.match(/confidence[:\s]+(\d+)%?/i);
    if (match) {
      return Math.min(100, Math.max(0, parseInt(match[1], 10)));
    }

    return undefined;
  }

  /**
   * Suggests next mode based on dialogue progress
   * @param session - Current session
   * @returns Suggested next mode
   */
  private suggestNextMode(
    session: DialogueSession,
  ): AdversarialMode | undefined {
    const modesUsed = new Set(
      session.messages.map((m) => m.mode).filter(Boolean),
    );
    const turnCount = session.turnCount;

    // If only used one mode and have enough turns, suggest another
    if (modesUsed.size === 1 && turnCount >= 3) {
      const currentMode = session.currentMode;
      if (currentMode === "STEELMAN") {
        return "DEVIL_ADVOCATE";
      }
      if (currentMode === "DEVIL_ADVOCATE") {
        return "SOCRATIC";
      }
      if (currentMode === "SOCRATIC") {
        return "STEELMAN";
      }
    }

    // If approaching max turns, suggest assessment
    if (turnCount >= session.maxTurns - 2) {
      return "ASSESSMENT";
    }

    return undefined;
  }
}
