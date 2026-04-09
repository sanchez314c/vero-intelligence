import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
  NotFoundException,
} from "@nestjs/common";
import * as bcrypt from "bcrypt";
import { randomUUID, randomBytes } from "crypto";
import type {
  LoginDto,
  RegisterDto,
  UserResponse,
  TokenResponse,
  JwtPayload,
} from "../dto/index";
import { TokenService } from "./token.service";

/**
 * Password hashing configuration
 */
const BCRYPT_SALT_ROUNDS = 12;

/**
 * In-memory user storage
 * In production, this would use the SQLite database from packages/db
 */
interface StoredUser {
  id: string;
  email: string;
  passwordHash: string;
  firstName: string;
  lastName: string;
  organizationId: string;
  organizationName: string;
  role: "admin" | "manager" | "analyst" | "viewer";
  isActive: boolean;
  emailVerified: boolean;
  mfaEnabled: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

const users = new Map<string, StoredUser>();
const usersByEmail = new Map<string, string>();
const organizations = new Map<
  string,
  { id: string; name: string; inviteCode: string }
>();
const inviteCodes = new Map<string, string>();

/**
 * AuthService handles all authentication operations
 * - User registration and login
 * - Password hashing and validation
 * - Token generation via TokenService
 */
@Injectable()
export class AuthService {
  constructor(private readonly tokenService: TokenService) {}

  /**
   * Validates user credentials for login
   * @param email - User email
   * @param password - User password
   * @returns User data if credentials are valid
   * @throws UnauthorizedException if credentials are invalid
   */
  async validateUser(email: string, password: string): Promise<UserResponse> {
    const normalizedEmail = email.toLowerCase().trim();
    const userId = usersByEmail.get(normalizedEmail);

    if (!userId) {
      throw new UnauthorizedException("Invalid email or password");
    }

    const user = users.get(userId);
    if (!user) {
      throw new UnauthorizedException("Invalid email or password");
    }

    if (!user.isActive) {
      throw new UnauthorizedException("Account is deactivated");
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedException("Invalid email or password");
    }

    return this.toUserResponse(user);
  }

  /**
   * Authenticates user and generates tokens
   * @param loginDto - Login credentials
   * @returns Token response with access and refresh tokens
   */
  async login(loginDto: LoginDto): Promise<TokenResponse> {
    const user = await this.validateUser(loginDto.email, loginDto.password);

    const storedUser = users.get(user.id);
    if (storedUser) {
      storedUser.lastLoginAt = new Date().toISOString();
      storedUser.updatedAt = new Date().toISOString();
    }

    const accessToken = this.tokenService.generateAccessToken(user);
    const refreshToken = this.tokenService.generateRefreshToken(user);

    return {
      accessToken,
      refreshToken,
      expiresIn: this.tokenService.getAccessTokenExpiry(),
      tokenType: "Bearer",
      user: {
        ...user,
        lastLoginAt: storedUser?.lastLoginAt || null,
      },
    };
  }

  /**
   * Registers a new user
   * @param registerDto - Registration data
   * @returns Token response for the new user
   * @throws ConflictException if email already exists
   */
  async register(registerDto: RegisterDto): Promise<TokenResponse> {
    const normalizedEmail = registerDto.email.toLowerCase().trim();

    if (usersByEmail.has(normalizedEmail)) {
      throw new ConflictException("Email is already registered");
    }

    let organizationId: string;
    let organizationName: string;
    let userRole: "admin" | "manager" | "analyst" | "viewer" = "analyst";

    if (registerDto.inviteCode) {
      organizationId = inviteCodes.get(registerDto.inviteCode) || "";
      if (!organizationId) {
        throw new BadRequestException("Invalid invite code");
      }
      const org = organizations.get(organizationId);
      if (!org) {
        throw new BadRequestException("Organization not found");
      }
      organizationName = org.name;
    } else if (registerDto.organizationName) {
      organizationId = randomUUID();
      organizationName = registerDto.organizationName;
      const inviteCode = this.generateInviteCode();

      organizations.set(organizationId, {
        id: organizationId,
        name: organizationName,
        inviteCode,
      });
      inviteCodes.set(inviteCode, organizationId);

      userRole = "admin";
    } else {
      throw new BadRequestException(
        "Organization name or invite code is required",
      );
    }

    const passwordHash = await bcrypt.hash(
      registerDto.password,
      BCRYPT_SALT_ROUNDS,
    );

    const userId = randomUUID();
    const now = new Date().toISOString();

    const newUser: StoredUser = {
      id: userId,
      email: normalizedEmail,
      passwordHash,
      firstName: registerDto.firstName,
      lastName: registerDto.lastName,
      organizationId,
      organizationName,
      role: userRole,
      isActive: true,
      emailVerified: false,
      mfaEnabled: false,
      lastLoginAt: now,
      createdAt: now,
      updatedAt: now,
    };

    users.set(userId, newUser);
    usersByEmail.set(normalizedEmail, userId);

    const userResponse = this.toUserResponse(newUser);
    const accessToken = this.tokenService.generateAccessToken(userResponse);
    const refreshToken = this.tokenService.generateRefreshToken(userResponse);

    return {
      accessToken,
      refreshToken,
      expiresIn: this.tokenService.getAccessTokenExpiry(),
      tokenType: "Bearer",
      user: userResponse,
    };
  }

  /**
   * Logs out a user by revoking their refresh token
   * @param userId - User ID to logout
   * @param refreshToken - Optional refresh token to specifically revoke
   */
  async logout(userId: string, refreshToken?: string): Promise<void> {
    if (refreshToken) {
      this.tokenService.revokeRefreshToken(refreshToken);
    } else {
      this.tokenService.revokeAllUserTokens(userId);
    }
  }

  /**
   * Refreshes access token using a valid refresh token
   * @param refreshToken - Valid refresh token
   * @returns New token response
   */
  async refreshAccessToken(refreshToken: string): Promise<TokenResponse> {
    const payload = this.tokenService.verifyRefreshToken(refreshToken);

    const user = users.get(payload.sub);
    if (!user) {
      throw new UnauthorizedException("User not found");
    }

    if (!user.isActive) {
      throw new UnauthorizedException("Account is deactivated");
    }

    const userResponse = this.toUserResponse(user);
    const newAccessToken = this.tokenService.generateAccessToken(userResponse);
    const newRefreshToken =
      this.tokenService.generateRefreshToken(userResponse);

    this.tokenService.revokeRefreshToken(refreshToken);

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
      expiresIn: this.tokenService.getAccessTokenExpiry(),
      tokenType: "Bearer",
      user: userResponse,
    };
  }

  /**
   * Gets current user by ID
   * @param userId - User ID
   * @returns User data
   */
  async getCurrentUser(userId: string): Promise<UserResponse> {
    const user = users.get(userId);
    if (!user) {
      throw new NotFoundException("User not found");
    }
    return this.toUserResponse(user);
  }

  /**
   * Changes user password
   * @param userId - User ID
   * @param oldPassword - Current password
   * @param newPassword - New password
   */
  async changePassword(
    userId: string,
    oldPassword: string,
    newPassword: string,
  ): Promise<void> {
    const user = users.get(userId);
    if (!user) {
      throw new NotFoundException("User not found");
    }

    const isOldPasswordValid = await bcrypt.compare(
      oldPassword,
      user.passwordHash,
    );
    if (!isOldPasswordValid) {
      throw new UnauthorizedException("Current password is incorrect");
    }

    const newPasswordHash = await bcrypt.hash(newPassword, BCRYPT_SALT_ROUNDS);
    user.passwordHash = newPasswordHash;
    user.updatedAt = new Date().toISOString();

    this.tokenService.revokeAllUserTokens(userId);
  }

  /**
   * Initiates password reset process
   * @param email - User email
   * @returns Reset token (in production, would be sent via email)
   */
  async forgotPassword(
    email: string,
  ): Promise<{ message: string; resetToken?: string }> {
    const normalizedEmail = email.toLowerCase().trim();
    const userId = usersByEmail.get(normalizedEmail);

    // Always return success to prevent email enumeration
    if (!userId) {
      return {
        message:
          "If an account exists with this email, a password reset link has been sent",
      };
    }

    const user = users.get(userId);
    if (!user || !user.isActive) {
      return {
        message:
          "If an account exists with this email, a password reset link has been sent",
      };
    }

    const resetToken = this.tokenService.generatePasswordResetToken(userId);

    // In production, send email with reset link
    // For development, return the token directly
    return {
      message:
        "If an account exists with this email, a password reset link has been sent",
      resetToken:
        process.env["NODE_ENV"] === "development" ? resetToken : undefined,
    };
  }

  /**
   * Resets password using reset token
   * @param token - Password reset token
   * @param newPassword - New password
   */
  async resetPassword(token: string, newPassword: string): Promise<void> {
    const userId = this.tokenService.validatePasswordResetToken(token);

    const user = users.get(userId);
    if (!user) {
      throw new NotFoundException("User not found");
    }

    const newPasswordHash = await bcrypt.hash(newPassword, BCRYPT_SALT_ROUNDS);
    user.passwordHash = newPasswordHash;
    user.updatedAt = new Date().toISOString();

    this.tokenService.invalidatePasswordResetToken(token);
    this.tokenService.revokeAllUserTokens(userId);
  }

  /**
   * Validates JWT payload and returns user
   * Used by JWT strategy for token validation
   * @param payload - JWT payload
   * @returns User response if valid
   */
  async validateJwtPayload(payload: JwtPayload): Promise<UserResponse> {
    const user = users.get(payload.sub);
    if (!user) {
      throw new UnauthorizedException("User not found");
    }

    if (!user.isActive) {
      throw new UnauthorizedException("Account is deactivated");
    }

    return this.toUserResponse(user);
  }

  /**
   * Converts stored user to user response (removes sensitive data)
   * @param user - Stored user
   * @returns Sanitized user response
   */
  private toUserResponse(user: StoredUser): UserResponse {
    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      organizationId: user.organizationId,
      organizationName: user.organizationName,
      role: user.role,
      isActive: user.isActive,
      emailVerified: user.emailVerified,
      mfaEnabled: user.mfaEnabled,
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  /**
   * Generates a cryptographically secure random invite code for organizations
   * @returns 32-character hex invite code (128 bits of entropy)
   */
  private generateInviteCode(): string {
    return randomBytes(16).toString("hex");
  }
}
