import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { LibSQLDatabase } from 'drizzle-orm/libsql';
import { DatabaseConnectionToken } from './database.providers';
import * as schema from './schema/schema';
@Injectable()
export class DatabaseService implements OnModuleInit {
  constructor(
    @Inject(DatabaseConnectionToken)
    private dbClient: LibSQLDatabase<typeof schema>,
  ) {}
  logger = new Logger(DatabaseService.name);
  onModuleInit() {
    this.logger.log('DatabaseService has been initialized.');
  }
}
