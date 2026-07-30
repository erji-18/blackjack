import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');

  // In production the frontend is same-origin behind nginx, so CORS is only
  // needed for a local `vite dev` against this backend.
  if (process.env.NODE_ENV !== 'production') {
    app.enableCors();
  }

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port, '0.0.0.0');
}

void bootstrap();
