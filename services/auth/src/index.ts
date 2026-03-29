/**
 * @vero/auth
 *
 * Authentication and Authorization Service for the Vero platform.
 *
 * Provides:
 * - JWT-based authentication with access and refresh tokens
 * - Local (email/password) authentication
 * - Role-based access control (RBAC)
 * - Password hashing with bcrypt (12 rounds)
 * - Token refresh and revocation
 * - Password reset flow
 *
 * @example
 * ```typescript
 * // Import the module in your app
 * import { AuthModule } from '@vero/auth';
 *
 * @Module({
 *   imports: [AuthModule],
 * })
 * export class AppModule {}
 *
 * // Protect routes with guards
 * import { JwtAuthGuard, Roles, RolesGuard } from '@vero/auth';
 *
 * @UseGuards(JwtAuthGuard, RolesGuard)
 * @Roles('admin', 'analyst')
 * @Controller('cases')
 * export class CasesController {}
 *
 * // Use decorators
 * import { Public, CurrentUser } from '@vero/auth';
 *
 * @Public()
 * @Get('health')
 * healthCheck() {}
 *
 * @Get('profile')
 * getProfile(@CurrentUser() user: UserResponse) {}
 * ```
 */

// Module
export { AuthModule } from "./auth.module";

// Services
export { AuthService } from "./services/auth.service";
export { TokenService } from "./services/token.service";
export {
  PermissionService,
  type CaseAssignment,
  type UserContext,
  type PermissionCheckResult,
} from "./services/permission.service";
export { RoleService, type CustomRole } from "./services/role.service";

// Controllers
export { AuthController } from "./controllers/auth.controller";

// Strategies
export { JwtStrategy } from "./strategies/jwt.strategy";
export { LocalStrategy } from "./strategies/local.strategy";

// Guards
export {
  JwtAuthGuard,
  LocalAuthGuard,
  IS_PUBLIC_KEY,
} from "./guards/jwt-auth.guard";
export { RolesGuard, UserRoles, type UserRoleType } from "./guards/roles.guard";
export {
  PermissionGuard,
  RolesAndPermissionsGuard,
  OrganizationGuard,
  createPermissionGuard,
  type AuthenticatedUser,
  type AuthenticatedRequest,
  type PermissionGuardOptions,
} from "./guards/permission.guard";

// Policies
export * from "./policies/index";

// Decorators
export { Public } from "./decorators/public.decorator";
export { CurrentUser } from "./decorators/current-user.decorator";
export {
  Roles,
  ROLES_KEY,
  SystemRole,
  ROLE_HIERARCHY,
  hasRoleHierarchy,
  getEffectiveRoles,
} from "./decorators/roles.decorator";
export {
  Permissions,
  PERMISSIONS_KEY,
  Permission,
  PERMISSION_CATEGORIES,
  isPermissionInCategory,
  getPermissionsForCategory,
} from "./decorators/permissions.decorator";

// DTOs and Types
export {
  LoginDtoSchema,
  type LoginDto,
  validateLoginDto,
  safeValidateLoginDto,
} from "./dto/login.dto";

export {
  RegisterDtoSchema,
  type RegisterDto,
  validateRegisterDto,
  safeValidateRegisterDto,
} from "./dto/register.dto";

export {
  UserRole,
  UserResponseSchema,
  type UserResponse,
  TokenResponseSchema,
  type TokenResponse,
  RefreshTokenDtoSchema,
  type RefreshTokenDto,
  validateRefreshTokenDto,
  JwtPayloadSchema,
  type JwtPayload,
  ForgotPasswordDtoSchema,
  type ForgotPasswordDto,
  ResetPasswordDtoSchema,
  type ResetPasswordDto,
  ChangePasswordDtoSchema,
  type ChangePasswordDto,
  validateForgotPasswordDto,
  validateResetPasswordDto,
  validateChangePasswordDto,
} from "./dto/token.dto";
