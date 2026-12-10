import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // Room for the one-time localStorage import (a few thousand tracks).
  app.useBodyParser('json', { limit: '2mb' });
  app.enableCors();
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
