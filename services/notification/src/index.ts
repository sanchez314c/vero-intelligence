/**
 * @vero/notification-service
 *
 * Notification Service for the Vero platform.
 *
 * Provides:
 * - User notification management
 * - In-app notifications
 * - Read/unread tracking
 * - Template-based notification rendering
 */

// Module
export { NotificationModule } from "./notification.module";

// Services
export {
  NotificationService,
  type Notification,
} from "./services/notification.service";

// Controllers
export { NotificationController } from "./controllers/notification.controller";

// DTOs
export * from "./dto/notification.dto";
export * from "./dto/send-notification.dto";
export * from "./dto/preference.dto";

// Entities
export * from "./entities/notification.entity";
export * from "./entities/preference.entity";

// Templates
export * from "./templates/index";
