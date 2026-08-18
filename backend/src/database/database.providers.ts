import { Client, Config, createClient } from '@libsql/client';
import {
  ConfigurableModuleBuilder,
  FactoryProvider,
  Inject,
  Logger,
} from '@nestjs/common';
// import { DrizzleConfig } from 'drizzle-orm';
import { drizzle, LibSQLDatabase } from 'drizzle-orm/libsql';
import * as schema from './schema/schema';
import { migrate } from 'drizzle-orm/libsql/migrator';
import { MigrationConfig } from 'drizzle-orm/migrator';
import { ExtractTablesWithRelations } from 'drizzle-orm';

export type DBConfigType = {
  connection: Config;
  migrationConfig: MigrationConfig;
};

export const {
  ConfigurableModuleClass: DatabaseCoreModuleClass,
  MODULE_OPTIONS_TOKEN,
  ASYNC_OPTIONS_TYPE,
  OPTIONS_TYPE,
} = new ConfigurableModuleBuilder<DBConfigType>()
  .setClassMethodName('forRoot')
  .setFactoryMethodName('forRootAsync')
  .build();

export const INTERNAL_DB_CLIENT_TOKEN = 'INTERNAL_DB_CLIENT_TOKEN';
export const DatabaseConnectionToken = 'DatabaseConnectionToken';
export const InjectDBClient = () => Inject(DatabaseConnectionToken);

async function connectionFactory(options: DBConfigType) {
  const logger = new Logger('ConnectionProvider');
  try {
    const libsqlClient = createClient(options.connection);
    const client = drizzle({
      client: libsqlClient,
      relations: schema.relations,
    });
    await migrate(client, options.migrationConfig);
    logger.log('DB Client Instantiated and Schema Migrated');
    return client;
  } catch (error) {
    logger.error('Error Instantiating DB Client or Migrating Schema:');
    throw error;
  }
}
export type DBClient = Awaited<ReturnType<typeof connectionFactory>>;

export const DBClientCoreProvider: FactoryProvider<DBClient> = {
  provide: INTERNAL_DB_CLIENT_TOKEN,
  inject: [MODULE_OPTIONS_TOKEN],
  useFactory: connectionFactory,
};
