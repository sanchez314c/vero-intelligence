import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { Logger } from "@nestjs/common";
import { TimelineModule } from "./timeline.module";

async function bootstrap() {
  const logger = new Logger("Bootstrap");

  try {
    const app = await NestFactory.create(TimelineModule, {
      logger: ["error", "warn", "log"],
    });

    app.enableCors();

    const port = process.env.PORT || 47845;
    await app.listen(port);

    logger.log(`Timeline service is running on port ${port}`);
  } catch (error) {
    const logger = new Logger("Bootstrap");
    logger.error(
      "Failed to start Timeline service",
      error instanceof Error ? error.stack : String(error),
    );
    process.exit(1);
  }
}

bootstrap();
