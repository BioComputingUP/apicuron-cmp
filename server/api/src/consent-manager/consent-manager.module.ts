import { Module } from '@nestjs/common';
import { ConsentManagerController } from './consent-manager.controller';

import { DatabaseModule } from 'src/database/database.module';
import { ClauseManagerModule } from '../clause-manager/clause-manager.module';
import { OrcidModule } from '../orcid/orcid.module';

@Module({
  imports: [DatabaseModule, ClauseManagerModule, OrcidModule],
  controllers: [ConsentManagerController],
  providers: [],
  exports: [],
})
export class ConsentManagerModule {}
