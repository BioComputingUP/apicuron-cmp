import { repl } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  await repl(AppModule);
}

if (require.main == module) {
  bootstrap().catch(() => {});
}
