import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  VERSION_NEUTRAL,
} from "@nestjs/common";
import { ApiTags, ApiOperation, ApiResponse } from "@nestjs/swagger";
import {
  HealthCheck,
  HealthCheckService,
  HealthCheckResult,
  HealthIndicatorResult,
  MemoryHealthIndicator,
  DiskHealthIndicator,
} from "@nestjs/terminus";
import { ConfigService } from "@nestjs/config";

/**
 * Health status enumeration
 */
enum HealthStatus {
  HEALTHY = "healthy",
  DEGRADED = "degraded",
  UNHEALTHY = "unhealthy",
}

/**
 * Basic health response
 */
interface BasicHealthResponse {
  status: HealthStatus;
  timestamp: string;
  version: string;
  uptime: number;
}

/**
 * Health Controller
 *
 * Provides comprehensive health check endpoints:
 * - Basic health check (liveness)
 * - Detailed readiness check
 * - Kubernetes-compatible probes
 */
@ApiTags("health")
@Controller({ path: "health", version: VERSION_NEUTRAL })
export class HealthController {
  private readonly startTime = Date.now();

  constructor(
    private readonly health: HealthCheckService,
    private readonly memory: MemoryHealthIndicator,
    private readonly disk: DiskHealthIndicator,
    private readonly config: ConfigService,
  ) {}

  /**
   * Basic Health Check
   * Returns simple health status for load balancers
   */
  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Basic health check",
    description: "Returns basic health status for load balancer health checks",
  })
  @ApiResponse({
    status: 200,
    description: "Service is healthy",
    schema: {
      type: "object",
      properties: {
        status: { type: "string", example: "healthy" },
        timestamp: { type: "string", example: "2024-01-01T00:00:00.000Z" },
        version: { type: "string", example: "1.0.0" },
        uptime: { type: "number", example: 12345 },
      },
    },
  })
  getHealth(): BasicHealthResponse {
    return {
      status: HealthStatus.HEALTHY,
      timestamp: new Date().toISOString(),
      version: "1.0.0",
      uptime: Math.floor((Date.now() - this.startTime) / 1000),
    };
  }

  /**
   * Liveness Probe
   * Indicates if the service is running
   */
  @Get("live")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Liveness probe",
    description: "Kubernetes liveness probe - indicates if service is running",
  })
  @ApiResponse({
    status: 200,
    description: "Service is alive",
    schema: {
      type: "object",
      properties: {
        status: { type: "string", example: "ok" },
        timestamp: { type: "string", example: "2024-01-01T00:00:00.000Z" },
      },
    },
  })
  @ApiResponse({
    status: 503,
    description: "Service is not responding",
  })
  getLiveness(): { status: string; timestamp: string } {
    return {
      status: "ok",
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Readiness Probe
   * Indicates if the service is ready to accept traffic
   */
  @Get("ready")
  @HttpCode(HttpStatus.OK)
  @HealthCheck()
  @ApiOperation({
    summary: "Readiness probe",
    description:
      "Kubernetes readiness probe - indicates if service can accept traffic",
  })
  @ApiResponse({
    status: 200,
    description: "Service is ready to accept traffic",
  })
  @ApiResponse({
    status: 503,
    description: "Service is not ready",
  })
  async getReadiness(): Promise<HealthCheckResult> {
    return this.health.check([
      // Memory check - heap should not exceed 500MB
      async (): Promise<HealthIndicatorResult> => {
        return this.memory.checkHeap("memory_heap", 500 * 1024 * 1024);
      },
      // Memory check - RSS should not exceed 1GB
      async (): Promise<HealthIndicatorResult> => {
        return this.memory.checkRSS("memory_rss", 1024 * 1024 * 1024);
      },
      // Disk check - should have at least 10% free space
      async (): Promise<HealthIndicatorResult> => {
        return this.disk.checkStorage("disk", {
          path: "/",
          thresholdPercent: 0.9, // Alert if more than 90% used
        });
      },
      // Custom application checks
      async (): Promise<HealthIndicatorResult> => {
        return this.checkApplicationHealth();
      },
    ]);
  }

  /**
   * Detailed Health Check
   * Returns comprehensive health information
   */
  @Get("details")
  @HttpCode(HttpStatus.OK)
  @HealthCheck()
  @ApiOperation({
    summary: "Detailed health check",
    description:
      "Returns comprehensive health information including all dependencies",
  })
  @ApiResponse({
    status: 200,
    description: "Detailed health information",
  })
  async getDetailedHealth(): Promise<HealthCheckResult> {
    const result = await this.health.check([
      // Memory checks
      async (): Promise<HealthIndicatorResult> => {
        return this.memory.checkHeap("memory_heap", 500 * 1024 * 1024);
      },
      async (): Promise<HealthIndicatorResult> => {
        return this.memory.checkRSS("memory_rss", 1024 * 1024 * 1024);
      },
      // Disk check
      async (): Promise<HealthIndicatorResult> => {
        return this.disk.checkStorage("disk", {
          path: "/",
          thresholdPercent: 0.9,
        });
      },
      // Application health
      async (): Promise<HealthIndicatorResult> => {
        return this.checkApplicationHealth();
      },
      // Service dependencies (placeholder for actual service checks)
      async (): Promise<HealthIndicatorResult> => {
        return this.checkServiceDependencies();
      },
    ]);

    // Add additional metadata
    return {
      ...result,
      info: {
        ...result.info,
        application: {
          status: "up",
          version: "1.0.0",
          environment: this.config.get<string>("NODE_ENV", "development"),
          uptime: Math.floor((Date.now() - this.startTime) / 1000),
          startTime: new Date(this.startTime).toISOString(),
        },
      },
    };
  }

  /**
   * Check application-specific health indicators
   */
  private async checkApplicationHealth(): Promise<HealthIndicatorResult> {
    const uptime = Math.floor((Date.now() - this.startTime) / 1000);
    const memoryUsage = process.memoryUsage();

    return {
      application: {
        status: "up",
        uptime,
        memory: {
          heapUsed: Math.round(memoryUsage.heapUsed / 1024 / 1024),
          heapTotal: Math.round(memoryUsage.heapTotal / 1024 / 1024),
          rss: Math.round(memoryUsage.rss / 1024 / 1024),
          external: Math.round(memoryUsage.external / 1024 / 1024),
        },
        nodeVersion: process.version,
        platform: process.platform,
      },
    };
  }

  /**
   * Check service dependencies
   * Placeholder for actual dependency checks (database, redis, etc.)
   */
  private async checkServiceDependencies(): Promise<HealthIndicatorResult> {
    // In production, this would check actual service connections
    // For now, return placeholder status
    return {
      dependencies: {
        status: "up",
        services: {
          database: {
            status: "up",
            message: "Placeholder - implement actual check",
          },
          redis: {
            status: "up",
            message: "Placeholder - implement actual check",
          },
          elasticsearch: {
            status: "up",
            message: "Placeholder - implement actual check",
          },
        },
      },
    };
  }
}
