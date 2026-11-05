process.env.KURRENT_ENABLE_SUBSCRIPTIONS = 'false';

import { CommandFactory } from 'nest-commander';
import { AppModule } from './app.module';
import { Logger } from '@nestjs/common';
import { CreateAdminQuestionSet } from './commands/create-admin/create-admin.question-set';
import { CreateAdminCommand } from './commands/create-admin/create-admin';

async function bootstrap() {
  await CommandFactory.run(
    AppModule.withProviders([CreateAdminQuestionSet, CreateAdminCommand]),
    { logger: new Logger('AppCli') },
  );
}

bootstrap().catch((error: unknown) => {
  new Logger('AppCli').error(
    error instanceof Error ? (error.stack ?? error.message) : String(error),
  );
  process.exit(1);
});
