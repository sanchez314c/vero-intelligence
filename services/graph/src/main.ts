import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { Logger } from "@nestjs/common";
import { GraphModule } from "./graph.module";

const PORT = 38729;

async function bootstrap(): Promise<void> {
  const logger = new Logger("GraphService");

  try {
    const app = await NestFactory.create(GraphModule, {
      logger: ["error", "warn", "log"],
    });

    app.enableCors();

    await app.listen(PORT);
    logger.log(`Graph service running on port ${PORT}`);
  } catch (error) {
    logger.error(
      "Failed to start Graph service",
      error instanceof Error ? error.stack : error,
    );
    process.exit(1);
  }
}

bootstrap();
