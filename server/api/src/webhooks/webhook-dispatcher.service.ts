import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnModuleDestroy,
} from '@nestjs/common';
import { backgroundJobsEnabled } from '../config/app-config';
import { WebhooksService } from './webhooks.service';

export const DISPATCH_INTERVAL_MS = 2_000;
const BATCH_SIZE = 25;

/**
 * Periodically sends due deliveries from the outbox. Runs in the API process;
 * disabled in CLI runs (KURRENT_ENABLE_SUBSCRIPTIONS=false).
 */
@Injectable()
export class WebhookDispatcherService
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(WebhookDispatcherService.name);
  private timer: NodeJS.Timeout | null = null;
  private running = false;

  constructor(private readonly webhooks: WebhooksService) {}

  onApplicationBootstrap() {
    if (!backgroundJobsEnabled()) return;
    this.timer = setInterval(() => void this.tick(), DISPATCH_INTERVAL_MS);
    this.timer.unref();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  /** Processes one batch of due deliveries. Never runs concurrently. */
  async tick(now = new Date()): Promise<number> {
    if (this.running) return 0;
    this.running = true;
    try {
      const due = await this.webhooks.findDue(now, BATCH_SIZE);
      for (const { delivery, webhook } of due) {
        await this.webhooks.attempt(delivery, webhook);
      }
      return due.length;
    } catch (error: unknown) {
      this.logger.error(
        'Webhook dispatch failed',
        error instanceof Error ? error.stack : String(error),
      );
      return 0;
    } finally {
      this.running = false;
    }
  }
}
