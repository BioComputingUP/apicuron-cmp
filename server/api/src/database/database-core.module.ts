import { Global, Module } from '@nestjs/common';
import {
  DatabaseCoreModuleClass,
  DBClientCoreProvider,
  INTERNAL_DB_CLIENT_TOKEN,
} from './database.providers';

@Global()
@Module({
  providers: [DBClientCoreProvider],
  exports: [INTERNAL_DB_CLIENT_TOKEN],
})
export class DatabaseCoreModule extends DatabaseCoreModuleClass {}
