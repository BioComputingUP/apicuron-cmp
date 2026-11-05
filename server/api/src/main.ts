import { Logger, RequestMethod, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { API_PREFIX, getAllowedOrigins } from './config/app-config';
import { serveDashboard } from './dashboard/serve-dashboard';
import { setupSwagger } from './util';

export function configureApp(app: NestExpressApplication) {
  app.setGlobalPrefix(API_PREFIX, {
    exclude: [
      { path: 'widget/widget.js', method: RequestMethod.GET },
      { path: 'widget/manifest.json', method: RequestMethod.GET },
    ],
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  const origins = getAllowedOrigins(app.get(ConfigService));
  app.enableCors({ origin: origins === '*' ? true : origins });
}

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // Stop subscriptions and flush checkpoints on SIGTERM (e.g. `docker stop`).
  app.enableShutdownHooks();
  configureApp(app);
  setupSwagger(app, `${API_PREFIX}/docs`);

  const dashboardDir = app.get(ConfigService).get<string>('DASHBOARD_DIR');
  if (dashboardDir) serveDashboard(app, dashboardDir);

  const origins = getAllowedOrigins(app.get(ConfigService));
  if (origins === '*') {
    logger.warn('CORS_ORIGINS is not set: any origin may call the API. Set it in production.');
  }

  const port = process.env.PORT ?? 3000;
  await app.listen(port);
  logger.log(`CMP backend listening on port ${port}`);
}

if (require.main == module) {
  bootstrap().catch((error: unknown) => {
    new Logger('Bootstrap').error(
      'Failed to start the CMP backend',
      error instanceof Error ? error.stack : String(error),
    );
    process.exit(1);
  });
}
