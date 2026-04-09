import {
  Injectable,
  ExecutionContext,
  UnauthorizedException,
} from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";
import { Reflector } from "@nestjs/core";
import { Observable } from "rxjs";

/**
 * Metadata key for public routes that bypass authentication
 */
export const IS_PUBLIC_KEY = "isPublic";

/**
 * JWT Authentication Guard
 * Extends Passport's AuthGuard to provide JWT-based authentication
 * Supports public routes via @Public() decorator
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard("jwt") {
  constructor(private reflector: Reflector) {
    super();
  }

  /**
   * Determines if the request can be activated
   * Checks for public route metadata before requiring authentication
   * @param context - Execution context
   * @returns Boolean or Promise/Observable of boolean
   */
  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    return super.canActivate(context);
  }

  /**
   * Handles authentication request
   * Provides detailed error messages for authentication failures
   * @param err - Error from authentication process
   * @param user - Authenticated user or false
   * @param info - Additional info from Passport
   * @returns User if authenticated
   * @throws UnauthorizedException with specific error message
   */
  handleRequest<TUser = unknown>(
    err: Error | null,
    user: TUser | false,
    info: { message?: string; name?: string } | undefined,
  ): TUser {
    if (err) {
      throw err;
    }

    if (!user) {
      const message = this.getErrorMessage(info);
      throw new UnauthorizedException(message);
    }

    return user;
  }

  /**
   * Extracts appropriate error message from Passport info
   * @param info - Passport info object
   * @returns Human-readable error message
   */
  private getErrorMessage(
    info: { message?: string; name?: string } | undefined,
  ): string {
    if (!info) {
      return "Authentication required";
    }

    switch (info.name) {
      case "TokenExpiredError":
        return "Access token has expired";
      case "JsonWebTokenError":
        return "Invalid access token";
      case "NotBeforeError":
        return "Token not yet valid";
      default:
        return info.message || "Authentication failed";
    }
  }
}

/**
 * Local Authentication Guard
 * Used for username/password login endpoint
 */
@Injectable()
export class LocalAuthGuard extends AuthGuard("local") {
  /**
   * Handles authentication request for local strategy
   * @param err - Error from authentication process
   * @param user - Authenticated user or false
   * @param info - Additional info from Passport
   * @returns User if authenticated
   * @throws UnauthorizedException with specific error message
   */
  handleRequest<TUser = unknown>(
    err: Error | null,
    user: TUser | false,
    info: { message?: string } | undefined,
  ): TUser {
    if (err) {
      throw err;
    }

    if (!user) {
      throw new UnauthorizedException(
        info?.message || "Invalid email or password",
      );
    }

    return user;
  }
}
