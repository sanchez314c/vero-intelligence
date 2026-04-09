import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { PassportModule } from "@nestjs/passport";

import { AuthController } from "./controllers/auth.controller";
import { AuthService } from "./services/auth.service";
import { TokenService } from "./services/token.service";
import { PermissionService } from "./services/permission.service";
import { RoleService } from "./services/role.service";
import { JwtStrategy } from "./strategies/jwt.strategy";
import { LocalStrategy } from "./strategies/local.strategy";
import { JwtAuthGuard } from "./guards/jwt-auth.guard";
import { RolesGuard } from "./guards/roles.guard";
import {
  PermissionGuard,
  RolesAndPermissionsGuard,
  OrganizationGuard,
} from "./guards/permission.guard";

/**
 * Default JWT configuration
 */
const JWT_DEFAULT_SECRET = "aletheia-default-secret-change-in-production";
const JWT_DEFAULT_EXPIRY = "15m";

/**
 * AuthModule
 *
 * NestJS module providing complete authentication and authorization functionality:
 * - JWT-based authentication with access and refresh tokens
 * - Local (email/password) authentication strategy
 * - Role-based access control (RBAC)
 * - Password hashing with bcrypt
 * - Token refresh and revocation
 * - Password reset flow
 *
 * Usage:
 * ```typescript
 * import { AuthModule } from '@vero/auth';
 *
 * @Module({
 *   imports: [AuthModule],
 * })
 * export class AppModule {}
 * ```
 *
 * Configuration via environment variables:
 * - JWT_SECRET: Secret key for signing JWTs (required in production)
 * - JWT_REFRESH_SECRET: Separate secret for refresh tokens (optional)
 * - NODE_ENV: Set to 'production' for production mode
 */
@Module({
  imports: [
    // Passport module with default JWT strategy
    PassportModule.register({
      defaultStrategy: "jwt",
      session: false,
    }),

    // JWT module configuration
    JwtModule.registerAsync({
      useFactory: () => ({
        secret: process.env["JWT_SECRET"] || JWT_DEFAULT_SECRET,
        signOptions: {
          expiresIn: JWT_DEFAULT_EXPIRY,
          algorithm: "HS256",
        },
        verifyOptions: {
          algorithms: ["HS256"],
        },
      }),
    }),
  ],

  controllers: [AuthController],

  providers: [
    // Core services
    AuthService,
    TokenService,
    PermissionService,
    RoleService,

    // Passport strategies
    JwtStrategy,
    LocalStrategy,

    // Guards
    JwtAuthGuard,
    RolesGuard,
    PermissionGuard,
    RolesAndPermissionsGuard,
    OrganizationGuard,
  ],

  exports: [
    // Export services for use in other modules
    AuthService,
    TokenService,
    PermissionService,
    RoleService,

    // Export guards for use in other modules
    JwtAuthGuard,
    RolesGuard,
    PermissionGuard,
    RolesAndPermissionsGuard,
    OrganizationGuard,

    // Export JWT and Passport modules for token operations
    JwtModule,
    PassportModule,
  ],
})
export class AuthModule {}
