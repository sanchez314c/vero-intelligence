import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { Logger } from "@nestjs/common";
import { AdversarialModule } from "./adversarial.module";

async function bootstrap() {
  const logger = new Logger("AdversarialService");

  const app = await NestFactory.create(AdversarialModule, {
    logger: ["error", "warn", "log"],
  });

  app.enableCors({
    origin: process.env["CORS_ORIGINS"]?.split(",") || [
      "http://localhost:53000",
    ],
    credentials: true,
  });

  const port =
    process.env["ADVERSARIAL_SERVICE_PORT"] || process.env["PORT"] || 48921;

  await app.listen(port);
  logger.log(`Adversarial service running on port ${port}`);
}

bootstrap().catch((error) => {
  console.error("Failed to start Adversarial service:", error);
  process.exit(1);
});
