import { Module } from '@nestjs/common';
import { ConsentManagerController } from './consent-manager.controller';

import { DatabaseModule } from 'src/database/database.module';
import { PermissionManagerModule } from '../permission-manager/permission-manager.module';

@Module({
  imports: [DatabaseModule, PermissionManagerModule],
  controllers: [ConsentManagerController],
  providers: [],
  exports: [],
})
export class ConsentManagerModule {}
