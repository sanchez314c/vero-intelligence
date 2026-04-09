import { Injectable, NestMiddleware, Inject, Optional } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Request, Response, NextFunction } from "express";

/**
 * CORS Middleware
 *
 * Provides granular CORS configuration with:
 * - Dynamic origin validation
 * - Preflight request handling
 * - Credentials support
 * - Custom header exposure
 */
@Injectable()
export class CorsMiddleware implements NestMiddleware {
  private readonly allowedOrigins: Set<string>;
  private readonly isDevelopment: boolean;

  constructor(
    @Optional()
    @Inject(ConfigService)
    private readonly configService?: ConfigService,
  ) {
    const defaultOrigins =
      process.env.CORS_ORIGINS ||
      "http://localhost:53000,http://localhost:51892";
    const origins =
      this.configService?.get<string>("CORS_ORIGINS", defaultOrigins) ||
      defaultOrigins;
    this.allowedOrigins = new Set(
      origins.split(",").map((origin) => origin.trim().toLowerCase()),
    );
    const nodeEnv =
      this.configService?.get<string>("NODE_ENV") || process.env.NODE_ENV;
    this.isDevelopment = nodeEnv === "development";
  }

  use(req: Request, res: Response, next: NextFunction): void {
    const origin = req.headers.origin;

    // Validate origin
    if (origin && this.isOriginAllowed(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Access-Control-Allow-Credentials", "true");
    }

    // Handle preflight requests
    if (req.method === "OPTIONS") {
      res.setHeader(
        "Access-Control-Allow-Methods",
        "GET, POST, PUT, PATCH, DELETE, OPTIONS",
      );
      res.setHeader(
        "Access-Control-Allow-Headers",
        [
          "Content-Type",
          "Authorization",
          "X-Request-ID",
          "X-Correlation-ID",
          "X-Client-Version",
          "Accept",
          "Accept-Language",
          "Accept-Encoding",
        ].join(", "),
      );
      res.setHeader(
        "Access-Control-Expose-Headers",
        [
          "X-Request-ID",
          "X-Correlation-ID",
          "X-RateLimit-Limit",
          "X-RateLimit-Remaining",
          "X-RateLimit-Reset",
          "Content-Disposition",
        ].join(", "),
      );
      res.setHeader("Access-Control-Max-Age", "86400");
      res.status(204).end();
      return;
    }

    // Set exposed headers for non-preflight requests
    res.setHeader(
      "Access-Control-Expose-Headers",
      [
        "X-Request-ID",
        "X-Correlation-ID",
        "X-RateLimit-Limit",
        "X-RateLimit-Remaining",
        "X-RateLimit-Reset",
        "Content-Disposition",
      ].join(", "),
    );

    next();
  }

  /**
   * Validate if origin is allowed
   * In development mode, allows localhost variants
   */
  private isOriginAllowed(origin: string): boolean {
    const normalizedOrigin = origin.toLowerCase();

    // Check exact match
    if (this.allowedOrigins.has(normalizedOrigin)) {
      return true;
    }

    // In development, allow localhost variants
    if (this.isDevelopment) {
      const localhostPatterns = [
        /^https?:\/\/localhost(:\d+)?$/,
        /^https?:\/\/127\.0\.0\.1(:\d+)?$/,
        /^https?:\/\/\[::1\](:\d+)?$/,
      ];

      return localhostPatterns.some((pattern) =>
        pattern.test(normalizedOrigin),
      );
    }

    // Check wildcard patterns (e.g., *.aletheia.dev)
    for (const allowed of this.allowedOrigins) {
      if (allowed.startsWith("*.")) {
        const domain = allowed.slice(2);
        if (normalizedOrigin.endsWith(domain)) {
          return true;
        }
      }
    }

    return false;
  }
}
