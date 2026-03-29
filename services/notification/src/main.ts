import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { Logger } from "@nestjs/common";
import { NotificationModule } from "./notification.module";

async function bootstrap() {
  const logger = new Logger("NotificationService");
  const app = await NestFactory.create(NotificationModule);

  app.enableCors();

  const port = process.env.PORT || 39475;
  await app.listen(port);

  logger.log(`Notification Service running on port ${port}`);
}

bootstrap();
