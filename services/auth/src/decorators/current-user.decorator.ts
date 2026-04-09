import { createParamDecorator, ExecutionContext } from "@nestjs/common";
import type { UserResponse } from "../dto/index";

/**
 * CurrentUser decorator
 * Extracts the authenticated user from the request object
 * Can optionally extract a specific property from the user
 *
 * @param data - Optional property name to extract from user
 *
 * @example
 * ```typescript
 * // Get full user object
 * @Get('profile')
 * getProfile(@CurrentUser() user: UserResponse) {
 *   return user;
 * }
 *
 * // Get specific property
 * @Get('organization')
 * getOrg(@CurrentUser('organizationId') orgId: string) {
 *   return { organizationId: orgId };
 * }
 * ```
 */
export const CurrentUser = createParamDecorator(
  (
    data: keyof UserResponse | undefined,
    ctx: ExecutionContext,
  ): UserResponse | unknown => {
    const request = ctx.switchToHttp().getRequest<{ user: UserResponse }>();
    const user = request.user;

    if (!user) {
      return undefined;
    }

    return data ? user[data] : user;
  },
);
