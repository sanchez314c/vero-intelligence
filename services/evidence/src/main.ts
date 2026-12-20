import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { Logger, ValidationPipe } from "@nestjs/common";
import { EvidenceModule } from "./evidence.module";

async function bootstrap() {
  const logger = new Logger("Bootstrap");

  try {
    const app = await NestFactory.create(EvidenceModule, {
      logger: ["error", "warn", "log"],
    });

    // Global validation pipe — strips unknown properties and validates all incoming DTOs
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    // Restrict CORS to configured origins only (not wildcard)
    app.enableCors({
      origin: process.env["CORS_ORIGINS"]?.split(",") || [
        "http://localhost:51892",
        "http://localhost:47231",
      ],
      credentials: true,
    });

    const port = process.env.PORT || 39284;
    await app.listen(port);

    logger.log(`Evidence service running on port ${port}`);
  } catch (error) {
    const logger = new Logger("Bootstrap");
    logger.error(
      "Failed to start Evidence service",
      error instanceof Error ? error.stack : String(error),
    );
    process.exit(1);
  }
}

bootstrap();
