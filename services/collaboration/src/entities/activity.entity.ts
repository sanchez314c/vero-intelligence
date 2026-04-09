/**
 * Activity Entity
 *
 * Represents activity log entries for the activity feed
 * Tracks all significant actions within cases
 */

import { z } from "zod";

/**
 * Activity types
 */
export const ActivityType = {
  CREATED: "CREATED",
  UPDATED: "UPDATED",
  DELETED: "DELETED",
  COMMENTED: "COMMENTED",
  ASSIGNED: "ASSIGNED",
  UNASSIGNED: "UNASSIGNED",
  STATUS_CHANGED: "STATUS_CHANGED",
  EVIDENCE_ADDED: "EVIDENCE_ADDED",
  EVIDENCE_REMOVED: "EVIDENCE_REMOVED",
  HYPOTHESIS_ADDED: "HYPOTHESIS_ADDED",
  HYPOTHESIS_UPDATED: "HYPOTHESIS_UPDATED",
  CONFIDENCE_CHANGED: "CONFIDENCE_CHANGED",
  RELATIONSHIP_CREATED: "RELATIONSHIP_CREATED",
  RELATIONSHIP_REMOVED: "RELATIONSHIP_REMOVED",
  FILE_UPLOADED: "FILE_UPLOADED",
  FILE_DOWNLOADED: "FILE_DOWNLOADED",
  SHARED: "SHARED",
  UNSHARED: "UNSHARED",
  RESOLVED: "RESOLVED",
  REOPENED: "REOPENED",
  ARCHIVED: "ARCHIVED",
  RESTORED: "RESTORED",
} as const;

export type ActivityType = (typeof ActivityType)[keyof typeof ActivityType];

export const ActivityTypeSchema = z.enum([
  "CREATED",
  "UPDATED",
  "DELETED",
  "COMMENTED",
  "ASSIGNED",
  "UNASSIGNED",
  "STATUS_CHANGED",
  "EVIDENCE_ADDED",
  "EVIDENCE_REMOVED",
  "HYPOTHESIS_ADDED",
  "HYPOTHESIS_UPDATED",
  "CONFIDENCE_CHANGED",
  "RELATIONSHIP_CREATED",
  "RELATIONSHIP_REMOVED",
  "FILE_UPLOADED",
  "FILE_DOWNLOADED",
  "SHARED",
  "UNSHARED",
  "RESOLVED",
  "REOPENED",
  "ARCHIVED",
  "RESTORED",
]);

/**
 * Resource types that can have activities
 */
export const ActivityResourceType = {
  CASE: "CASE",
  EVIDENCE: "EVIDENCE",
  HYPOTHESIS: "HYPOTHESIS",
  GRAPH_NODE: "GRAPH_NODE",
  RELATIONSHIP: "RELATIONSHIP",
  COMMENT: "COMMENT",
  FILE: "FILE",
  USER: "USER",
} as const;

export type ActivityResourceType =
  (typeof ActivityResourceType)[keyof typeof ActivityResourceType];

export const ActivityResourceTypeSchema = z.enum([
  "CASE",
  "EVIDENCE",
  "HYPOTHESIS",
  "GRAPH_NODE",
  "RELATIONSHIP",
  "COMMENT",
  "FILE",
  "USER",
]);

/**
 * Activity metadata schema - stores action-specific details
 */
export const ActivityMetadataSchema = z
  .object({
    // For status changes
    previousStatus: z.string().optional(),
    newStatus: z.string().optional(),

    // For confidence changes
    previousConfidence: z.number().optional(),
    newConfidence: z.number().optional(),

    // For assignments
    assignedToId: z.string().uuid().optional(),
    assignedToName: z.string().optional(),

    // For relationships
    sourceNodeId: z.string().uuid().optional(),
    targetNodeId: z.string().uuid().optional(),
    relationshipType: z.string().optional(),

    // For file operations
    fileName: z.string().optional(),
    fileSize: z.number().optional(),
    fileMimeType: z.string().optional(),

    // For sharing
    sharedWithId: z.string().uuid().optional(),
    sharedWithName: z.string().optional(),

    // Generic change tracking
    changedFields: z.array(z.string()).optional(),
    summary: z.string().optional(),
  })
  .passthrough();

export type ActivityMetadata = z.infer<typeof ActivityMetadataSchema>;

/**
 * Activity entity schema
 */
export const ActivitySchema = z.object({
  id: z.string().uuid(),
  type: ActivityTypeSchema,
  resourceType: ActivityResourceTypeSchema,
  resourceId: z.string().uuid(),
  resourceName: z.string().optional(),
  caseId: z.string().uuid(),
  organizationId: z.string().uuid(),
  actorId: z.string().uuid(),
  actorName: z.string().optional(),
  actorAvatarUrl: z.string().url().optional(),
  metadata: ActivityMetadataSchema.default({}),
  isSystemGenerated: z.boolean().default(false),
  createdAt: z.coerce.date(),
});

export type Activity = z.infer<typeof ActivitySchema>;

/**
 * Schema for creating an activity
 */
export const CreateActivitySchema = z.object({
  type: ActivityTypeSchema,
  resourceType: ActivityResourceTypeSchema,
  resourceId: z.string().uuid(),
  resourceName: z.string().optional(),
  caseId: z.string().uuid(),
  actorId: z.string().uuid(),
  metadata: ActivityMetadataSchema.optional(),
  isSystemGenerated: z.boolean().optional(),
});

export type CreateActivity = z.infer<typeof CreateActivitySchema>;

/**
 * Activity query filters
 */
export const ActivityQuerySchema = z.object({
  caseId: z.string().uuid().optional(),
  userId: z.string().uuid().optional(),
  resourceType: ActivityResourceTypeSchema.optional(),
  resourceId: z.string().uuid().optional(),
  types: z.array(ActivityTypeSchema).optional(),
  since: z.coerce.date().optional(),
  until: z.coerce.date().optional(),
  limit: z.number().int().positive().max(100).default(50),
  offset: z.number().int().nonnegative().default(0),
});

export type ActivityQuery = z.infer<typeof ActivityQuerySchema>;

/**
 * Activity feed response
 */
export const ActivityFeedSchema = z.object({
  activities: z.array(ActivitySchema),
  total: z.number().int().nonnegative(),
  hasMore: z.boolean(),
  cursor: z.string().optional(),
});

export type ActivityFeed = z.infer<typeof ActivityFeedSchema>;

/**
 * SQL table definition for activities
 */
export const ACTIVITY_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS activities (
  id TEXT PRIMARY KEY NOT NULL,
  type TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT NOT NULL,
  resource_name TEXT,
  case_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  actor_id TEXT NOT NULL,
  actor_name TEXT,
  actor_avatar_url TEXT,
  metadata TEXT NOT NULL DEFAULT '{}',
  is_system_generated INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
  FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
  FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_activities_case ON activities(case_id);
CREATE INDEX IF NOT EXISTS idx_activities_actor ON activities(actor_id);
CREATE INDEX IF NOT EXISTS idx_activities_resource ON activities(resource_type, resource_id);
CREATE INDEX IF NOT EXISTS idx_activities_type ON activities(type);
CREATE INDEX IF NOT EXISTS idx_activities_created ON activities(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activities_case_created ON activities(case_id, created_at DESC);
`;

/**
 * Map database row to Activity entity
 */
export function mapRowToActivity(row: Record<string, unknown>): Activity {
  return ActivitySchema.parse({
    id: row["id"],
    type: row["type"],
    resourceType: row["resource_type"],
    resourceId: row["resource_id"],
    resourceName: row["resource_name"] || undefined,
    caseId: row["case_id"],
    organizationId: row["organization_id"],
    actorId: row["actor_id"],
    actorName: row["actor_name"] || undefined,
    actorAvatarUrl: row["actor_avatar_url"] || undefined,
    metadata: JSON.parse((row["metadata"] as string) || "{}"),
    isSystemGenerated: Boolean(row["is_system_generated"]),
    createdAt: row["created_at"],
  });
}

/**
 * Map Activity entity to database row
 */
export function mapActivityToRow(
  activity: Partial<Activity>,
): Record<string, unknown> {
  const row: Record<string, unknown> = {};

  if (activity.id !== undefined) row["id"] = activity.id;
  if (activity.type !== undefined) row["type"] = activity.type;
  if (activity.resourceType !== undefined)
    row["resource_type"] = activity.resourceType;
  if (activity.resourceId !== undefined)
    row["resource_id"] = activity.resourceId;
  if (activity.resourceName !== undefined)
    row["resource_name"] = activity.resourceName;
  if (activity.caseId !== undefined) row["case_id"] = activity.caseId;
  if (activity.organizationId !== undefined)
    row["organization_id"] = activity.organizationId;
  if (activity.actorId !== undefined) row["actor_id"] = activity.actorId;
  if (activity.actorName !== undefined) row["actor_name"] = activity.actorName;
  if (activity.actorAvatarUrl !== undefined)
    row["actor_avatar_url"] = activity.actorAvatarUrl;
  if (activity.metadata !== undefined)
    row["metadata"] = JSON.stringify(activity.metadata);
  if (activity.isSystemGenerated !== undefined)
    row["is_system_generated"] = activity.isSystemGenerated ? 1 : 0;
  if (activity.createdAt !== undefined)
    row["created_at"] = activity.createdAt.toISOString();

  return row;
}

/**
 * Generate human-readable activity description
 */
export function getActivityDescription(activity: Activity): string {
  const actor = activity.actorName || "Someone";
  const resource = activity.resourceName || activity.resourceType.toLowerCase();

  switch (activity.type) {
    case "CREATED":
      return `${actor} created ${resource}`;
    case "UPDATED":
      return `${actor} updated ${resource}`;
    case "DELETED":
      return `${actor} deleted ${resource}`;
    case "COMMENTED":
      return `${actor} commented on ${resource}`;
    case "ASSIGNED":
      return `${actor} assigned ${resource} to ${activity.metadata.assignedToName || "someone"}`;
    case "UNASSIGNED":
      return `${actor} unassigned ${resource}`;
    case "STATUS_CHANGED":
      return `${actor} changed status from ${activity.metadata.previousStatus} to ${activity.metadata.newStatus}`;
    case "EVIDENCE_ADDED":
      return `${actor} added evidence to the case`;
    case "EVIDENCE_REMOVED":
      return `${actor} removed evidence from the case`;
    case "HYPOTHESIS_ADDED":
      return `${actor} added a new hypothesis`;
    case "HYPOTHESIS_UPDATED":
      return `${actor} updated a hypothesis`;
    case "CONFIDENCE_CHANGED":
      return `${actor} changed confidence from ${activity.metadata.previousConfidence}% to ${activity.metadata.newConfidence}%`;
    case "RELATIONSHIP_CREATED":
      return `${actor} created a relationship`;
    case "RELATIONSHIP_REMOVED":
      return `${actor} removed a relationship`;
    case "FILE_UPLOADED":
      return `${actor} uploaded ${activity.metadata.fileName || "a file"}`;
    case "FILE_DOWNLOADED":
      return `${actor} downloaded ${activity.metadata.fileName || "a file"}`;
    case "SHARED":
      return `${actor} shared ${resource} with ${activity.metadata.sharedWithName || "someone"}`;
    case "UNSHARED":
      return `${actor} removed sharing for ${resource}`;
    case "RESOLVED":
      return `${actor} resolved ${resource}`;
    case "REOPENED":
      return `${actor} reopened ${resource}`;
    case "ARCHIVED":
      return `${actor} archived ${resource}`;
    case "RESTORED":
      return `${actor} restored ${resource}`;
    default:
      return `${actor} performed an action on ${resource}`;
  }
}
