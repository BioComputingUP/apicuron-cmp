import {
  IReactor,
  Reactor,
  type RecordedEvent,
} from '@biocomputingup/nestjs-kurrent';
import { Injectable, Logger } from '@nestjs/common';
import { WebhooksService } from './webhooks.service';

/**
 * Turns clause-category events into webhook deliveries (outbox pattern).
 *
 * Uses a persisted checkpoint (SqliteCheckpointStore), so events appended while
 * the server was down are still queued on restart. On the very first start it
 * begins at the current end of the stream (no notifications for history).
 * Errors keep the checkpoint in place (retry strategy) so no event is lost;
 * enqueueing is idempotent so re-processing never duplicates deliveries.
 */
@Injectable()
@Reactor({
  name: 'WebhookOutboxReactor',
  stream: '$ce-clause',
  startFrom: 'checkpoint',
  errorStrategy: 'retry',
})
export class WebhookOutboxReactor implements IReactor {
  private readonly logger = new Logger(WebhookOutboxReactor.name);

  constructor(private readonly webhooks: WebhooksService) {}

  async react(event: RecordedEvent): Promise<void> {
    const queued = await this.webhooks.enqueueForEvent(event);
    if (queued > 0) {
      this.logger.debug(
        `Queued ${queued} webhook deliveries for ${event.type}`,
      );
    }
  }
}
