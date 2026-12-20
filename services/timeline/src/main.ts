import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { Logger } from "@nestjs/common";
import { TimelineModule } from "./timeline.module";

async function bootstrap() {
  const logger = new Logger("TimelineService");

  const app = await NestFactory.create(TimelineModule, {
    logger: ["error", "warn", "log"],
  });

  app.enableCors({
    origin: process.env["CORS_ORIGINS"]?.split(",") || [
      "http://localhost:51892",
      "http://localhost:47231",
    ],
    credentials: true,
  });

  const port =
    process.env["TIMELINE_SERVICE_PORT"] || process.env["PORT"] || 47845;

  await app.listen(port);
  logger.log(`Timeline service running on port ${port}`);
}

bootstrap().catch((error) => {
  console.error("Failed to start Timeline service:", error);
  process.exit(1);
});
