import { Injectable, UnauthorizedException } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { Strategy } from "passport-local";
import type { UserResponse } from "../dto/index";
import { AuthService } from "../services/auth.service";

/**
 * Local Strategy for username/password authentication
 * Used for initial login before JWT tokens are issued
 */
@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy, "local") {
  constructor(private readonly authService: AuthService) {
    super({
      usernameField: "email",
      passwordField: "password",
    });
  }

  /**
   * Validates user credentials
   * Called by Passport when using LocalAuthGuard
   * @param email - User email address
   * @param password - User password
   * @returns User response if credentials are valid
   * @throws UnauthorizedException if credentials are invalid
   */
  async validate(email: string, password: string): Promise<UserResponse> {
    if (!email || !password) {
      throw new UnauthorizedException("Email and password are required");
    }

    try {
      const user = await this.authService.validateUser(email, password);
      return user;
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException("Authentication failed");
    }
  }
}
