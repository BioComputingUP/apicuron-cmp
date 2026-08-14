import { Module } from '@nestjs/common';
import { ConsentManagerController } from './consent-manager.controller';
import { CqrsModule } from '@nestjs/cqrs';

import { OrcidPermissionGrantedHandler } from './event-handlers';
import { CheckpointStoreToken } from '@biocomputingup/nestjs-kurrent';
import { DrizzleCheckpointStore } from '../database';
import { PermissionManagerModule } from '../permission-manager/permission-manager.module';
import { DatabaseModule } from 'src/database/database.module';

@Module({
  imports: [DatabaseModule, PermissionManagerModule],
  controllers: [ConsentManagerController],
  providers: [
    OrcidPermissionGrantedHandler,
    DrizzleCheckpointStore,
    {
      provide: CheckpointStoreToken,
      useExisting: DrizzleCheckpointStore,
    },
  ],
  exports: [],
})
export class ConsentManagerModule {}
