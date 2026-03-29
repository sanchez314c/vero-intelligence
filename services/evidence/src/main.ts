import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { Logger } from "@nestjs/common";
import { EvidenceModule } from "./evidence.module";

async function bootstrap() {
  const logger = new Logger("Bootstrap");

  try {
    const app = await NestFactory.create(EvidenceModule, {
      logger: ["error", "warn", "log"],
    });

    app.enableCors();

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
