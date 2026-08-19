import { Module } from '@nestjs/common';
import { ClauseManagerController } from './clause-manager.controller';
import { ClauseModel } from './models/clause.model';
import { ClauseProjector } from './projectors/clause.projector';
import { DatabaseModule } from 'src/database/database.module';

@Module({
  imports: [DatabaseModule],
  controllers: [ClauseManagerController],
  providers: [ClauseModel, ClauseProjector],
  exports: [ClauseModel],
})
export class ClauseManagerModule {}
