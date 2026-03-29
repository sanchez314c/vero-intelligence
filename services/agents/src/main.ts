import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { Logger } from "@nestjs/common";
import { AgentsModule } from "./agents.module";

async function bootstrap() {
  const logger = new Logger("AgentsService");

  const app = await NestFactory.create(AgentsModule, {
    logger: ["error", "warn", "log"],
  });

  app.enableCors({
    origin: process.env["CORS_ORIGINS"]?.split(",") || [
      "http://localhost:53000",
    ],
    credentials: true,
  });

  const port =
    process.env["AGENTS_SERVICE_PORT"] || process.env["PORT"] || 41256;

  await app.listen(port);
  logger.log(`Agents service running on port ${port}`);
}

bootstrap().catch((error) => {
  console.error("Failed to start Agents service:", error);
  process.exit(1);
});
