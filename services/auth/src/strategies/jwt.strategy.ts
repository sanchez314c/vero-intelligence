import { Injectable, UnauthorizedException } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import type { JwtPayload, UserResponse } from "../dto/index";
import { AuthService } from "../services/auth.service";

/**
 * JWT Strategy for Passport authentication
 * Extracts and validates JWT from Authorization header
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, "jwt") {
  constructor(private readonly authService: AuthService) {
    const jwtSecret = process.env["JWT_SECRET"];
    if (!jwtSecret) {
      throw new Error("JWT_SECRET environment variable is not set");
    }

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: jwtSecret,
      algorithms: ["HS256"],
    });
  }

  /**
   * Validates JWT payload and returns user data
   * Called by Passport after token verification
   * @param payload - Decoded JWT payload
   * @returns User response if token is valid
   * @throws UnauthorizedException if user not found or inactive
   */
  async validate(payload: JwtPayload): Promise<UserResponse> {
    if (
      !payload.sub ||
      !payload.email ||
      !payload.organizationId ||
      !payload.role
    ) {
      throw new UnauthorizedException("Invalid token payload");
    }

    try {
      const user = await this.authService.validateJwtPayload(payload);
      return user;
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException("Token validation failed");
    }
  }
}
