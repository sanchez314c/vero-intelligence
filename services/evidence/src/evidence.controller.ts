import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  Query,
  HttpCode,
  HttpStatus,
  UseGuards,
} from "@nestjs/common";
import {
  EvidenceService,
  Evidence,
  CreateEvidenceDto,
  EvidenceType,
  EvidenceStatus,
} from "./evidence.service";
// NOTE: When this service is integrated behind the Gateway, the JwtAuthGuard
// from the auth service should be applied here. The guard below is a placeholder
// that enforces the pattern; replace with the shared guard from @vero/auth when available.
// For now the Gateway's JWT middleware protects all routed traffic.

/**
 * Response wrapper interface
 */
interface ApiResponse<T> {
  success: boolean;
  data: T;
  timestamp: string;
  message?: string;
}

/**
 * Health check response interface
 */
interface HealthCheckResponse {
  status: string;
  service: string;
  version: string;
  uptime: number;
  timestamp: string;
}

/**
 * Evidence Controller
 *
 * REST API controller for evidence management operations.
 * Provides CRUD endpoints for evidence items with file upload simulation.
 */
@Controller("evidence")
export class EvidenceController {
  private readonly startTime: number;

  constructor(private readonly evidenceService: EvidenceService) {
    this.startTime = Date.now();
  }

  /**
   * Wrap response in standard API format
   */
  private wrapResponse<T>(data: T, message?: string): ApiResponse<T> {
    return {
      success: true,
      data,
      timestamp: new Date().toISOString(),
      message,
    };
  }

  /**
   * GET /evidence/health
   * Health check endpoint for service monitoring
   */
  @Get("health")
  healthCheck(): HealthCheckResponse {
    return {
      status: "operational",
      service: "evidence-service",
      version: "0.0.1",
      uptime: Math.floor((Date.now() - this.startTime) / 1000),
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * GET /evidence/stats
   * Get evidence statistics
   */
  @Get("stats")
  getStatistics(): ApiResponse<{
    total: number;
    byType: Record<string, number>;
    byStatus: Record<string, number>;
  }> {
    const stats = this.evidenceService.getStatistics();
    return this.wrapResponse(stats, "Evidence statistics retrieved");
  }

  /**
   * GET /evidence
   * List all evidence with optional filtering
   */
  @Get()
  findAll(
    @Query("type") type?: EvidenceType,
    @Query("status") status?: EvidenceStatus,
    @Query("caseId") caseId?: string,
    @Query("tags") tags?: string,
  ): ApiResponse<Evidence[]> {
    let evidence: Evidence[];

    if (type || status || caseId || tags) {
      evidence = this.evidenceService.search({
        type,
        status,
        caseId,
        tags: tags ? tags.split(",") : undefined,
      });
    } else {
      evidence = this.evidenceService.findAll();
    }

    return this.wrapResponse(
      evidence,
      `Retrieved ${evidence.length} evidence items`,
    );
  }

  /**
   * GET /evidence/:id
   * Get evidence by ID
   */
  @Get(":id")
  findById(@Param("id") id: string): ApiResponse<Evidence> {
    const evidence = this.evidenceService.findById(id);
    return this.wrapResponse(evidence, "Evidence retrieved successfully");
  }

  /**
   * POST /evidence
   * Create new evidence (simulates file upload)
   *
   * In production, this would handle multipart/form-data with actual file upload.
   * For this implementation, we simulate the file metadata.
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() createDto: CreateEvidenceDto): ApiResponse<Evidence> {
    const evidence = this.evidenceService.create(createDto);
    return this.wrapResponse(evidence, "Evidence created successfully");
  }

  /**
   * POST /evidence/upload
   * Simulated file upload endpoint
   *
   * Accepts file metadata and simulates the upload process.
   * In production, integrate with @nestjs/platform-express and Multer.
   */
  @Post("upload")
  @HttpCode(HttpStatus.CREATED)
  uploadFile(
    @Body()
    uploadDto: {
      name: string;
      description?: string;
      type?: EvidenceType;
      fileName: string;
      fileSize: number;
      mimeType: string;
      fileContent?: string; // Base64 encoded content (simulated)
      caseId?: string;
      uploadedBy: string;
      tags?: string[];
    },
  ): ApiResponse<Evidence> {
    // Simulate file processing
    const evidence = this.evidenceService.create({
      name: uploadDto.name,
      description: uploadDto.description,
      type: uploadDto.type,
      fileName: uploadDto.fileName,
      fileSize: uploadDto.fileSize,
      mimeType: uploadDto.mimeType,
      metadata: {
        originalUpload: true,
        processedAt: new Date().toISOString(),
        hasContent: !!uploadDto.fileContent,
      },
      caseId: uploadDto.caseId,
      uploadedBy: uploadDto.uploadedBy,
      tags: uploadDto.tags,
    });

    return this.wrapResponse(
      evidence,
      `File '${uploadDto.fileName}' uploaded successfully`,
    );
  }

  /**
   * DELETE /evidence/:id
   * Delete evidence by ID
   */
  @Delete(":id")
  @HttpCode(HttpStatus.OK)
  delete(
    @Param("id") id: string,
  ): ApiResponse<{ deleted: boolean; id: string }> {
    const result = this.evidenceService.delete(id);
    return this.wrapResponse(result, `Evidence '${id}' deleted successfully`);
  }
}
