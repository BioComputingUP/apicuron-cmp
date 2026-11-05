import { Module } from '@nestjs/common';
import { OrcidController } from './orcid.controller';
import { OrcidService } from './orcid.service';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule } from '@nestjs/config';

@Module({
  imports: [HttpModule, ConfigModule],
  controllers: [OrcidController],
  providers: [OrcidService],
  exports: [OrcidService],
})
export class OrcidModule {}
