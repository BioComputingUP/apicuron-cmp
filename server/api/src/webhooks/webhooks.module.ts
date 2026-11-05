import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { WebhookDispatcherService } from './webhook-dispatcher.service';
import { WebhookOutboxReactor } from './webhook-outbox.reactor';
import { WebhooksController } from './webhooks.controller';
import { WebhooksService } from './webhooks.service';

@Module({
  imports: [DatabaseModule],
  controllers: [WebhooksController],
  providers: [WebhooksService, WebhookOutboxReactor, WebhookDispatcherService],
  exports: [WebhooksService],
})
export class WebhooksModule {}
