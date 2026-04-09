import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
} from "@nestjs/common";
import { NotificationService } from "../services/notification.service";

@Controller("notifications")
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @Get("health")
  health(): { status: string; service: string; timestamp: string } {
    return {
      status: "ok",
      service: "notification",
      timestamp: new Date().toISOString(),
    };
  }

  @Get()
  async getUserNotifications(@Query("userId") userId: string) {
    return this.notificationService.findByUser(userId);
  }

  @Get("unread-count")
  async getUnreadCount(@Query("userId") userId: string) {
    const count = await this.notificationService.getUnreadCount(userId);
    return { count };
  }

  @Post()
  async createNotification(
    @Body()
    body: {
      userId: string;
      type: string;
      title: string;
      message: string;
    },
  ) {
    return this.notificationService.create(
      body.userId,
      body.type,
      body.title,
      body.message,
    );
  }

  @Patch(":id/read")
  async markAsRead(@Param("id") id: string, @Query("userId") userId: string) {
    const success = await this.notificationService.markAsRead(id, userId);
    return { success };
  }
}
