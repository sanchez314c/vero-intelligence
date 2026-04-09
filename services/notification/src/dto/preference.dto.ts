/**
 * VERO Notification Service - Preference DTOs
 * Data transfer objects for notification preference operations
 */

import {
  IsString,
  IsEnum,
  IsOptional,
  IsBoolean,
  IsEmail,
  IsObject,
  IsArray,
  IsInt,
  Min,
  Max,
  Matches,
  ValidateNested,
} from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { NotificationType } from "../entities/notification.entity";
import {
  DigestFrequency,
  NotificationPreference,
  NotificationTypeSetting,
  QuietHours,
} from "../entities/preference.entity";

/**
 * DTO for notification type setting
 */
export class NotificationTypeSettingDto implements NotificationTypeSetting {
  @ApiProperty({ description: "Whether this notification type is enabled" })
  @IsBoolean()
  enabled!: boolean;

  @ApiProperty({ description: "Whether to send email for this type" })
  @IsBoolean()
  emailEnabled!: boolean;

  @ApiProperty({ description: "Whether to include in digest only" })
  @IsBoolean()
  digestOnly!: boolean;
}

/**
 * DTO for quiet hours configuration
 */
export class QuietHoursDto implements QuietHours {
  @ApiProperty({ description: "Whether quiet hours are enabled" })
  @IsBoolean()
  enabled!: boolean;

  @ApiProperty({ description: "Start time in HH:MM format" })
  @IsString()
  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
    message: "Start time must be in HH:MM format",
  })
  startTime!: string;

  @ApiProperty({ description: "End time in HH:MM format" })
  @IsString()
  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
    message: "End time must be in HH:MM format",
  })
  endTime!: string;

  @ApiProperty({ description: "Timezone for quiet hours" })
  @IsString()
  timezone!: string;

  @ApiProperty({
    description: "Days of week (0=Sunday, 6=Saturday)",
    type: [Number],
  })
  @IsArray()
  @IsInt({ each: true })
  @Min(0, { each: true })
  @Max(6, { each: true })
  daysOfWeek!: number[];
}

/**
 * Response DTO for notification preferences
 */
export class PreferenceResponseDto implements NotificationPreference {
  @ApiProperty({ description: "Preference ID" })
  id!: string;

  @ApiProperty({ description: "User ID" })
  userId!: string;

  @ApiProperty({ description: "Global email notifications toggle" })
  emailEnabled!: boolean;

  @ApiPropertyOptional({ description: "Email address for notifications" })
  emailAddress?: string;

  @ApiProperty({ description: "Per-type notification settings" })
  typeSettings!: Record<NotificationType, NotificationTypeSetting>;

  @ApiProperty({
    description: "Quiet hours configuration",
    type: QuietHoursDto,
  })
  quietHours!: QuietHours;

  @ApiProperty({ enum: DigestFrequency, description: "Digest frequency" })
  digestFrequency!: DigestFrequency;

  @ApiProperty({ description: "Digest delivery time in HH:MM format" })
  digestTime!: string;

  @ApiProperty({ description: "Whether system announcements are enabled" })
  systemAnnouncementsEnabled!: boolean;

  @ApiProperty({ description: "When preferences were created" })
  createdAt!: Date;

  @ApiProperty({ description: "When preferences were last updated" })
  updatedAt!: Date;
}

/**
 * Request DTO for updating preferences
 */
export class UpdatePreferenceRequestDto {
  @ApiPropertyOptional({ description: "Global email notifications toggle" })
  @IsOptional()
  @IsBoolean()
  emailEnabled?: boolean;

  @ApiPropertyOptional({ description: "Email address for notifications" })
  @IsOptional()
  @IsEmail()
  emailAddress?: string;

  @ApiPropertyOptional({ description: "Per-type notification settings" })
  @IsOptional()
  @IsObject()
  typeSettings?: Partial<
    Record<NotificationType, Partial<NotificationTypeSetting>>
  >;

  @ApiPropertyOptional({
    description: "Quiet hours configuration",
    type: QuietHoursDto,
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => QuietHoursDto)
  quietHours?: Partial<QuietHours>;

  @ApiPropertyOptional({
    enum: DigestFrequency,
    description: "Digest frequency",
  })
  @IsOptional()
  @IsEnum(DigestFrequency)
  digestFrequency?: DigestFrequency;

  @ApiPropertyOptional({ description: "Digest delivery time in HH:MM format" })
  @IsOptional()
  @IsString()
  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
    message: "Digest time must be in HH:MM format",
  })
  digestTime?: string;

  @ApiPropertyOptional({
    description: "Whether system announcements are enabled",
  })
  @IsOptional()
  @IsBoolean()
  systemAnnouncementsEnabled?: boolean;
}

/**
 * Request to update a single notification type setting
 */
export class UpdateTypeSettingRequestDto {
  @ApiProperty({
    enum: NotificationType,
    description: "Notification type to update",
  })
  @IsEnum(NotificationType)
  type!: NotificationType;

  @ApiPropertyOptional({ description: "Whether this type is enabled" })
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @ApiPropertyOptional({ description: "Whether to send email for this type" })
  @IsOptional()
  @IsBoolean()
  emailEnabled?: boolean;

  @ApiPropertyOptional({ description: "Whether to include in digest only" })
  @IsOptional()
  @IsBoolean()
  digestOnly?: boolean;
}
