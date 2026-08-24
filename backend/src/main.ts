import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { setupSwagger } from './util';
import { NestExpressApplication } from '@nestjs/platform-express';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  setupSwagger(app);
  app.enableCors();

  await app.listen(process.env.PORT ?? 3000);
}

if (require.main == module) {
  bootstrap().catch(() => {});
}
