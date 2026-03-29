import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { Logger } from "@nestjs/common";
import { HypothesisModule } from "./hypothesis.module";

async function bootstrap() {
  const logger = new Logger("Bootstrap");

  try {
    const app = await NestFactory.create(HypothesisModule, {
      logger: ["error", "warn", "log"],
    });

    app.enableCors();

    const port = process.env.PORT || 40562;
    await app.listen(port);

    logger.log(`Hypothesis service running on port ${port}`);
  } catch (error) {
    const logger = new Logger("Bootstrap");
    logger.error(
      "Failed to start Hypothesis service",
      error instanceof Error ? error.stack : error,
    );
    process.exit(1);
  }
}

bootstrap();
