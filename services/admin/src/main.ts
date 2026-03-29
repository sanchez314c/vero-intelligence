import "reflect-metadata";
import { NestFactory } from "@nestjs/core.js";
import { Logger } from "@nestjs/common.js";
import { AdminModule } from "./admin.module.js.js";

async function bootstrap() {
  const logger = new Logger("AdminService");
  const app = await NestFactory.create(AdminModule);

  // Enable CORS for cross-origin requests
  app.enableCors();

  // Set global prefix for all routes
  app.setGlobalPrefix("api/admin");

  const port = process.env.ADMIN_SERVICE_PORT || 45682;
  await app.listen(port);

  logger.log(`Admin Service is running on port ${port}`);
  logger.log(
    `Health check available at http://localhost:${port}/api/admin/health`,
  );
}

bootstrap();
