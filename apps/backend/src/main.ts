// App entrypoint. Boots Nest, applies global validation + CORS, starts HTTP listener.
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  app.enableCors({ origin: process.env.FRONTEND_URL || '*' });

  // TODO: app.useGlobalFilters(new HttpExceptionFilter()) — see common/filters
  // TODO: app.setGlobalPrefix('api') if you want everything under /api/*

  const port = process.env.PORT || 3000;
  await app.listen(port);
  console.log(`SharePlate backend running on port ${port}`);
}
bootstrap();
