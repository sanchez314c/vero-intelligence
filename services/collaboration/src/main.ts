import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { CollaborationModule } from "./collaboration.module";

async function bootstrap() {
  const app = await NestFactory.create(CollaborationModule);

  app.enableCors();

  const port = process.env.PORT || 42318;
  await app.listen(port);

  console.log(`Collaboration service running on port ${port}`);
}

bootstrap();
