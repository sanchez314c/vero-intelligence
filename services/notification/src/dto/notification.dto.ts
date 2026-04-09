/**
 * VERO Notification Service - Notification DTOs
 * Data transfer objects for notification operations
 */

import {
  IsString,
  IsEnum,
  IsOptional,
  IsBoolean,
  IsDateString,
  IsObject,
  IsInt,
  Min,
  Max,
} from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  NotificationType,
  NotificationResourceType,
  NotificationPriority,
  Notification,
} from "../entities/notification.entity";

/**
 * Response DTO for a single notification
 */
export class NotificationResponseDto implements Notification {
  @ApiProperty({ description: "Unique notification ID" })
  id!: string;

  @ApiProperty({ description: "User ID who receives this notification" })
  userId!: string;

  @ApiProperty({ enum: NotificationType, description: "Type of notification" })
  type!: NotificationType;

  @ApiProperty({ description: "Notification title" })
  title!: string;

  @ApiProperty({ description: "Notification body content" })
  body!: string;

  @ApiPropertyOptional({ description: "Deep link to related resource" })
  link?: string;

  @ApiPropertyOptional({
    enum: NotificationResourceType,
    description: "Resource type",
  })
  resourceType?: NotificationResourceType;

  @ApiPropertyOptional({ description: "Related resource ID" })
  resourceId?: string;

  @ApiProperty({ description: "Whether notification has been read" })
  read!: boolean;

  @ApiPropertyOptional({ description: "Timestamp when notification was read" })
  readAt?: Date;

  @ApiProperty({ description: "Timestamp when notification was created" })
  createdAt!: Date;

  @ApiPropertyOptional({ description: "Timestamp when notification expires" })
  expiresAt?: Date;

  @ApiProperty({ enum: NotificationPriority, description: "Priority level" })
  priority!: NotificationPriority;

  @ApiPropertyOptional({
    description: "ID of user who triggered the notification",
  })
  actorId?: string;

  @ApiPropertyOptional({ description: "Name of the actor" })
  actorName?: string;

  @ApiPropertyOptional({ description: "Additional metadata" })
  metadata?: Record<string, unknown>;
}

/**
 * Query parameters for listing notifications
 */
export class GetNotificationsQueryDto {
  @ApiPropertyOptional({ description: "Page number", default: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ description: "Items per page", default: 20 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;

  @ApiPropertyOptional({
    enum: NotificationType,
    description: "Filter by type",
  })
  @IsOptional()
  @IsEnum(NotificationType)
  type?: NotificationType;

  @ApiPropertyOptional({ description: "Filter by read status" })
  @IsOptional()
  @IsBoolean()
  read?: boolean;

  @ApiPropertyOptional({
    enum: NotificationPriority,
    description: "Filter by priority",
  })
  @IsOptional()
  @IsEnum(NotificationPriority)
  priority?: NotificationPriority;

  @ApiPropertyOptional({ description: "Filter by resource type" })
  @IsOptional()
  @IsEnum(NotificationResourceType)
  resourceType?: NotificationResourceType;

  @ApiPropertyOptional({ description: "Filter by resource ID" })
  @IsOptional()
  @IsString()
  resourceId?: string;

  @ApiPropertyOptional({ description: "Filter notifications after this date" })
  @IsOptional()
  @IsDateString()
  after?: string;

  @ApiPropertyOptional({ description: "Filter notifications before this date" })
  @IsOptional()
  @IsDateString()
  before?: string;
}

/**
 * Paginated response for notifications
 */
export class PaginatedNotificationsResponseDto {
  @ApiProperty({
    type: [NotificationResponseDto],
    description: "List of notifications",
  })
  items!: NotificationResponseDto[];

  @ApiProperty({ description: "Total number of notifications matching query" })
  total!: number;

  @ApiProperty({ description: "Current page number" })
  page!: number;

  @ApiProperty({ description: "Items per page" })
  limit!: number;

  @ApiProperty({ description: "Total number of pages" })
  totalPages!: number;

  @ApiProperty({ description: "Whether there are more pages" })
  hasMore!: boolean;
}

/**
 * Response for unread count
 */
export class UnreadCountResponseDto {
  @ApiProperty({ description: "Total unread notifications" })
  total!: number;

  @ApiProperty({ description: "Unread count by notification type" })
  byType!: Record<NotificationType, number>;

  @ApiProperty({ description: "Unread count by priority" })
  byPriority!: Record<NotificationPriority, number>;
}

/**
 * Request to mark notification as read
 */
export class MarkReadRequestDto {
  @ApiPropertyOptional({
    description: "Whether to mark as read or unread",
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  read?: boolean = true;
}

/**
 * Request to mark multiple notifications as read
 */
export class MarkMultipleReadRequestDto {
  @ApiPropertyOptional({ description: "Filter by type to mark as read" })
  @IsOptional()
  @IsEnum(NotificationType)
  type?: NotificationType;

  @ApiPropertyOptional({ description: "Mark notifications before this date" })
  @IsOptional()
  @IsDateString()
  before?: string;
}

/**
 * Response for mark all read operation
 */
export class MarkAllReadResponseDto {
  @ApiProperty({ description: "Number of notifications marked as read" })
  count!: number;
}

/**
 * Response for delete operation
 */
export class DeleteNotificationResponseDto {
  @ApiProperty({ description: "Whether deletion was successful" })
  success!: boolean;

  @ApiProperty({ description: "ID of deleted notification" })
  id!: string;
}
