import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { DatabaseConnectionToken, type DBClient } from './database.providers';
@Injectable()
export class DatabaseService implements OnModuleInit {
  constructor(
    @Inject(DatabaseConnectionToken)
    private _dbClient: DBClient,
  ) {}
  logger = new Logger(DatabaseService.name);
  onModuleInit() {
    this.logger.log('DatabaseService has been initialized.');
  }
}
