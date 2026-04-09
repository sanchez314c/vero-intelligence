import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { UserResponse } from "../dto/index";
import { ROLES_KEY } from "../decorators/roles.decorator";
import {
  PERMISSIONS_KEY,
  Permission,
} from "../decorators/permissions.decorator";

/**
 * Available user roles in order of privilege
 * Extended to include 'manager' role for organizational hierarchy
 */
export const UserRoles = ["admin", "manager", "analyst", "viewer"] as const;
export type UserRoleType = (typeof UserRoles)[number];

/**
 * Guard-specific role hierarchy for privilege checking
 * Lower value = higher privilege (can access routes requiring lower privilege roles)
 */
const GUARD_ROLE_HIERARCHY: Record<UserRoleType, number> = {
  admin: 0,
  manager: 1,
  analyst: 2,
  viewer: 3,
};

/**
 * Roles Guard
 * Implements Role-Based Access Control (RBAC)
 * Checks if authenticated user has required role(s)
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  /**
   * Determines if the request can be activated based on user role
   * @param context - Execution context
   * @returns True if user has required role, false otherwise
   * @throws ForbiddenException if user lacks required role
   */
  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<UserRoleType[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context
      .switchToHttp()
      .getRequest<{ user?: UserResponse }>();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException("No authenticated user found");
    }

    const hasRole = this.checkUserRole(user.role, requiredRoles);

    if (!hasRole) {
      throw new ForbiddenException(
        `Access denied. Required role(s): ${requiredRoles.join(", ")}. Your role: ${user.role}`,
      );
    }

    return true;
  }

  /**
   * Checks if user role satisfies any of the required roles
   * Uses role hierarchy - higher privilege roles can access lower privilege routes
   * @param userRole - User's current role
   * @param requiredRoles - Array of roles that can access the route
   * @returns True if user has sufficient privilege
   */
  private checkUserRole(
    userRole: string,
    requiredRoles: UserRoleType[],
  ): boolean {
    const userRoleLevel = GUARD_ROLE_HIERARCHY[userRole as UserRoleType];

    if (userRoleLevel === undefined) {
      return false;
    }

    return requiredRoles.some((requiredRole) => {
      const requiredLevel = GUARD_ROLE_HIERARCHY[requiredRole];
      return userRoleLevel <= requiredLevel;
    });
  }
}

/**
 * Organization Guard
 * Ensures user can only access resources within their organization
 */
@Injectable()
export class OrganizationGuard implements CanActivate {
  /**
   * Determines if user can access organization-scoped resource
   * @param context - Execution context
   * @returns True if user can access resource
   */
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{
      user?: UserResponse;
      params?: { organizationId?: string };
      body?: { organizationId?: string };
    }>();

    const user = request.user;
    if (!user) {
      throw new ForbiddenException("No authenticated user found");
    }

    const requestedOrgId =
      request.params?.organizationId || request.body?.organizationId;

    if (!requestedOrgId) {
      return true;
    }

    if (user.organizationId !== requestedOrgId) {
      if (user.role !== "admin") {
        throw new ForbiddenException("Access denied to this organization");
      }
    }

    return true;
  }
}
