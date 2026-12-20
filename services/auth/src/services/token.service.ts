import { Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { randomBytes, createHash } from "crypto";
import type { JwtPayload, UserResponse } from "../dto/index";

/**
 * Token configuration constants
 */
const ACCESS_TOKEN_EXPIRY = "15m";
const REFRESH_TOKEN_EXPIRY = "7d";
const ACCESS_TOKEN_EXPIRY_SECONDS = 15 * 60;
const REFRESH_TOKEN_EXPIRY_SECONDS = 7 * 24 * 60 * 60;

/**
 * In-memory token blacklist for revoked refresh tokens
 * In production, this would be stored in the cache layer (LRU cache)
 */
const tokenBlacklist = new Map<string, number>();

/**
 * Password reset tokens storage
 * Maps token hash to { userId, expiresAt }
 */
const resetTokens = new Map<string, { userId: string; expiresAt: number }>();

/**
 * TokenService handles all JWT token operations
 * - Access token generation and verification
 * - Refresh token generation and verification
 * - Token revocation and blacklisting
 */
@Injectable()
export class TokenService {
  constructor(private readonly jwtService: JwtService) {}

  /**
   * Generates a short-lived access token (15 minutes)
   * @param user - User data to encode in token
   * @returns JWT access token string
   */
  generateAccessToken(user: UserResponse): string {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      organizationId: user.organizationId,
      role: user.role,
    };

    return this.jwtService.sign(payload, {
      expiresIn: ACCESS_TOKEN_EXPIRY,
      secret: this.getJwtSecret(),
    });
  }

  /**
   * Generates a long-lived refresh token (7 days)
   * @param user - User data to encode in token
   * @returns JWT refresh token string
   */
  generateRefreshToken(user: UserResponse): string {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      organizationId: user.organizationId,
      role: user.role,
    };

    return this.jwtService.sign(payload, {
      expiresIn: REFRESH_TOKEN_EXPIRY,
      secret: this.getRefreshTokenSecret(),
    });
  }

  /**
   * Verifies and decodes an access token
   * @param token - JWT access token to verify
   * @returns Decoded JWT payload
   * @throws UnauthorizedException if token is invalid or expired
   */
  verifyAccessToken(token: string): JwtPayload {
    try {
      const payload = this.jwtService.verify<JwtPayload>(token, {
        secret: this.getJwtSecret(),
      });
      return payload;
    } catch (error) {
      if (error instanceof Error) {
        if (error.name === "TokenExpiredError") {
          throw new UnauthorizedException("Access token has expired");
        }
        if (error.name === "JsonWebTokenError") {
          throw new UnauthorizedException("Invalid access token");
        }
      }
      throw new UnauthorizedException("Token verification failed");
    }
  }

  /**
   * Verifies and decodes a refresh token
   * Checks if token is blacklisted before verification
   * @param token - JWT refresh token to verify
   * @returns Decoded JWT payload
   * @throws UnauthorizedException if token is invalid, expired, or revoked
   */
  verifyRefreshToken(token: string): JwtPayload {
    const tokenHash = this.hashToken(token);

    if (this.isTokenBlacklisted(tokenHash)) {
      throw new UnauthorizedException("Refresh token has been revoked");
    }

    try {
      const payload = this.jwtService.verify<JwtPayload>(token, {
        secret: this.getRefreshTokenSecret(),
      });
      return payload;
    } catch (error) {
      if (error instanceof Error) {
        if (error.name === "TokenExpiredError") {
          throw new UnauthorizedException("Refresh token has expired");
        }
        if (error.name === "JsonWebTokenError") {
          throw new UnauthorizedException("Invalid refresh token");
        }
      }
      throw new UnauthorizedException("Token verification failed");
    }
  }

  /**
   * Revokes a refresh token by adding it to the blacklist
   * @param token - Refresh token to revoke
   */
  revokeRefreshToken(token: string): void {
    const tokenHash = this.hashToken(token);
    const expiresAt = Date.now() + REFRESH_TOKEN_EXPIRY_SECONDS * 1000;
    tokenBlacklist.set(tokenHash, expiresAt);

    this.cleanupExpiredBlacklistEntries();
  }

  /**
   * Revokes all refresh tokens for a user by storing a revocation timestamp.
   * Any token whose iat (issued-at) is before this timestamp is considered revoked.
   * This covers tokens that cannot be individually enumerated (e.g. after password change).
   * NOTE: Access tokens (15m window) are short-lived and will expire naturally.
   * For instant access token revocation, a distributed cache (Redis) is required in production.
   * @param userId - User ID whose tokens should be revoked
   */
  revokeAllUserTokens(userId: string): void {
    const revokeKey = `user_revoke:${userId}`;
    // Store the current timestamp; tokens issued before this time are invalid
    const expiresAt = Date.now() + REFRESH_TOKEN_EXPIRY_SECONDS * 1000;
    tokenBlacklist.set(revokeKey, expiresAt);
  }

  /**
   * Checks if a user's tokens have been globally revoked (e.g. after password change/logout-all)
   * @param userId - User ID to check
   * @param tokenIssuedAt - Unix timestamp (seconds) when the token was issued
   * @returns True if the token was issued before the revocation event
   */
  isUserTokenRevoked(userId: string, tokenIssuedAt: number): boolean {
    const revokeKey = `user_revoke:${userId}`;
    const revokeTimestamp = tokenBlacklist.get(revokeKey);
    if (!revokeTimestamp) {
      return false;
    }
    // revokeTimestamp is stored as expiresAt (future time), so we convert back:
    // revocation happened at (revokeTimestamp - REFRESH_TOKEN_EXPIRY_SECONDS * 1000)
    const revokedAt = revokeTimestamp - REFRESH_TOKEN_EXPIRY_SECONDS * 1000;
    return tokenIssuedAt * 1000 < revokedAt;
  }

  /**
   * Generates a password reset token
   * @param userId - User ID for the reset token
   * @returns Reset token string
   */
  generatePasswordResetToken(userId: string): string {
    const token = randomBytes(32).toString("hex");
    const tokenHash = this.hashToken(token);
    const expiresAt = Date.now() + 60 * 60 * 1000; // 1 hour expiry

    resetTokens.set(tokenHash, { userId, expiresAt });

    return token;
  }

  /**
   * Validates a password reset token
   * @param token - Reset token to validate
   * @returns User ID if valid
   * @throws UnauthorizedException if token is invalid or expired
   */
  validatePasswordResetToken(token: string): string {
    const tokenHash = this.hashToken(token);
    const tokenData = resetTokens.get(tokenHash);

    if (!tokenData) {
      throw new UnauthorizedException("Invalid or expired reset token");
    }

    if (Date.now() > tokenData.expiresAt) {
      resetTokens.delete(tokenHash);
      throw new UnauthorizedException("Reset token has expired");
    }

    return tokenData.userId;
  }

  /**
   * Invalidates a password reset token after use
   * @param token - Reset token to invalidate
   */
  invalidatePasswordResetToken(token: string): void {
    const tokenHash = this.hashToken(token);
    resetTokens.delete(tokenHash);
  }

  /**
   * Gets the access token expiry time in seconds
   * @returns Expiry time in seconds
   */
  getAccessTokenExpiry(): number {
    return ACCESS_TOKEN_EXPIRY_SECONDS;
  }

  /**
   * Gets the refresh token expiry time in seconds
   * @returns Expiry time in seconds
   */
  getRefreshTokenExpiry(): number {
    return REFRESH_TOKEN_EXPIRY_SECONDS;
  }

  /**
   * Gets JWT secret from environment
   * @returns JWT secret string
   */
  private getJwtSecret(): string {
    const secret = process.env["JWT_SECRET"];
    if (!secret) {
      throw new Error("JWT_SECRET environment variable is not set");
    }
    return secret;
  }

  /**
   * Gets refresh token secret from environment.
   * JWT_REFRESH_SECRET must be set independently of JWT_SECRET for security.
   * Falls back to JWT_SECRET with suffix only in development; warns loudly in production.
   * @returns Refresh token secret string
   */
  private getRefreshTokenSecret(): string {
    const explicit = process.env["JWT_REFRESH_SECRET"];
    if (explicit) {
      return explicit;
    }
    if (process.env["NODE_ENV"] === "production") {
      throw new Error(
        "JWT_REFRESH_SECRET environment variable must be set in production. " +
          "Using a derived secret from JWT_SECRET is insecure.",
      );
    }
    // Development fallback only — not suitable for production
    return `${this.getJwtSecret()}_refresh`;
  }

  /**
   * Creates a SHA-256 hash of a token for blacklist storage
   * @param token - Token to hash
   * @returns Hashed token string
   */
  private hashToken(token: string): string {
    return createHash("sha256").update(token).digest("hex");
  }

  /**
   * Checks if a token hash is in the blacklist
   * @param tokenHash - Hashed token to check
   * @returns True if token is blacklisted
   */
  private isTokenBlacklisted(tokenHash: string): boolean {
    const expiresAt = tokenBlacklist.get(tokenHash);
    if (!expiresAt) {
      return false;
    }

    if (Date.now() > expiresAt) {
      tokenBlacklist.delete(tokenHash);
      return false;
    }

    return true;
  }

  /**
   * Removes expired entries from the blacklist
   * Called periodically to prevent memory bloat
   */
  private cleanupExpiredBlacklistEntries(): void {
    const now = Date.now();
    for (const [key, expiresAt] of tokenBlacklist.entries()) {
      if (now > expiresAt) {
        tokenBlacklist.delete(key);
      }
    }
  }
}
