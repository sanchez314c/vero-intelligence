import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { CaseModule } from './case.module';

async function bootstrap() {
  const logger = new Logger('Bootstrap');

  try {
    const app = await NestFactory.create(CaseModule, {
      logger: ['error', 'warn', 'log'],
    });

    app.enableCors();

    const port = process.env.PORT || 41973;
    await app.listen(port);

    logger.log(`Case service running on port ${port}`);
  } catch (error) {
    const logger = new Logger('Bootstrap');
    logger.error(
      'Failed to start Case service',
      error instanceof Error ? error.stack : String(error),
    );
    process.exit(1);
  }
}

bootstrap();
