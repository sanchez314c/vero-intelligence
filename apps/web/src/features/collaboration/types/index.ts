/**
 * Collaboration Types
 * Type definitions for real-time collaboration, presence, and notifications
 */

/**
 * User presence status
 */
export const PresenceStatus = {
  ACTIVE: "ACTIVE",
  IDLE: "IDLE",
  AWAY: "AWAY",
  OFFLINE: "OFFLINE",
} as const;

export type PresenceStatus =
  (typeof PresenceStatus)[keyof typeof PresenceStatus];

/**
 * Activity action types
 */
export const ActivityAction = {
  CREATED: "CREATED",
  UPDATED: "UPDATED",
  DELETED: "DELETED",
  COMMENTED: "COMMENTED",
  UPLOADED: "UPLOADED",
  ASSIGNED: "ASSIGNED",
  UNASSIGNED: "UNASSIGNED",
  STATUS_CHANGED: "STATUS_CHANGED",
  VERIFIED: "VERIFIED",
  LINKED: "LINKED",
  UNLINKED: "UNLINKED",
  VIEWED: "VIEWED",
} as const;

export type ActivityAction =
  (typeof ActivityAction)[keyof typeof ActivityAction];

/**
 * Resource types for activities
 */
export const ResourceType = {
  CASE: "CASE",
  EVIDENCE: "EVIDENCE",
  HYPOTHESIS: "HYPOTHESIS",
  TIMELINE: "TIMELINE",
  COMMENT: "COMMENT",
  DOCUMENT: "DOCUMENT",
  ENTITY: "ENTITY",
} as const;

export type ResourceType = (typeof ResourceType)[keyof typeof ResourceType];

/**
 * Notification priority levels
 */
export const NotificationPriority = {
  URGENT: "URGENT",
  HIGH: "HIGH",
  NORMAL: "NORMAL",
  LOW: "LOW",
} as const;

export type NotificationPriority =
  (typeof NotificationPriority)[keyof typeof NotificationPriority];

/**
 * Comment reaction types
 */
export const ReactionType = {
  THUMBS_UP: "THUMBS_UP",
  THUMBS_DOWN: "THUMBS_DOWN",
  HEART: "HEART",
  THINKING: "THINKING",
  CHECKMARK: "CHECKMARK",
  EYES: "EYES",
} as const;

export type ReactionType = (typeof ReactionType)[keyof typeof ReactionType];

/**
 * Reaction emoji mapping
 */
export const REACTION_EMOJIS: Record<ReactionType, string> = {
  THUMBS_UP: "👍",
  THUMBS_DOWN: "👎",
  HEART: "❤️",
  THINKING: "🤔",
  CHECKMARK: "✅",
  EYES: "👀",
} as const;

/**
 * Presence status colors
 */
export const PRESENCE_COLORS: Record<PresenceStatus, string> = {
  ACTIVE: "#22c55e",
  IDLE: "#eab308",
  AWAY: "#f97316",
  OFFLINE: "#6b7280",
} as const;

/**
 * User presence information
 */
export interface UserPresence {
  userId: string;
  userName: string;
  userAvatar?: string;
  status: PresenceStatus;
  lastActiveAt: Date;
  currentCaseId?: string;
  currentView?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Activity feed item
 */
export interface Activity {
  id: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  action: ActivityAction;
  resourceType: ResourceType;
  resourceId: string;
  resourceTitle: string;
  caseId?: string;
  description?: string;
  metadata: Record<string, unknown>;
  timestamp: Date;
}

/**
 * Comment entity
 */
export interface Comment {
  id: string;
  parentId?: string;
  resourceType: ResourceType;
  resourceId: string;
  caseId: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  content: string;
  mentions: string[];
  reactions: CommentReaction[];
  isEdited: boolean;
  editedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  replies?: Comment[];
}

/**
 * Comment reaction
 */
export interface CommentReaction {
  type: ReactionType;
  userId: string;
  userName: string;
  createdAt: Date;
}

/**
 * Comment creation payload
 */
export interface CommentCreate {
  resourceType: ResourceType;
  resourceId: string;
  caseId: string;
  parentId?: string;
  content: string;
  mentions?: string[];
}

/**
 * Comment update payload
 */
export interface CommentUpdate {
  content: string;
  mentions?: string[];
}

/**
 * Notification entity
 */
export interface Notification {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  priority: NotificationPriority;
  resourceType?: ResourceType;
  resourceId?: string;
  caseId?: string;
  actorId?: string;
  actorName?: string;
  actorAvatar?: string;
  isRead: boolean;
  readAt?: Date;
  actionUrl?: string;
  metadata: Record<string, unknown>;
  createdAt: Date;
}

/**
 * Socket event types
 */
export const SocketEvent = {
  // Connection events
  CONNECT: "connect",
  DISCONNECT: "disconnect",
  ERROR: "error",

  // Presence events
  PRESENCE_JOIN: "presence:join",
  PRESENCE_LEAVE: "presence:leave",
  PRESENCE_UPDATE: "presence:update",
  PRESENCE_LIST: "presence:list",

  // Activity events
  ACTIVITY_NEW: "activity:new",
  ACTIVITY_LIST: "activity:list",

  // Comment events
  COMMENT_NEW: "comment:new",
  COMMENT_UPDATE: "comment:update",
  COMMENT_DELETE: "comment:delete",
  COMMENT_REACTION: "comment:reaction",

  // Notification events
  NOTIFICATION_NEW: "notification:new",
  NOTIFICATION_READ: "notification:read",
  NOTIFICATION_COUNT: "notification:count",

  // Case events
  CASE_UPDATE: "case:update",
  CASE_LOCK: "case:lock",
  CASE_UNLOCK: "case:unlock",

  // Evidence events
  EVIDENCE_NEW: "evidence:new",
  EVIDENCE_UPDATE: "evidence:update",

  // Timeline events
  TIMELINE_NEW: "timeline:new",
  TIMELINE_UPDATE: "timeline:update",
} as const;

export type SocketEvent = (typeof SocketEvent)[keyof typeof SocketEvent];

/**
 * Socket room types
 */
export interface SocketRoom {
  type: "case" | "user" | "organization";
  id: string;
}

/**
 * Socket connection state
 */
export interface SocketState {
  isConnected: boolean;
  isConnecting: boolean;
  error: Error | null;
  lastPingAt: Date | null;
}

/**
 * Activity filter options
 */
export interface ActivityFilters {
  actions: ActivityAction[];
  resourceTypes: ResourceType[];
  userIds: string[];
  caseId?: string;
  startDate?: Date;
  endDate?: Date;
}

/**
 * Default activity filters
 */
export const DEFAULT_ACTIVITY_FILTERS: ActivityFilters = {
  actions: Object.values(ActivityAction),
  resourceTypes: Object.values(ResourceType),
  userIds: [],
};

/**
 * Typing indicator for comments
 */
export interface TypingIndicator {
  userId: string;
  userName: string;
  resourceId: string;
  timestamp: Date;
}

/**
 * Mention suggestion
 */
export interface MentionSuggestion {
  id: string;
  name: string;
  email: string;
  avatar?: string;
}

/**
 * API response types
 */
export interface PresenceListResponse {
  data: UserPresence[];
  success: boolean;
  error?: string;
}

export interface ActivityListResponse {
  data: Activity[];
  total: number;
  page: number;
  limit: number;
  success: boolean;
  error?: string;
}

export interface CommentsListResponse {
  data: Comment[];
  total: number;
  success: boolean;
  error?: string;
}

export interface NotificationsListResponse {
  data: Notification[];
  total: number;
  unreadCount: number;
  success: boolean;
  error?: string;
}
