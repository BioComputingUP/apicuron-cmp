import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import {
  ConfigurableModuleBuilder,
  FactoryProvider,
  Inject,
  Logger,
} from '@nestjs/common';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { MigrationConfig } from 'drizzle-orm/migrator';
import * as schema from './schema/schema';

export type DBConfigType = {
  /** Path of the SQLite file (its folder is created if missing), or ':memory:'. */
  filePath: string;
  migrationConfig: MigrationConfig;
  /**
   * How long a write waits for a lock held by another process (for example
   * `npm run create-admin`) before failing with SQLITE_BUSY. Default 5000 ms.
   */
  busyTimeoutMs?: number;
};

/**
 * Opens the single SQLite connection used by the whole process.
 *
 * better-sqlite3 is synchronous and keeps one connection for its lifetime, so
 * writes from this process never compete with each other for the lock. WAL
 * lets readers and the writer proceed at the same time, and the busy timeout
 * covers the rare write from another process.
 */
export function openDatabase(options: DBConfigType) {
  if (options.filePath !== ':memory:') {
    // better-sqlite3 creates the file but not its folder
    mkdirSync(dirname(options.filePath), { recursive: true });
  }
  const sqlite = new Database(options.filePath, {
    timeout: options.busyTimeoutMs ?? 5000,
  });
  sqlite.pragma('journal_mode = WAL');
  sqlite.pragma('foreign_keys = ON');
  const db = drizzle({ client: sqlite, relations: schema.relations });
  migrate(db, options.migrationConfig);
  return db;
}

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

function connectionFactory(options: DBConfigType) {
  const logger = new Logger('ConnectionProvider');
  try {
    const client = openDatabase(options);
    logger.log('DB Client Instantiated and Schema Migrated');
    return client;
  } catch (error) {
    logger.error('Error Instantiating DB Client or Migrating Schema:');
    throw error;
  }
}
export type DBClient = ReturnType<typeof openDatabase>;

export const DBClientCoreProvider: FactoryProvider<DBClient> = {
  provide: INTERNAL_DB_CLIENT_TOKEN,
  inject: [MODULE_OPTIONS_TOKEN],
  useFactory: connectionFactory,
};
