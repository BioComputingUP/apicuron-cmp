import type { RecordedEvent } from '@biocomputingup/nestjs-kurrent';
import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { and, asc, desc, eq, lte } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { type DBClient, InjectDBClient } from '../database';
import {
  WebhookDeliveryStatus,
  webhookDeliveries,
  webhooks,
} from '../database/schema/schema';
import type {
  CreateWebhookDto,
  UpdateWebhookDto,
  WebhookDeliveryDto,
  WebhookDto,
  WebhookTestResultDto,
  WebhookWithSecretDto,
} from './dto/webhook.dto';
import {
  DEFAULT_WEBHOOK_EVENT_TYPES,
  PING_EVENT_TYPE,
  toWebhookEvent,
  type WebhookPayload,
} from './webhook-events';
import {
  DELIVERY_HEADER,
  EVENT_HEADER,
  generateWebhookSecret,
  SIGNATURE_HEADER,
  signWebhookPayload,
  TIMESTAMP_HEADER,
} from './webhook-signing';

type WebhookRow = typeof webhooks.$inferSelect;
type DeliveryRow = typeof webhookDeliveries.$inferSelect;

export const WEBHOOK_TIMEOUT_MS = 10_000;
/** Delay before attempt n+1 (index = attempts already made - 1). ~24h in total. */
export const RETRY_SCHEDULE_MS = [
  30_000, // 30 s
  60_000, // 1 min
  5 * 60_000,
  15 * 60_000,
  30 * 60_000,
  60 * 60_000, // 1 h
  2 * 60 * 60_000,
  4 * 60 * 60_000,
  8 * 60 * 60_000,
  8 * 60 * 60_000,
];
export const MAX_ATTEMPTS = RETRY_SCHEDULE_MS.length + 1;

export type SendResult = {
  ok: boolean;
  status: number | null;
  error: string | null;
};

function toDto(row: WebhookRow): WebhookDto {
  return {
    id: row.id,
    url: row.url,
    events: row.events,
    clauses: row.clauses ?? null,
    description: row.description ?? null,
    enabled: row.enabled,
    createdBy: row.createdBy,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function toDeliveryDto(row: DeliveryRow): WebhookDeliveryDto {
  return {
    id: row.id,
    eventId: row.eventId,
    eventType: row.eventType,
    status: row.status,
    attempts: row.attempts,
    nextAttemptAt: row.nextAttemptAt ?? null,
    lastAttemptAt: row.lastAttemptAt ?? null,
    responseStatus: row.responseStatus ?? null,
    lastError: row.lastError ?? null,
    createdAt: row.createdAt,
  };
}

@Injectable()
export class WebhooksService {
  private readonly logger = new Logger(WebhooksService.name);

  constructor(@InjectDBClient() private readonly db: DBClient) {}

  // ---------------------------------------------------------------- admin CRUD

  async list(): Promise<WebhookDto[]> {
    const rows = await this.db
      .select()
      .from(webhooks)
      .orderBy(asc(webhooks.createdAt));
    return rows.map(toDto);
  }

  async get(id: string): Promise<WebhookDto> {
    return toDto(await this.getRow(id));
  }

  async create(
    dto: CreateWebhookDto,
    adminId: string,
  ): Promise<WebhookWithSecretDto> {
    const now = new Date();
    const [row] = await this.db
      .insert(webhooks)
      .values({
        id: randomUUID(),
        url: dto.url,
        secret: generateWebhookSecret(),
        events: dto.events ?? DEFAULT_WEBHOOK_EVENT_TYPES,
        clauses: dto.clauses?.length ? dto.clauses : null,
        description: dto.description ?? null,
        enabled: dto.enabled ?? true,
        createdBy: adminId,
        createdAt: now,
        updatedAt: now,
      })
      .returning();
    return { ...toDto(row), secret: row.secret };
  }

  async update(id: string, dto: UpdateWebhookDto): Promise<WebhookDto> {
    await this.getRow(id);
    const set: Partial<WebhookRow> = { updatedAt: new Date() };
    if (dto.url !== undefined) set.url = dto.url;
    if (dto.events !== undefined) set.events = dto.events;
    if (dto.clauses !== undefined) {
      set.clauses = dto.clauses.length ? dto.clauses : null;
    }
    if (dto.description !== undefined) set.description = dto.description;
    if (dto.enabled !== undefined) set.enabled = dto.enabled;
    const [row] = await this.db
      .update(webhooks)
      .set(set)
      .where(eq(webhooks.id, id))
      .returning();
    return toDto(row);
  }

  async remove(id: string): Promise<void> {
    await this.getRow(id);
    await this.db.delete(webhooks).where(eq(webhooks.id, id));
  }

  async rotateSecret(id: string): Promise<WebhookWithSecretDto> {
    await this.getRow(id);
    const [row] = await this.db
      .update(webhooks)
      .set({ secret: generateWebhookSecret(), updatedAt: new Date() })
      .where(eq(webhooks.id, id))
      .returning();
    return { ...toDto(row), secret: row.secret };
  }

  async listDeliveries(id: string, limit = 100): Promise<WebhookDeliveryDto[]> {
    await this.getRow(id);
    const rows = await this.db
      .select()
      .from(webhookDeliveries)
      .where(eq(webhookDeliveries.webhookId, id))
      .orderBy(desc(webhookDeliveries.createdAt))
      .limit(Math.min(Math.max(limit, 1), 500));
    return rows.map(toDeliveryDto);
  }

  /** Sends a `ping` event synchronously and records it in the delivery log. */
  async sendTest(id: string): Promise<WebhookTestResultDto> {
    const webhook = await this.getRow(id);
    const payload: WebhookPayload = {
      id: randomUUID(),
      type: PING_EVENT_TYPE,
      occurredAt: new Date().toISOString(),
      data: {},
    };
    const deliveryId = randomUUID();
    const result = await this.send(webhook, deliveryId, payload);
    await this.db.insert(webhookDeliveries).values({
      id: deliveryId,
      webhookId: webhook.id,
      eventId: payload.id,
      eventType: payload.type,
      payload: JSON.stringify(payload),
      status: result.ok
        ? WebhookDeliveryStatus.Succeeded
        : WebhookDeliveryStatus.Failed,
      attempts: 1,
      lastAttemptAt: new Date(),
      responseStatus: result.status,
      lastError: result.error,
    });
    return result;
  }

  // ------------------------------------------------------------------ outbox

  /**
   * Queues one delivery per matching, enabled webhook. Idempotent: replaying
   * the same event never creates a second delivery (unique webhook+event).
   */
  async enqueueForEvent(event: RecordedEvent): Promise<number> {
    const mapped = toWebhookEvent(event);
    if (!mapped) return 0;

    const targets = (
      await this.db.select().from(webhooks).where(eq(webhooks.enabled, true))
    ).filter(
      (hook) =>
        hook.events.includes(mapped.payload.type) &&
        (!hook.clauses?.length ||
          (mapped.clauseIdentifier !== null &&
            hook.clauses.includes(mapped.clauseIdentifier))),
    );
    if (targets.length === 0) return 0;

    const now = new Date();
    const body = JSON.stringify(mapped.payload);
    await this.db
      .insert(webhookDeliveries)
      .values(
        targets.map((hook) => ({
          id: randomUUID(),
          webhookId: hook.id,
          eventId: mapped.payload.id,
          eventType: mapped.payload.type,
          payload: body,
          status: WebhookDeliveryStatus.Pending,
          attempts: 0,
          nextAttemptAt: now,
          createdAt: now,
        })),
      )
      .onConflictDoNothing();
    return targets.length;
  }

  /** Deliveries that are due, oldest first, for enabled webhooks. */
  async findDue(now: Date, limit: number) {
    return this.db
      .select({ delivery: webhookDeliveries, webhook: webhooks })
      .from(webhookDeliveries)
      .innerJoin(webhooks, eq(webhookDeliveries.webhookId, webhooks.id))
      .where(
        and(
          eq(webhookDeliveries.status, WebhookDeliveryStatus.Pending),
          lte(webhookDeliveries.nextAttemptAt, now),
          eq(webhooks.enabled, true),
        ),
      )
      .orderBy(asc(webhookDeliveries.createdAt))
      .limit(limit);
  }

  /** Attempts one delivery and records the outcome / schedules the retry. */
  async attempt(
    delivery: DeliveryRow,
    webhook: WebhookRow,
  ): Promise<SendResult> {
    const payload = JSON.parse(delivery.payload) as WebhookPayload;
    const result = await this.send(webhook, delivery.id, payload);
    const attempts = delivery.attempts + 1;
    const now = new Date();

    let status: WebhookDeliveryStatus = WebhookDeliveryStatus.Pending;
    let nextAttemptAt: Date | null = null;
    if (result.ok) {
      status = WebhookDeliveryStatus.Succeeded;
    } else if (attempts >= MAX_ATTEMPTS) {
      status = WebhookDeliveryStatus.Failed;
      this.logger.warn(
        `Delivery ${delivery.id} of ${delivery.eventType} to ${webhook.url} failed permanently after ${attempts} attempts`,
      );
    } else {
      nextAttemptAt = new Date(now.getTime() + RETRY_SCHEDULE_MS[attempts - 1]);
    }

    await this.db
      .update(webhookDeliveries)
      .set({
        status,
        attempts,
        nextAttemptAt,
        lastAttemptAt: now,
        responseStatus: result.status,
        lastError: result.error,
      })
      .where(eq(webhookDeliveries.id, delivery.id));
    return result;
  }

  private async send(
    webhook: WebhookRow,
    deliveryId: string,
    payload: WebhookPayload,
  ): Promise<SendResult> {
    const body = JSON.stringify(payload);
    const timestamp = Math.floor(Date.now() / 1000);
    try {
      const response = await fetch(webhook.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'APICURON-CMP-Webhooks/1.0',
          [EVENT_HEADER]: payload.type,
          [DELIVERY_HEADER]: deliveryId,
          [TIMESTAMP_HEADER]: String(timestamp),
          [SIGNATURE_HEADER]: signWebhookPayload(
            webhook.secret,
            timestamp,
            body,
          ),
        },
        body,
        redirect: 'manual',
        signal: AbortSignal.timeout(WEBHOOK_TIMEOUT_MS),
      });
      const ok = response.status >= 200 && response.status < 300;
      return {
        ok,
        status: response.status,
        error: ok ? null : `HTTP ${response.status}`,
      };
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.name === 'TimeoutError'
            ? `Timed out after ${WEBHOOK_TIMEOUT_MS / 1000}s`
            : error.message
          : String(error);
      return { ok: false, status: null, error: message.slice(0, 500) };
    }
  }

  private async getRow(id: string): Promise<WebhookRow> {
    const [row] = await this.db
      .select()
      .from(webhooks)
      .where(eq(webhooks.id, id))
      .limit(1);
    if (!row) throw new NotFoundException(`Webhook ${id} not found`);
    return row;
  }
}
