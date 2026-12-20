import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { Logger } from "@nestjs/common";
import { AuthModule } from "./auth.module";

async function bootstrap() {
  const logger = new Logger("AuthService");

  const app = await NestFactory.create(AuthModule, {
    logger: ["error", "warn", "log"],
  });

  // Enable CORS — restrict to known origins (frontend port 51892, gateway 47231)
  app.enableCors({
    origin: process.env["CORS_ORIGINS"]?.split(",") || [
      "http://localhost:51892",
      "http://localhost:47231",
    ],
    credentials: true,
  });

  const port = process.env["AUTH_SERVICE_PORT"] || process.env["PORT"] || 38451;

  await app.listen(port);
  logger.log(`Auth service running on port ${port}`);
}

bootstrap().catch((error) => {
  console.error("Failed to start Auth service:", error);
  process.exit(1);
});
