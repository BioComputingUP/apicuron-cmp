import { DynamicModule, Module } from '@nestjs/common';
import {
  DatabaseConnectionToken,
  INTERNAL_DB_CLIENT_TOKEN,
  ASYNC_OPTIONS_TYPE,
  OPTIONS_TYPE,
  DBClient,
} from './database.providers';
import { DatabaseService } from './database.service';
import { DatabaseCoreModule } from './database-core.module';

@Module({
  providers: [
    {
      provide: DatabaseConnectionToken,
      inject: [INTERNAL_DB_CLIENT_TOKEN],
      useFactory: (dbClient: DBClient) => dbClient,
    },
    DatabaseService,
  ],
  exports: [DatabaseConnectionToken, DatabaseService],
})
export class DatabaseModule {
  static forRoot(options: typeof OPTIONS_TYPE): DynamicModule {
    return {
      module: DatabaseModule,
      imports: [DatabaseCoreModule.forRoot(options)],
    };
  }

  static forRootAsync(options: typeof ASYNC_OPTIONS_TYPE): DynamicModule {
    return {
      module: DatabaseModule,
      imports: [DatabaseCoreModule.forRootAsync(options)],
    };
  }
}
