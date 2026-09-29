process.env.KURRENT_ENABLE_SUBSCRIPTIONS = 'false';

import { CommandFactory } from 'nest-commander';
import { AppModule } from './app.module';
import { Logger, Module } from '@nestjs/common';
import { CreateAdminQuestionSet } from './commands/create-admin/create-admin.question-set';
import { CreateAdminCommand } from './commands/create-admin/create-admin';

async function bootstrap() {
  await CommandFactory.run(
    AppModule.withProviders([CreateAdminQuestionSet, CreateAdminCommand]),
    { logger: new Logger('AppCli') },
  );
}

bootstrap();
