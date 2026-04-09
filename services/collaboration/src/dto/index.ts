/**
 * DTO Index
 * Re-exports all Data Transfer Objects
 */

// Comment DTOs
export {
  CreateCommentDto,
  UpdateCommentDto,
  AddReactionDto,
  RemoveReactionDto,
  ResolveCommentDto,
  CommentQueryDto,
  CommentListResponseDto,
  CommentResponseDto,
  CommentEventDto,
  extractMentions,
  sanitizeCommentContent,
} from "./create-comment.dto";

// Activity DTOs
export {
  CreateActivityDto,
  ActivityQueryDto,
  ActivityFeedResponseDto,
  ActivitySummaryDto,
  ActivityStatsDto,
  ActivityEventDto,
  SubscribeCaseActivityDto,
  ActivityDigestDto,
  groupActivitiesByDate,
  filterActivitiesForUser,
} from "./activity.dto";

// Notification DTOs
export {
  CreateNotificationDto,
  CreateBulkNotificationDto,
  NotificationQueryDto,
  NotificationListResponseDto,
  MarkReadDto,
  MarkAllReadDto,
  DismissNotificationDto,
  NotificationCountResponseDto,
  NotificationPreferencesDto,
  NotificationEventDto,
  NotificationSubscriptionDto,
  buildNotificationTitle,
  buildNotificationMessage,
} from "./notification.dto";
