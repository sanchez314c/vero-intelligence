import {
  Controller,
  Post,
  Get,
  Body,
  HttpCode,
  HttpStatus,
  UseGuards,
  BadRequestException,
} from "@nestjs/common";
import { AuthService } from "../services/auth.service";
import {
  LoginDto,
  RegisterDto,
  TokenResponse,
  UserResponse,
  RefreshTokenDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  ChangePasswordDto,
  validateLoginDto,
  validateRegisterDto,
  validateRefreshTokenDto,
  validateForgotPasswordDto,
  validateResetPasswordDto,
  validateChangePasswordDto,
} from "../dto/index";
import { JwtAuthGuard, LocalAuthGuard } from "../guards/jwt-auth.guard";
import { Public } from "../decorators/public.decorator";
import { CurrentUser } from "../decorators/current-user.decorator";
import { ZodError } from "zod";

/**
 * Authentication Controller
 * Handles all authentication-related HTTP endpoints
 *
 * Endpoints:
 * - POST /auth/login - Login with email/password
 * - POST /auth/register - Register new user
 * - POST /auth/refresh - Refresh access token
 * - POST /auth/logout - Logout (invalidate refresh token)
 * - GET /auth/me - Get current user
 * - POST /auth/forgot-password - Request password reset
 * - POST /auth/reset-password - Reset password with token
 * - POST /auth/change-password - Change password (authenticated)
 */
@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /**
   * Login endpoint
   * Authenticates user with email and password, returns JWT tokens
   *
   * @param body - Login credentials (email, password)
   * @returns Token response with access/refresh tokens and user data
   */
  @Public()
  @UseGuards(LocalAuthGuard)
  @Post("login")
  @HttpCode(HttpStatus.OK)
  async login(@Body() body: unknown): Promise<TokenResponse> {
    try {
      const loginDto = validateLoginDto(body);
      return await this.authService.login(loginDto);
    } catch (error) {
      if (error instanceof ZodError) {
        throw new BadRequestException(this.formatZodError(error));
      }
      throw error;
    }
  }

  /**
   * Register endpoint
   * Creates new user account with organization (new or via invite)
   *
   * @param body - Registration data
   * @returns Token response with access/refresh tokens and user data
   */
  @Public()
  @Post("register")
  @HttpCode(HttpStatus.CREATED)
  async register(@Body() body: unknown): Promise<TokenResponse> {
    try {
      const registerDto = validateRegisterDto(body);
      return await this.authService.register(registerDto);
    } catch (error) {
      if (error instanceof ZodError) {
        throw new BadRequestException(this.formatZodError(error));
      }
      throw error;
    }
  }

  /**
   * Refresh token endpoint
   * Exchanges valid refresh token for new token pair
   *
   * @param body - Refresh token
   * @returns New token response
   */
  @Public()
  @Post("refresh")
  @HttpCode(HttpStatus.OK)
  async refreshToken(@Body() body: unknown): Promise<TokenResponse> {
    try {
      const { refreshToken } = validateRefreshTokenDto(body);
      return await this.authService.refreshAccessToken(refreshToken);
    } catch (error) {
      if (error instanceof ZodError) {
        throw new BadRequestException(this.formatZodError(error));
      }
      throw error;
    }
  }

  /**
   * Logout endpoint
   * Revokes the current refresh token
   *
   * @param user - Authenticated user from JWT
   * @param body - Optional refresh token to specifically revoke
   * @returns Success message
   */
  @UseGuards(JwtAuthGuard)
  @Post("logout")
  @HttpCode(HttpStatus.OK)
  async logout(
    @CurrentUser() user: UserResponse,
    @Body() body: { refreshToken?: string },
  ): Promise<{ message: string }> {
    await this.authService.logout(user.id, body.refreshToken);
    return { message: "Logout successful" };
  }

  /**
   * Get current user endpoint
   * Returns authenticated user's profile data
   *
   * @param user - Authenticated user from JWT
   * @returns User profile data
   */
  @UseGuards(JwtAuthGuard)
  @Get("me")
  async getCurrentUser(
    @CurrentUser() user: UserResponse,
  ): Promise<UserResponse> {
    return await this.authService.getCurrentUser(user.id);
  }

  /**
   * Forgot password endpoint
   * Initiates password reset process by generating reset token
   *
   * @param body - Email address
   * @returns Success message (always returns success to prevent email enumeration)
   */
  @Public()
  @Post("forgot-password")
  @HttpCode(HttpStatus.OK)
  async forgotPassword(
    @Body() body: unknown,
  ): Promise<{ message: string; resetToken?: string }> {
    try {
      const { email } = validateForgotPasswordDto(body);
      return await this.authService.forgotPassword(email);
    } catch (error) {
      if (error instanceof ZodError) {
        throw new BadRequestException(this.formatZodError(error));
      }
      throw error;
    }
  }

  /**
   * Reset password endpoint
   * Resets password using valid reset token
   *
   * @param body - Reset token and new password
   * @returns Success message
   */
  @Public()
  @Post("reset-password")
  @HttpCode(HttpStatus.OK)
  async resetPassword(@Body() body: unknown): Promise<{ message: string }> {
    try {
      const { token, password } = validateResetPasswordDto(body);
      await this.authService.resetPassword(token, password);
      return { message: "Password reset successful" };
    } catch (error) {
      if (error instanceof ZodError) {
        throw new BadRequestException(this.formatZodError(error));
      }
      throw error;
    }
  }

  /**
   * Change password endpoint
   * Allows authenticated user to change their password
   *
   * @param user - Authenticated user from JWT
   * @param body - Old and new passwords
   * @returns Success message
   */
  @UseGuards(JwtAuthGuard)
  @Post("change-password")
  @HttpCode(HttpStatus.OK)
  async changePassword(
    @CurrentUser() user: UserResponse,
    @Body() body: unknown,
  ): Promise<{ message: string }> {
    try {
      const { oldPassword, newPassword } = validateChangePasswordDto(body);
      await this.authService.changePassword(user.id, oldPassword, newPassword);
      return { message: "Password changed successfully" };
    } catch (error) {
      if (error instanceof ZodError) {
        throw new BadRequestException(this.formatZodError(error));
      }
      throw error;
    }
  }

  /**
   * Formats Zod validation errors into user-friendly message
   * @param error - ZodError instance
   * @returns Formatted error message
   */
  private formatZodError(error: ZodError): string {
    const messages = error.errors.map((e) => {
      const path = e.path.join(".");
      return path ? `${path}: ${e.message}` : e.message;
    });
    return messages.join("; ");
  }
}
