/**
 * @file permission.guard.ts
 * @description NestJS guard for fine-grained permission checking
 * @module @vero/auth/guards
 */

import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { PermissionService } from "../services/permission.service";
import {
  Permission,
  PERMISSIONS_KEY,
} from "../decorators/permissions.decorator";
import {
  ROLES_KEY,
  SystemRole,
  hasRoleHierarchy,
} from "../decorators/roles.decorator";

/**
 * Authenticated user interface for request
 */
export interface AuthenticatedUser {
  id: string;
  email: string;
  organizationId: string;
  roles?: string[];
  role?: SystemRole;
}

/**
 * Request with authenticated user
 */
export interface AuthenticatedRequest {
  user: AuthenticatedUser;
  params: Record<string, string>;
  query: Record<string, string>;
  body: Record<string, unknown>;
}

/**
 * Permission guard options
 */
export interface PermissionGuardOptions {
  /**
   * Resource ID parameter name in request
   */
  resourceParam?: string;

  /**
   * Whether all permissions are required (AND) or any permission (OR)
   */
  requireAll?: boolean;
}

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly permissionService: PermissionService,
  ) {}

  /**
   * Check if request can proceed based on permissions
   *
   * @param context - Execution context
   * @returns True if access is allowed
   */
  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Get required permissions from decorator metadata
    const requiredPermissions = this.reflector.getAllAndOverride<Permission[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    // Get required roles from decorator metadata
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    // If no permissions or roles are required, allow access
    if (!requiredPermissions?.length && !requiredRoles?.length) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user;

    // Ensure user is authenticated
    if (!user) {
      throw new UnauthorizedException("Authentication required");
    }

    // Check role-based access
    if (requiredRoles?.length) {
      const hasRole = this.checkRoleAccess(user, requiredRoles);
      if (!hasRole) {
        throw new ForbiddenException(
          `Insufficient role. Required: ${requiredRoles.join(" or ")}`,
        );
      }
    }

    // Check permission-based access
    if (requiredPermissions?.length) {
      const resourceId = this.extractResourceId(request);
      const hasPermission = await this.checkPermissionAccess(
        user,
        requiredPermissions,
        resourceId,
      );

      if (!hasPermission) {
        throw new ForbiddenException(
          `Insufficient permissions. Required: ${requiredPermissions.join(", ")}`,
        );
      }
    }

    return true;
  }

  /**
   * Check if user has required role access
   *
   * @param user - Authenticated user
   * @param requiredRoles - Required roles
   * @returns True if user has access
   */
  private checkRoleAccess(
    user: AuthenticatedUser,
    requiredRoles: string[],
  ): boolean {
    // Check user.roles array
    if (user.roles?.length) {
      if (requiredRoles.some((role) => user.roles!.includes(role))) {
        return true;
      }
    }

    // Check user.role with hierarchy
    if (user.role) {
      for (const requiredRole of requiredRoles) {
        if (Object.values(SystemRole).includes(requiredRole as SystemRole)) {
          if (hasRoleHierarchy(user.role, requiredRole as SystemRole)) {
            return true;
          }
        }
      }
    }

    return false;
  }

  /**
   * Check if user has required permissions
   *
   * @param user - Authenticated user
   * @param requiredPermissions - Required permissions
   * @param resourceId - Optional resource ID
   * @returns True if user has access
   */
  private async checkPermissionAccess(
    user: AuthenticatedUser,
    requiredPermissions: Permission[],
    resourceId?: string,
  ): Promise<boolean> {
    // Admin role bypasses permission checks
    if (user.role === SystemRole.ADMIN) {
      return true;
    }

    // Check if user has all required permissions
    const hasAll = await this.permissionService.hasAllPermissions(
      user.id,
      requiredPermissions,
      user.organizationId,
    );

    if (!hasAll) {
      return false;
    }

    // For resource-specific permissions, check case-level access
    if (resourceId) {
      for (const permission of requiredPermissions) {
        const hasResourcePermission =
          await this.permissionService.hasPermission(
            user.id,
            permission,
            user.organizationId,
            resourceId,
          );

        if (!hasResourcePermission) {
          return false;
        }
      }
    }

    return true;
  }

  /**
   * Extract resource ID from request
   *
   * @param request - HTTP request
   * @returns Resource ID or undefined
   */
  protected extractResourceId(
    request: AuthenticatedRequest,
  ): string | undefined {
    // Check common parameter names for resource ID
    const paramNames = ["id", "caseId", "evidenceId", "resourceId"];

    for (const paramName of paramNames) {
      if (request.params?.[paramName]) {
        return request.params[paramName];
      }
    }

    // Check query parameters
    for (const paramName of paramNames) {
      if (request.query?.[paramName]) {
        return request.query[paramName];
      }
    }

    return undefined;
  }
}

/**
 * Guard factory for custom resource parameter extraction
 */
export function createPermissionGuard(options: PermissionGuardOptions = {}) {
  @Injectable()
  class CustomPermissionGuard extends PermissionGuard {
    protected override extractResourceId(
      request: AuthenticatedRequest,
    ): string | undefined {
      if (options.resourceParam && request.params?.[options.resourceParam]) {
        return request.params[options.resourceParam];
      }
      return super.extractResourceId(request);
    }
  }

  return CustomPermissionGuard;
}

/**
 * Combined roles and permissions guard for convenience
 */
@Injectable()
export class RolesAndPermissionsGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly permissionService: PermissionService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const permissionGuard = new PermissionGuard(
      this.reflector,
      this.permissionService,
    );
    return permissionGuard.canActivate(context);
  }
}

/**
 * Guard that requires organization match
 */
@Injectable()
export class OrganizationGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user;

    if (!user) {
      throw new UnauthorizedException("Authentication required");
    }

    // Check if request targets a different organization
    const targetOrgId =
      request.params?.["organizationId"] ||
      request.query?.["organizationId"] ||
      (request.body as Record<string, unknown>)?.["organizationId"];

    if (targetOrgId && targetOrgId !== user.organizationId) {
      // Admin exception could be added here for super-admins
      throw new ForbiddenException(
        "Cross-organization access is not permitted",
      );
    }

    return true;
  }
}
