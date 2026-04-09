import { Injectable, NestMiddleware, Logger } from "@nestjs/common";
import { Request, Response, NextFunction } from "express";
import { v4 as uuidv4 } from "uuid";

/**
 * Extended Request interface with correlation tracking
 */
export interface TrackedRequest extends Request {
  correlationId: string;
  requestId: string;
  startTime: number;
}

/**
 * Request Logger Middleware
 *
 * Provides comprehensive request/response logging with:
 * - Correlation ID tracking for distributed tracing
 * - Request ID generation for individual request tracking
 * - Performance timing measurements
 * - Structured logging output
 */
@Injectable()
export class RequestLoggerMiddleware implements NestMiddleware {
  private readonly logger = new Logger("HTTP");

  use(req: TrackedRequest, res: Response, next: NextFunction): void {
    // Generate or extract correlation ID for distributed tracing
    const correlationId =
      (req.headers["x-correlation-id"] as string) || uuidv4();
    const requestId = uuidv4();

    // Attach tracking data to request
    req.correlationId = correlationId;
    req.requestId = requestId;
    req.startTime = Date.now();

    // Set response headers for tracking
    res.setHeader("X-Correlation-ID", correlationId);
    res.setHeader("X-Request-ID", requestId);

    // Extract client information
    const clientIp = this.extractClientIp(req);
    const userAgent = req.headers["user-agent"] || "unknown";
    const contentLength = req.headers["content-length"] || "0";

    // Log incoming request
    this.logger.log({
      type: "request",
      correlationId,
      requestId,
      method: req.method,
      path: req.originalUrl || req.url,
      clientIp,
      userAgent: this.truncate(userAgent, 100),
      contentLength: parseInt(contentLength, 10),
      timestamp: new Date().toISOString(),
    });

    // Capture response data on finish
    res.on("finish", () => {
      const duration = Date.now() - req.startTime;
      const logLevel = this.getLogLevel(res.statusCode);

      this.logger[logLevel]({
        type: "response",
        correlationId,
        requestId,
        method: req.method,
        path: req.originalUrl || req.url,
        statusCode: res.statusCode,
        statusMessage: res.statusMessage,
        contentLength: res.getHeader("content-length") || 0,
        duration: `${duration}ms`,
        timestamp: new Date().toISOString(),
      });

      // Log slow requests as warnings
      if (duration > 5000) {
        this.logger.warn({
          type: "slow-request",
          correlationId,
          requestId,
          method: req.method,
          path: req.originalUrl || req.url,
          duration: `${duration}ms`,
          threshold: "5000ms",
        });
      }
    });

    // Handle request errors
    res.on("error", (error: Error) => {
      this.logger.error({
        type: "response-error",
        correlationId,
        requestId,
        method: req.method,
        path: req.originalUrl || req.url,
        error: error.message,
        stack: error.stack,
        timestamp: new Date().toISOString(),
      });
    });

    next();
  }

  /**
   * Extract client IP from various headers
   * Supports proxied requests via X-Forwarded-For
   */
  private extractClientIp(req: Request): string {
    const forwardedFor = req.headers["x-forwarded-for"];

    if (typeof forwardedFor === "string") {
      return forwardedFor.split(",")[0].trim();
    }

    if (Array.isArray(forwardedFor) && forwardedFor.length > 0) {
      return forwardedFor[0].split(",")[0].trim();
    }

    return (
      (req.headers["x-real-ip"] as string) ||
      req.socket?.remoteAddress ||
      "unknown"
    );
  }

  /**
   * Determine log level based on HTTP status code
   */
  private getLogLevel(statusCode: number): "log" | "warn" | "error" {
    if (statusCode >= 500) return "error";
    if (statusCode >= 400) return "warn";
    return "log";
  }

  /**
   * Truncate strings for log output
   */
  private truncate(str: string, maxLength: number): string {
    if (str.length <= maxLength) return str;
    return `${str.substring(0, maxLength)}...`;
  }
}
