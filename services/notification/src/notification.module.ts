import { Module } from "@nestjs/common";
import { NotificationService } from "./services/notification.service";
import { NotificationController } from "./controllers/notification.controller";

@Module({
  imports: [],
  controllers: [NotificationController],
  providers: [NotificationService],
  exports: [NotificationService],
})
export class NotificationModule {}
