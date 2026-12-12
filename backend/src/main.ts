import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // Room for the one-time localStorage import (a few thousand tracks).
  app.useBodyParser('json', { limit: '2mb' });
  // The audio proxy streams byte ranges; the browser needs these headers.
  app.enableCors({
    exposedHeaders: ['Content-Range', 'Content-Length', 'Accept-Ranges'],
  });
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
