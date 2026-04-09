/**
 * VERO Notification Service - Send Notification DTOs
 * Data transfer objects for creating and sending notifications
 */

import {
  IsString,
  IsEnum,
  IsOptional,
  IsBoolean,
  IsDateString,
  IsObject,
  IsArray,
  IsNotEmpty,
  MaxLength,
  ValidateNested,
} from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  NotificationType,
  NotificationResourceType,
  NotificationPriority,
} from "../entities/notification.entity";

/**
 * Request DTO for sending a notification to a single user
 */
export class SendNotificationRequestDto {
  @ApiProperty({ description: "User ID to send notification to" })
  @IsString()
  @IsNotEmpty()
  userId!: string;

  @ApiProperty({ enum: NotificationType, description: "Type of notification" })
  @IsEnum(NotificationType)
  type!: NotificationType;

  @ApiProperty({ description: "Notification title", maxLength: 255 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  title!: string;

  @ApiProperty({ description: "Notification body content", maxLength: 2000 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  body!: string;

  @ApiPropertyOptional({ description: "Deep link to related resource" })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  link?: string;

  @ApiPropertyOptional({
    enum: NotificationResourceType,
    description: "Resource type",
  })
  @IsOptional()
  @IsEnum(NotificationResourceType)
  resourceType?: NotificationResourceType;

  @ApiPropertyOptional({ description: "Related resource ID" })
  @IsOptional()
  @IsString()
  resourceId?: string;

  @ApiPropertyOptional({
    enum: NotificationPriority,
    description: "Priority level",
    default: NotificationPriority.NORMAL,
  })
  @IsOptional()
  @IsEnum(NotificationPriority)
  priority?: NotificationPriority;

  @ApiPropertyOptional({
    description: "ID of user who triggered the notification",
  })
  @IsOptional()
  @IsString()
  actorId?: string;

  @ApiPropertyOptional({ description: "Name of the actor for display" })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  actorName?: string;

  @ApiPropertyOptional({ description: "Expiration date for the notification" })
  @IsOptional()
  @IsDateString()
  expiresAt?: string;

  @ApiPropertyOptional({ description: "Additional metadata" })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;

  @ApiPropertyOptional({
    description: "Force send even during quiet hours",
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  force?: boolean;
}

/**
 * Request DTO for sending bulk notifications
 */
export class SendBulkNotificationRequestDto {
  @ApiProperty({
    description: "User IDs to send notification to",
    type: [String],
  })
  @IsArray()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  userIds!: string[];

  @ApiProperty({ enum: NotificationType, description: "Type of notification" })
  @IsEnum(NotificationType)
  type!: NotificationType;

  @ApiProperty({ description: "Notification title", maxLength: 255 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  title!: string;

  @ApiProperty({ description: "Notification body content", maxLength: 2000 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  body!: string;

  @ApiPropertyOptional({ description: "Deep link to related resource" })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  link?: string;

  @ApiPropertyOptional({
    enum: NotificationResourceType,
    description: "Resource type",
  })
  @IsOptional()
  @IsEnum(NotificationResourceType)
  resourceType?: NotificationResourceType;

  @ApiPropertyOptional({ description: "Related resource ID" })
  @IsOptional()
  @IsString()
  resourceId?: string;

  @ApiPropertyOptional({
    enum: NotificationPriority,
    description: "Priority level",
    default: NotificationPriority.NORMAL,
  })
  @IsOptional()
  @IsEnum(NotificationPriority)
  priority?: NotificationPriority;

  @ApiPropertyOptional({
    description: "ID of user who triggered the notification",
  })
  @IsOptional()
  @IsString()
  actorId?: string;

  @ApiPropertyOptional({ description: "Name of the actor for display" })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  actorName?: string;

  @ApiPropertyOptional({ description: "Expiration date for the notification" })
  @IsOptional()
  @IsDateString()
  expiresAt?: string;

  @ApiPropertyOptional({ description: "Additional metadata" })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}

/**
 * Request DTO for sending notification using template
 */
export class SendTemplatedNotificationRequestDto {
  @ApiProperty({ description: "User ID to send notification to" })
  @IsString()
  @IsNotEmpty()
  userId!: string;

  @ApiProperty({ enum: NotificationType, description: "Template type to use" })
  @IsEnum(NotificationType)
  type!: NotificationType;

  @ApiProperty({ description: "Template variables", type: Object })
  @IsObject()
  variables!: Record<string, string | number | boolean>;

  @ApiPropertyOptional({
    enum: NotificationResourceType,
    description: "Resource type",
  })
  @IsOptional()
  @IsEnum(NotificationResourceType)
  resourceType?: NotificationResourceType;

  @ApiPropertyOptional({ description: "Related resource ID" })
  @IsOptional()
  @IsString()
  resourceId?: string;

  @ApiPropertyOptional({
    enum: NotificationPriority,
    description: "Priority level",
    default: NotificationPriority.NORMAL,
  })
  @IsOptional()
  @IsEnum(NotificationPriority)
  priority?: NotificationPriority;

  @ApiPropertyOptional({
    description: "ID of user who triggered the notification",
  })
  @IsOptional()
  @IsString()
  actorId?: string;

  @ApiPropertyOptional({ description: "Expiration date for the notification" })
  @IsOptional()
  @IsDateString()
  expiresAt?: string;

  @ApiPropertyOptional({ description: "Additional metadata" })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}

/**
 * Response DTO for send notification
 */
export class SendNotificationResponseDto {
  @ApiProperty({ description: "Whether notification was sent successfully" })
  success!: boolean;

  @ApiProperty({ description: "Notification ID" })
  notificationId!: string;

  @ApiPropertyOptional({ description: "Whether email was also sent" })
  emailSent?: boolean;

  @ApiPropertyOptional({
    description: "Whether notification was deferred to quiet hours",
  })
  deferred?: boolean;

  @ApiPropertyOptional({ description: "Scheduled delivery time if deferred" })
  scheduledAt?: Date;
}

/**
 * Response DTO for bulk send notification
 */
export class SendBulkNotificationResponseDto {
  @ApiProperty({ description: "Total number of notifications attempted" })
  total!: number;

  @ApiProperty({ description: "Number of successful sends" })
  successful!: number;

  @ApiProperty({ description: "Number of failed sends" })
  failed!: number;

  @ApiProperty({ description: "Created notification IDs", type: [String] })
  notificationIds!: string[];

  @ApiPropertyOptional({ description: "Errors encountered" })
  errors?: Array<{ userId: string; error: string }>;
}
