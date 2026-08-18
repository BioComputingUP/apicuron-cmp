import { Module } from '@nestjs/common';
import { PermissionManagerController } from './permission-manager.controller';
import { ClauseModel } from './models/permission.model';
import { PermissionProjector } from './projectors/permission.projector';
import { DatabaseModule } from 'src/database/database.module';

@Module({
  imports: [DatabaseModule],
  controllers: [PermissionManagerController],
  providers: [ClauseModel, PermissionProjector],
  exports: [ClauseModel],
})
export class PermissionManagerModule {}
