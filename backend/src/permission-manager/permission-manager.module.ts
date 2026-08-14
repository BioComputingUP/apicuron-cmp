import { Module } from '@nestjs/common';
import { PermissionManagerController } from './permission-manager.controller';
import { PermissionModel } from './models/permission.model';
import { PermissionProjector } from './projectors/permission.projector';
import { DatabaseModule } from 'src/database/database.module';

@Module({
  imports: [DatabaseModule],
  controllers: [PermissionManagerController],
  providers: [PermissionModel, PermissionProjector],
  exports: [PermissionModel],
})
export class PermissionManagerModule {}
