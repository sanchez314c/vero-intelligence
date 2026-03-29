import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { Logger } from "@nestjs/common";
import { SearchModule } from "./search.module";

async function bootstrap(): Promise<void> {
  const logger = new Logger("SearchService");

  try {
    const app = await NestFactory.create(SearchModule, {
      logger: ["error", "warn", "log"],
    });

    app.enableCors();

    const port = process.env.PORT ?? 46192;
    await app.listen(port);

    logger.log(`Search service running on port ${port}`);
  } catch (error) {
    logger.error(
      "Failed to start search service",
      error instanceof Error ? error.stack : String(error),
    );
    process.exit(1);
  }
}

bootstrap();
