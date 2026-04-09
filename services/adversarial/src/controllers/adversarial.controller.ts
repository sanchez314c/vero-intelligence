import {
  Controller,
  Post,
  Get,
  Put,
  Delete,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
  UseGuards,
  Request,
  Logger,
  BadRequestException,
  NotFoundException,
} from "@nestjs/common";
import { AdversarialService } from "../services/adversarial.service";
import {
  InitiateChallengeRequestSchema,
  ContinueDialogueRequestSchema,
  RequestAssessmentSchema,
  ModeSpecificChallengeRequestSchema,
  type InitiateChallengeRequest,
  type ContinueDialogueRequest,
  type RequestAssessment,
  type ModeSpecificChallengeRequest,
} from "../dto/challenge-request.dto";
import type {
  InitiateChallengeResponse,
  ContinueDialogueResponse,
  AssessmentResponse,
  ModeSpecificResponse,
  ListSessionsResponse,
  DialogueSession,
} from "../dto/challenge-response.dto";

/**
 * Request with authenticated user
 */
interface AuthenticatedRequest {
  user: {
    id: string;
    organizationId: string;
  };
}

/**
 * AdversarialController exposes REST endpoints for the adversarial reasoning system
 * Handles dialogue initiation, continuation, assessment, and session management
 */
@Controller("adversarial")
export class AdversarialController {
  private readonly logger = new Logger(AdversarialController.name);

  constructor(private readonly adversarialService: AdversarialService) {}

  /**
   * POST /adversarial/challenge
   * Initiates a new adversarial dialogue session
   */
  @Post("challenge")
  @HttpCode(HttpStatus.CREATED)
  async initiateChallenge(
    @Body() body: unknown,
    @Request() req: AuthenticatedRequest,
  ): Promise<InitiateChallengeResponse> {
    this.logger.log("Initiating new challenge");

    // Validate request body
    const parseResult = InitiateChallengeRequestSchema.safeParse({
      ...(body as object),
      userId: req.user?.id || (body as Record<string, unknown>)["userId"],
      organizationId:
        req.user?.organizationId ||
        (body as Record<string, unknown>)["organizationId"],
    });

    if (!parseResult.success) {
      throw new BadRequestException({
        message: "Invalid request body",
        errors: parseResult.error.format(),
      });
    }

    const request: InitiateChallengeRequest = parseResult.data;
    return this.adversarialService.initiateChallenge(request);
  }

  /**
   * POST /adversarial/dialogue/:sessionId/continue
   * Continues an existing dialogue session
   */
  @Post("dialogue/:sessionId/continue")
  @HttpCode(HttpStatus.OK)
  async continueDialogue(
    @Param("sessionId") sessionId: string,
    @Body() body: unknown,
    @Request() req: AuthenticatedRequest,
  ): Promise<ContinueDialogueResponse> {
    this.logger.log(`Continuing dialogue ${sessionId}`);

    // Validate request body
    const parseResult = ContinueDialogueRequestSchema.safeParse({
      ...(body as object),
      sessionId,
      userId: req.user?.id || (body as Record<string, unknown>)["userId"],
    });

    if (!parseResult.success) {
      throw new BadRequestException({
        message: "Invalid request body",
        errors: parseResult.error.format(),
      });
    }

    const request: ContinueDialogueRequest = parseResult.data;
    return this.adversarialService.continueDialogue(request);
  }

  /**
   * POST /adversarial/dialogue/:sessionId/assess
   * Requests final assessment for a dialogue session
   */
  @Post("dialogue/:sessionId/assess")
  @HttpCode(HttpStatus.OK)
  async requestAssessment(
    @Param("sessionId") sessionId: string,
    @Body() body: unknown,
    @Request() req: AuthenticatedRequest,
  ): Promise<AssessmentResponse> {
    this.logger.log(`Requesting assessment for session ${sessionId}`);

    // Validate request body
    const parseResult = RequestAssessmentSchema.safeParse({
      ...(body as object),
      sessionId,
      userId: req.user?.id || (body as Record<string, unknown>)["userId"],
    });

    if (!parseResult.success) {
      throw new BadRequestException({
        message: "Invalid request body",
        errors: parseResult.error.format(),
      });
    }

    const request: RequestAssessment = parseResult.data;
    return this.adversarialService.requestAssessment(request);
  }

  /**
   * POST /adversarial/analyze
   * Performs single-turn mode-specific analysis
   */
  @Post("analyze")
  @HttpCode(HttpStatus.OK)
  async analyzeArgument(
    @Body() body: unknown,
    @Request() req: AuthenticatedRequest,
  ): Promise<ModeSpecificResponse> {
    this.logger.log("Performing mode-specific analysis");

    // Validate request body
    const parseResult = ModeSpecificChallengeRequestSchema.safeParse({
      ...(body as object),
      userId: req.user?.id || (body as Record<string, unknown>)["userId"],
      organizationId:
        req.user?.organizationId ||
        (body as Record<string, unknown>)["organizationId"],
    });

    if (!parseResult.success) {
      throw new BadRequestException({
        message: "Invalid request body",
        errors: parseResult.error.format(),
      });
    }

    const request: ModeSpecificChallengeRequest = parseResult.data;
    return this.adversarialService.performModeAnalysis(request);
  }

  /**
   * POST /adversarial/steelman
   * Quick steelman analysis of an argument
   */
  @Post("steelman")
  @HttpCode(HttpStatus.OK)
  async steelmanArgument(
    @Body() body: { argument: string },
    @Request() req: AuthenticatedRequest,
  ): Promise<{
    strengthenedArgument: string;
    improvements: string[];
    potential: unknown;
  }> {
    this.logger.log("Performing steelman analysis");

    if (!body.argument || typeof body.argument !== "string") {
      throw new BadRequestException("Argument is required");
    }

    const userId = req.user?.id || "anonymous";
    return this.adversarialService.steelmanArgument(body.argument, userId);
  }

  /**
   * POST /adversarial/challenge-quick
   * Quick devil's advocate challenge of an argument
   */
  @Post("challenge-quick")
  @HttpCode(HttpStatus.OK)
  async challengeArgumentQuick(
    @Body() body: { argument: string },
    @Request() req: AuthenticatedRequest,
  ): Promise<{
    critique: string;
    weaknesses: string[];
    attackVectors: unknown;
  }> {
    this.logger.log("Performing quick challenge analysis");

    if (!body.argument || typeof body.argument !== "string") {
      throw new BadRequestException("Argument is required");
    }

    const userId = req.user?.id || "anonymous";
    return this.adversarialService.challengeArgument(body.argument, userId);
  }

  /**
   * POST /adversarial/question
   * Generate Socratic questions for an argument
   */
  @Post("question")
  @HttpCode(HttpStatus.OK)
  async questionArgument(
    @Body() body: { argument: string },
    @Request() req: AuthenticatedRequest,
  ): Promise<{ questions: string[]; focusAreas: string[] }> {
    this.logger.log("Generating Socratic questions");

    if (!body.argument || typeof body.argument !== "string") {
      throw new BadRequestException("Argument is required");
    }

    const userId = req.user?.id || "anonymous";
    return this.adversarialService.questionArgument(body.argument, userId);
  }

  /**
   * GET /adversarial/sessions
   * Lists dialogue sessions for the authenticated user
   */
  @Get("sessions")
  async listSessions(
    @Request() req: AuthenticatedRequest,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ): Promise<ListSessionsResponse> {
    this.logger.log("Listing sessions");

    const userId = req.user?.id;
    const organizationId = req.user?.organizationId;

    if (!userId || !organizationId) {
      throw new BadRequestException("Authentication required");
    }

    const pageNum = page ? parseInt(page, 10) : 1;
    const pageSizeNum = pageSize ? parseInt(pageSize, 10) : 20;

    if (isNaN(pageNum) || pageNum < 1) {
      throw new BadRequestException("Invalid page number");
    }
    if (isNaN(pageSizeNum) || pageSizeNum < 1 || pageSizeNum > 100) {
      throw new BadRequestException("Invalid page size (1-100)");
    }

    return this.adversarialService.listSessions(
      userId,
      organizationId,
      pageNum,
      pageSizeNum,
    );
  }

  /**
   * GET /adversarial/sessions/:sessionId
   * Gets a specific dialogue session
   */
  @Get("sessions/:sessionId")
  async getSession(
    @Param("sessionId") sessionId: string,
    @Request() req: AuthenticatedRequest,
  ): Promise<DialogueSession> {
    this.logger.log(`Getting session ${sessionId}`);

    const userId = req.user?.id;
    if (!userId) {
      throw new BadRequestException("Authentication required");
    }

    return this.adversarialService.getSession(sessionId, userId);
  }

  /**
   * PUT /adversarial/sessions/:sessionId/pause
   * Pauses an active dialogue session
   */
  @Put("sessions/:sessionId/pause")
  @HttpCode(HttpStatus.NO_CONTENT)
  async pauseSession(
    @Param("sessionId") sessionId: string,
    @Request() req: AuthenticatedRequest,
  ): Promise<void> {
    this.logger.log(`Pausing session ${sessionId}`);

    const userId = req.user?.id;
    if (!userId) {
      throw new BadRequestException("Authentication required");
    }

    await this.adversarialService.pauseSession(sessionId, userId);
  }

  /**
   * PUT /adversarial/sessions/:sessionId/resume
   * Resumes a paused dialogue session
   */
  @Put("sessions/:sessionId/resume")
  @HttpCode(HttpStatus.NO_CONTENT)
  async resumeSession(
    @Param("sessionId") sessionId: string,
    @Request() req: AuthenticatedRequest,
  ): Promise<void> {
    this.logger.log(`Resuming session ${sessionId}`);

    const userId = req.user?.id;
    if (!userId) {
      throw new BadRequestException("Authentication required");
    }

    await this.adversarialService.resumeSession(sessionId, userId);
  }

  /**
   * DELETE /adversarial/sessions/:sessionId
   * Abandons a dialogue session
   */
  @Delete("sessions/:sessionId")
  @HttpCode(HttpStatus.NO_CONTENT)
  async abandonSession(
    @Param("sessionId") sessionId: string,
    @Request() req: AuthenticatedRequest,
  ): Promise<void> {
    this.logger.log(`Abandoning session ${sessionId}`);

    const userId = req.user?.id;
    if (!userId) {
      throw new BadRequestException("Authentication required");
    }

    await this.adversarialService.abandonSession(sessionId, userId);
  }

  /**
   * GET /adversarial/health
   * Health check endpoint
   */
  @Get("health")
  healthCheck(): { status: string; timestamp: string } {
    return {
      status: "healthy",
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * GET /adversarial/modes
   * Returns available adversarial modes with descriptions
   */
  @Get("modes")
  getModes(): Array<{ mode: string; name: string; description: string }> {
    return [
      {
        mode: "STEELMAN",
        name: "Steelman",
        description:
          "Strengthens your argument by finding the strongest possible interpretation, adding supporting evidence, and articulating the position more clearly.",
      },
      {
        mode: "DEVIL_ADVOCATE",
        name: "Devil's Advocate",
        description:
          "Challenges your argument by finding weaknesses, gaps, and logical flaws. Presents counterarguments and questions assumptions.",
      },
      {
        mode: "SOCRATIC",
        name: "Socratic",
        description:
          "Probes with clarifying questions to reveal hidden assumptions and guide deeper examination of reasoning. Never provides answers, only questions.",
      },
      {
        mode: "ASSESSMENT",
        name: "Assessment",
        description:
          "Provides final balanced evaluation weighing all strengths and weaknesses, with confidence score and specific recommendations.",
      },
    ];
  }
}
