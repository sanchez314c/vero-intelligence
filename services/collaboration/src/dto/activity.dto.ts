/**
 * Activity DTOs
 *
 * Data Transfer Objects for activity feed operations
 */

import { z } from "zod";
import {
  ActivityTypeSchema,
  ActivityResourceTypeSchema,
  ActivityMetadataSchema,
  ActivitySchema,
} from "../entities/activity.entity";

/**
 * DTO for creating an activity entry
 */
export const CreateActivityDto = z.object({
  type: ActivityTypeSchema,
  resourceType: ActivityResourceTypeSchema,
  resourceId: z.string().uuid(),
  resourceName: z.string().max(200).optional(),
  caseId: z.string().uuid(),
  metadata: ActivityMetadataSchema.optional(),
  isSystemGenerated: z.boolean().optional().default(false),
});

export type CreateActivityDto = z.infer<typeof CreateActivityDto>;

/**
 * DTO for querying activity feed
 */
export const ActivityQueryDto = z.object({
  caseId: z.string().uuid().optional(),
  userId: z.string().uuid().optional(),
  resourceType: ActivityResourceTypeSchema.optional(),
  resourceId: z.string().uuid().optional(),
  types: z
    .string()
    .optional()
    .transform((val) => {
      if (!val) return undefined;
      return val.split(",").map((t) => t.trim()) as Array<
        z.infer<typeof ActivityTypeSchema>
      >;
    }),
  since: z.coerce.date().optional(),
  until: z.coerce.date().optional(),
  limit: z.coerce.number().int().positive().max(100).default(50),
  offset: z.coerce.number().int().nonnegative().default(0),
});

export type ActivityQueryDto = z.infer<typeof ActivityQueryDto>;

/**
 * DTO for activity feed response
 */
export const ActivityFeedResponseDto = z.object({
  activities: z.array(
    ActivitySchema.extend({
      description: z.string().optional(),
    }),
  ),
  total: z.number().int().nonnegative(),
  hasMore: z.boolean(),
  limit: z.number().int().positive(),
  offset: z.number().int().nonnegative(),
});

export type ActivityFeedResponseDto = z.infer<typeof ActivityFeedResponseDto>;

/**
 * DTO for activity summary (grouped by day)
 */
export const ActivitySummaryDto = z.object({
  date: z.string(),
  activities: z.array(ActivitySchema),
  count: z.number().int().nonnegative(),
});

export type ActivitySummaryDto = z.infer<typeof ActivitySummaryDto>;

/**
 * DTO for activity statistics
 */
export const ActivityStatsDto = z.object({
  totalActivities: z.number().int().nonnegative(),
  activitiesByType: z.record(
    ActivityTypeSchema,
    z.number().int().nonnegative(),
  ),
  activitiesByResource: z.record(
    ActivityResourceTypeSchema,
    z.number().int().nonnegative(),
  ),
  mostActiveUsers: z.array(
    z.object({
      userId: z.string().uuid(),
      userName: z.string().optional(),
      activityCount: z.number().int().nonnegative(),
    }),
  ),
  timeRange: z.object({
    start: z.coerce.date(),
    end: z.coerce.date(),
  }),
});

export type ActivityStatsDto = z.infer<typeof ActivityStatsDto>;

/**
 * DTO for WebSocket activity events
 */
export const ActivityEventDto = z.object({
  event: z.literal("activity:new"),
  data: z.object({
    activity: ActivitySchema.extend({
      description: z.string().optional(),
    }),
    caseId: z.string().uuid(),
  }),
});

export type ActivityEventDto = z.infer<typeof ActivityEventDto>;

/**
 * DTO for subscribing to case activity
 */
export const SubscribeCaseActivityDto = z.object({
  caseId: z.string().uuid(),
  types: z.array(ActivityTypeSchema).optional(),
});

export type SubscribeCaseActivityDto = z.infer<typeof SubscribeCaseActivityDto>;

/**
 * DTO for activity digest (email/notification summary)
 */
export const ActivityDigestDto = z.object({
  userId: z.string().uuid(),
  periodStart: z.coerce.date(),
  periodEnd: z.coerce.date(),
  caseActivities: z.array(
    z.object({
      caseId: z.string().uuid(),
      caseName: z.string(),
      activities: z.array(
        ActivitySchema.extend({
          description: z.string().optional(),
        }),
      ),
      totalCount: z.number().int().nonnegative(),
    }),
  ),
  totalActivities: z.number().int().nonnegative(),
});

export type ActivityDigestDto = z.infer<typeof ActivityDigestDto>;

/**
 * Group activities by date
 */
export function groupActivitiesByDate(
  activities: Array<z.infer<typeof ActivitySchema>>,
): Map<string, Array<z.infer<typeof ActivitySchema>>> {
  const grouped = new Map<string, Array<z.infer<typeof ActivitySchema>>>();

  for (const activity of activities) {
    const dateKey = activity.createdAt.toISOString().split("T")[0];
    if (!grouped.has(dateKey)) {
      grouped.set(dateKey, []);
    }
    grouped.get(dateKey)!.push(activity);
  }

  return grouped;
}

/**
 * Filter activities by user interest
 * Returns activities that are relevant to the specified user
 */
export function filterActivitiesForUser(
  activities: Array<z.infer<typeof ActivitySchema>>,
  userId: string,
  assignedCaseIds: string[],
): Array<z.infer<typeof ActivitySchema>> {
  return activities.filter((activity) => {
    // User is the actor
    if (activity.actorId === userId) return true;

    // Activity is in a case assigned to user
    if (assignedCaseIds.includes(activity.caseId)) return true;

    // Activity mentions user (in metadata)
    if (activity.metadata.assignedToId === userId) return true;
    if (activity.metadata.sharedWithId === userId) return true;

    return false;
  });
}
