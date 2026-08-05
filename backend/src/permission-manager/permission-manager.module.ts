import { Module } from '@nestjs/common';
import { PermissionManagerController } from './permission-manager.controller';
import { PermissionModel } from './models/permission.model';
import { PermissionProjector } from './projectors/permission.projector';

@Module({
  imports: [],
  controllers: [PermissionManagerController],
  providers: [PermissionModel, PermissionProjector],
  exports: [PermissionModel],
})
export class PermissionManagerModule {}
