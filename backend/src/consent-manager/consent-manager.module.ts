import { Module } from '@nestjs/common';
import { ConsentManagerService } from './services/consent-manager.service';
import { ConsentManagerController } from './consent-manager.controller';
import { CqrsModule } from '@nestjs/cqrs';
import { GrantConsentCommandHandler } from './command-handlers/grant-consent.command-handler';
import { RevokeConsentCommandHandler } from './command-handlers/revoke-consent.command-handler';
import { OrcidPermissionGrantedHandler } from './event-handlers';
import { CheckpointStoreToken } from '@biocomputingup/nestjs-kurrent';
import { DrizzleCheckpointStore } from '../database';
import { PermissionManagerModule } from '../permission-manager/permission-manager.module';

@Module({
  imports: [CqrsModule.forRoot(), PermissionManagerModule],
  controllers: [ConsentManagerController],
  providers: [
    GrantConsentCommandHandler,
    RevokeConsentCommandHandler,
    ConsentManagerService,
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
