import {
  Injectable,
  NestMiddleware,
  HttpException,
  HttpStatus,
  Logger,
  Inject,
  Optional,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Request, Response, NextFunction } from "express";

/**
 * In-memory rate limit store
 * For production, replace with Redis-based implementation
 */
interface RateLimitEntry {
  count: number;
  resetAt: number;
}

/**
 * Rate Limit Configuration
 */
interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
  message: string;
}

/**
 * Rate Limit Middleware
 *
 * Implements token bucket rate limiting with:
 * - Per-IP request tracking
 * - Configurable limits per route pattern
 * - Rate limit headers in responses
 * - Automatic cleanup of expired entries
 */
@Injectable()
export class RateLimitMiddleware implements NestMiddleware {
  private readonly logger = new Logger("RateLimit");
  private readonly store = new Map<string, RateLimitEntry>();
  private readonly cleanupInterval: NodeJS.Timeout;

  private readonly defaultConfig: RateLimitConfig = {
    windowMs: 60000, // 1 minute
    maxRequests: 100,
    message: "Too many requests, please try again later",
  };

  private readonly routeConfigs: Map<string, RateLimitConfig> = new Map([
    [
      "/api/v1/auth",
      {
        windowMs: 60000,
        maxRequests: 10,
        message: "Too many authentication attempts",
      },
    ],
    [
      "/api/v1/evidence/upload",
      {
        windowMs: 60000,
        maxRequests: 20,
        message: "Upload rate limit exceeded",
      },
    ],
    [
      "/api/v1/search",
      {
        windowMs: 60000,
        maxRequests: 50,
        message: "Search rate limit exceeded",
      },
    ],
  ]);

  constructor(
    @Optional()
    @Inject(ConfigService)
    private readonly configService?: ConfigService,
  ) {
    // Override defaults from config with fallback to env vars
    this.defaultConfig.maxRequests =
      this.configService?.get<number>("THROTTLE_LIMIT", 100) ??
      parseInt(process.env.THROTTLE_LIMIT || "100", 10);
    this.defaultConfig.windowMs =
      this.configService?.get<number>("THROTTLE_TTL", 60000) ??
      parseInt(process.env.THROTTLE_TTL || "60000", 10);

    // Cleanup expired entries every 5 minutes
    this.cleanupInterval = setInterval(() => this.cleanup(), 300000);
  }

  use(req: Request, res: Response, next: NextFunction): void {
    const clientKey = this.getClientKey(req);
    const config = this.getConfigForRoute(req.path);
    const now = Date.now();

    let entry = this.store.get(clientKey);

    // Initialize or reset expired entry
    if (!entry || entry.resetAt <= now) {
      entry = {
        count: 0,
        resetAt: now + config.windowMs,
      };
    }

    // Increment request count
    entry.count++;
    this.store.set(clientKey, entry);

    // Calculate remaining requests
    const remaining = Math.max(0, config.maxRequests - entry.count);
    const resetSeconds = Math.ceil((entry.resetAt - now) / 1000);

    // Set rate limit headers
    res.setHeader("X-RateLimit-Limit", config.maxRequests.toString());
    res.setHeader("X-RateLimit-Remaining", remaining.toString());
    res.setHeader(
      "X-RateLimit-Reset",
      Math.ceil(entry.resetAt / 1000).toString(),
    );

    // Check if rate limit exceeded
    if (entry.count > config.maxRequests) {
      this.logger.warn({
        type: "rate-limit-exceeded",
        clientKey,
        path: req.path,
        count: entry.count,
        limit: config.maxRequests,
        resetIn: `${resetSeconds}s`,
      });

      res.setHeader("Retry-After", resetSeconds.toString());

      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          error: "Too Many Requests",
          message: config.message,
          retryAfter: resetSeconds,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    next();
  }

  /**
   * Generate unique key for rate limiting
   * Uses IP address with optional user ID for authenticated requests
   */
  private getClientKey(req: Request): string {
    const ip = this.extractClientIp(req);
    const userId = (req as any).user?.["id"];
    const path = this.normalizePath(req.path);

    return userId ? `${ip}:${userId}:${path}` : `${ip}:anon:${path}`;
  }

  /**
   * Extract client IP from request.
   * Uses the LAST value in X-Forwarded-For when behind a trusted proxy,
   * which prevents client IP spoofing via crafted headers.
   * Falls back to direct socket address when no proxy headers are present.
   */
  private extractClientIp(req: Request): string {
    // Prefer the direct socket address as it cannot be spoofed
    const socketIp = req.socket?.remoteAddress;
    if (socketIp) {
      return socketIp;
    }

    // Only trust X-Forwarded-For when socket IP is not available (e.g. behind load balancer)
    const forwardedFor = req.headers["x-forwarded-for"];

    if (typeof forwardedFor === "string") {
      // Use the LAST entry (rightmost) which is set by the most recent trusted proxy
      const ips = forwardedFor.split(",").map((ip) => ip.trim());
      return ips[ips.length - 1] || "unknown";
    }

    if (Array.isArray(forwardedFor) && forwardedFor.length > 0) {
      const ips = forwardedFor[forwardedFor.length - 1]
        .split(",")
        .map((ip) => ip.trim());
      return ips[ips.length - 1] || "unknown";
    }

    return "unknown";
  }

  /**
   * Normalize path for rate limit grouping
   */
  private normalizePath(path: string): string {
    // Remove trailing slash
    const normalized =
      path.endsWith("/") && path !== "/" ? path.slice(0, -1) : path;

    // Group paths by first two segments for rate limiting
    const segments = normalized.split("/").filter(Boolean);
    return "/" + segments.slice(0, 3).join("/");
  }

  /**
   * Get rate limit config for specific route
   */
  private getConfigForRoute(path: string): RateLimitConfig {
    const normalizedPath = this.normalizePath(path);

    for (const [routePattern, config] of this.routeConfigs) {
      if (normalizedPath.startsWith(routePattern)) {
        return config;
      }
    }

    return this.defaultConfig;
  }

  /**
   * Cleanup expired entries from store
   */
  private cleanup(): void {
    const now = Date.now();
    let cleaned = 0;

    for (const [key, entry] of this.store) {
      if (entry.resetAt <= now) {
        this.store.delete(key);
        cleaned++;
      }
    }

    if (cleaned > 0) {
      this.logger.debug(`Cleaned ${cleaned} expired rate limit entries`);
    }
  }

  /**
   * Cleanup on module destroy
   */
  onModuleDestroy(): void {
    clearInterval(this.cleanupInterval);
    this.store.clear();
  }
}
