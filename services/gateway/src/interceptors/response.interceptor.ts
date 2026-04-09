import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from "@nestjs/common";
import { Observable } from "rxjs";
import { map } from "rxjs/operators";
import { Request } from "express";
import { TrackedRequest } from "../middleware/request-logger.middleware";

/**
 * Standard API response wrapper
 */
interface ApiResponse<T> {
  success: boolean;
  data: T;
  meta: ResponseMeta;
}

/**
 * Response metadata
 */
interface ResponseMeta {
  timestamp: string;
  path: string;
  version: string;
  correlationId?: string;
  requestId?: string;
  pagination?: PaginationMeta;
}

/**
 * Pagination metadata
 */
interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
}

/**
 * Paginated data structure
 */
interface PaginatedData<T> {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
  };
}

/**
 * Response Interceptor
 *
 * Transforms all successful responses into a standardized format:
 * - Wraps data in consistent structure
 * - Adds metadata (timestamps, correlation IDs)
 * - Handles pagination metadata
 * - Preserves raw responses for specific routes
 */
@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<
  T,
  ApiResponse<T>
> {
  private readonly logger = new Logger("ResponseInterceptor");

  // Routes that should not be wrapped
  private readonly excludedRoutes = [
    "/health",
    "/health/ready",
    "/health/live",
    "/api/docs",
    "/api/docs-json",
  ];

  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<ApiResponse<T>> {
    const request = context.switchToHttp().getRequest<TrackedRequest>();
    const path = request.originalUrl || request.url;

    // Skip transformation for excluded routes
    if (this.shouldExclude(path)) {
      return next.handle();
    }

    return next
      .handle()
      .pipe(map((data) => this.transformResponse(data, request)));
  }

  /**
   * Transform response data into standard format
   */
  private transformResponse(data: T, request: TrackedRequest): ApiResponse<T> {
    const path = request.originalUrl || request.url;

    const meta: ResponseMeta = {
      timestamp: new Date().toISOString(),
      path,
      version: "v1",
      correlationId: request.correlationId,
      requestId: request.requestId,
    };

    // Handle paginated responses
    if (this.isPaginatedResponse(data)) {
      const paginatedData = data as unknown as PaginatedData<unknown>;
      meta.pagination = this.buildPaginationMeta(paginatedData.pagination);

      return {
        success: true,
        data: paginatedData.items as T,
        meta,
      };
    }

    // Handle null/undefined responses
    if (data === null || data === undefined) {
      return {
        success: true,
        data: null as T,
        meta,
      };
    }

    return {
      success: true,
      data,
      meta,
    };
  }

  /**
   * Check if response contains pagination data
   */
  private isPaginatedResponse(data: unknown): boolean {
    if (!data || typeof data !== "object") {
      return false;
    }

    const obj = data as Record<string, unknown>;
    return (
      "items" in obj &&
      Array.isArray(obj.items) &&
      "pagination" in obj &&
      typeof obj.pagination === "object"
    );
  }

  /**
   * Build pagination metadata from response
   */
  private buildPaginationMeta(pagination: {
    page: number;
    limit: number;
    total: number;
  }): PaginationMeta {
    const { page, limit, total } = pagination;
    const totalPages = Math.ceil(total / limit);

    return {
      page,
      limit,
      total,
      totalPages,
      hasNext: page < totalPages,
      hasPrevious: page > 1,
    };
  }

  /**
   * Check if route should be excluded from transformation
   */
  private shouldExclude(path: string): boolean {
    const normalizedPath = path.split("?")[0]; // Remove query params

    return this.excludedRoutes.some(
      (route) =>
        normalizedPath === route ||
        normalizedPath.startsWith(route + "/") ||
        normalizedPath.endsWith(route),
    );
  }
}
