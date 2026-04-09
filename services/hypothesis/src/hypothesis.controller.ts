import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  HttpCode,
  HttpStatus,
  BadRequestException,
} from "@nestjs/common";
import {
  HypothesisService,
  Hypothesis,
  CreateHypothesisDto,
  UpdateHypothesisDto,
} from "./hypothesis.service";

@Controller("hypotheses")
export class HypothesisController {
  constructor(private readonly hypothesisService: HypothesisService) {}

  /**
   * GET /hypotheses
   * List all hypotheses
   */
  @Get()
  findAll(): Hypothesis[] {
    return this.hypothesisService.findAll();
  }

  /**
   * GET /hypotheses/:id
   * Get a single hypothesis by ID
   */
  @Get(":id")
  findOne(@Param("id") id: string): Hypothesis {
    return this.hypothesisService.findOne(id);
  }

  /**
   * POST /hypotheses
   * Create a new hypothesis
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() createDto: CreateHypothesisDto): Hypothesis {
    this.validateCreateDto(createDto);
    return this.hypothesisService.create(createDto);
  }

  /**
   * PATCH /hypotheses/:id
   * Update an existing hypothesis
   */
  @Patch(":id")
  update(
    @Param("id") id: string,
    @Body() updateDto: UpdateHypothesisDto,
  ): Hypothesis {
    this.validateUpdateDto(updateDto);
    return this.hypothesisService.update(id, updateDto);
  }

  /**
   * DELETE /hypotheses/:id
   * Delete a hypothesis
   */
  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param("id") id: string): void {
    this.hypothesisService.remove(id);
  }

  /**
   * Validate create DTO
   */
  private validateCreateDto(dto: CreateHypothesisDto): void {
    if (!dto.statement || typeof dto.statement !== "string") {
      throw new BadRequestException(
        "Statement is required and must be a string",
      );
    }
    if (dto.statement.trim().length === 0) {
      throw new BadRequestException("Statement cannot be empty");
    }
    if (dto.confidence === undefined || typeof dto.confidence !== "number") {
      throw new BadRequestException(
        "Confidence is required and must be a number",
      );
    }
    if (dto.confidence < 0 || dto.confidence > 100) {
      throw new BadRequestException("Confidence must be between 0 and 100");
    }
  }

  /**
   * Validate update DTO
   */
  private validateUpdateDto(dto: UpdateHypothesisDto): void {
    if (dto.statement !== undefined) {
      if (
        typeof dto.statement !== "string" ||
        dto.statement.trim().length === 0
      ) {
        throw new BadRequestException("Statement must be a non-empty string");
      }
    }
    if (dto.confidence !== undefined) {
      if (typeof dto.confidence !== "number") {
        throw new BadRequestException("Confidence must be a number");
      }
      if (dto.confidence < 0 || dto.confidence > 100) {
        throw new BadRequestException("Confidence must be between 0 and 100");
      }
    }
  }
}

/**
 * Health controller for service health checks
 */
@Controller("health")
export class HealthController {
  constructor(private readonly hypothesisService: HypothesisService) {}

  /**
   * GET /health
   * Health check endpoint
   */
  @Get()
  health(): {
    status: string;
    service: string;
    timestamp: string;
    hypothesesCount: number;
  } {
    return {
      status: "healthy",
      service: "hypothesis-service",
      timestamp: new Date().toISOString(),
      hypothesesCount: this.hypothesisService.count(),
    };
  }
}
