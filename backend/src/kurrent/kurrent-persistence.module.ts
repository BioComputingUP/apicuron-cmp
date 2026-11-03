import { CheckpointStoreToken } from '@biocomputingup/nestjs-kurrent';
import { Global, Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { SqliteCheckpointStore } from './sqlite-checkpoint.store';

/**
 * Global so that the KurrentSubscriptionManager (inside the library's global
 * KurrentModule) can resolve the optional CheckpointStoreToken.
 */
@Global()
@Module({
  imports: [DatabaseModule],
  providers: [
    SqliteCheckpointStore,
    { provide: CheckpointStoreToken, useExisting: SqliteCheckpointStore },
  ],
  exports: [CheckpointStoreToken],
})
export class KurrentPersistenceModule {}
