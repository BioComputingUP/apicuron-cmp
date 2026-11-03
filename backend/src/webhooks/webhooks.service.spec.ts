import type { RecordedEvent } from '@biocomputingup/nestjs-kurrent';
import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { migrate } from 'drizzle-orm/libsql/migrator';
import type { DBClient } from '../database';
import * as schema from '../database/schema/schema';
import { verifyWebhookSignature } from './webhook-signing';
import {
  MAX_ATTEMPTS,
  RETRY_SCHEDULE_MS,
  WebhooksService,
} from './webhooks.service';

const grant = (id: string, clause = 'share'): RecordedEvent =>
  ({
    id,
    type: 'UserGrantedConsent',
    data: { orcidId: '0000-0002-1825-0097', clause_id: clause, timestamp: 1 },
    streamId: `clause-${clause}`,
    revision: 0n,
    created: new Date(),
  }) as unknown as RecordedEvent;

describe('WebhooksService', () => {
  let client: ReturnType<typeof createClient>;
  let db: DBClient;
  let service: WebhooksService;
  let fetchSpy: jest.SpyInstance;

  beforeAll(async () => {
    client = createClient({ url: 'file::memory:?cache=shared' });
    db = drizzle({ client, relations: schema.relations });
    await migrate(db, { migrationsFolder: 'drizzle' });
    service = new WebhooksService(db);
  });

  beforeEach(async () => {
    await client.execute('DELETE FROM webhook_deliveries');
    await client.execute('DELETE FROM webhooks');
    fetchSpy = jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(new Response(null, { status: 204 }));
  });

  afterEach(() => fetchSpy.mockRestore());
  afterAll(() => client.close());

  it('creates a webhook with consent events by default and returns the secret once', async () => {
    const created = await service.create(
      { url: 'https://example.org/hook' },
      '1',
    );
    expect(created.secret).toMatch(/^whsec_/);
    expect(created.events).toEqual([
      'UserGrantedConsent',
      'UserRevokedConsent',
    ]);
    const [listed] = await service.list();
    expect(listed).not.toHaveProperty('secret');
  });

  it('enqueues idempotently and respects event + clause filters', async () => {
    await service.create({ url: 'https://a.example/hook' }, '1');
    await service.create(
      { url: 'https://b.example/hook', clauses: ['other'] },
      '1',
    );
    await service.create(
      { url: 'https://c.example/hook', events: ['ClauseCreated'] },
      '1',
    );
    await service.create(
      { url: 'https://d.example/hook', enabled: false },
      '1',
    );

    expect(await service.enqueueForEvent(grant('e1'))).toBe(1);
    await service.enqueueForEvent(grant('e1')); // replay
    const rows = await db.select().from(schema.webhookDeliveries);
    expect(rows).toHaveLength(1);
    expect(rows[0].status).toBe('pending');
  });

  it('delivers a signed payload and marks success', async () => {
    const hook = await service.create({ url: 'https://a.example/hook' }, '1');
    await service.enqueueForEvent(grant('e2'));

    const due = await service.findDue(new Date(), 10);
    expect(due).toHaveLength(1);
    await service.attempt(due[0].delivery, due[0].webhook);

    const [url, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://a.example/hook');
    const headers = init.headers as Record<string, string>;
    expect(headers['X-CMP-Event']).toBe('UserGrantedConsent');
    expect(
      verifyWebhookSignature(
        hook.secret,
        Number(headers['X-CMP-Timestamp']),
        init.body as string,
        headers['X-CMP-Signature'],
      ),
    ).toBe(true);
    expect(JSON.parse(init.body as string)).toMatchObject({
      id: 'e2',
      type: 'UserGrantedConsent',
      data: { clauseIdentifier: 'share', status: 1 },
    });

    const [row] = await service.listDeliveries(hook.id);
    expect(row).toMatchObject({
      status: 'succeeded',
      attempts: 1,
      responseStatus: 204,
    });
    expect(await service.findDue(new Date(), 10)).toHaveLength(0);
  });

  it('retries with backoff and fails permanently after MAX_ATTEMPTS', async () => {
    fetchSpy.mockResolvedValue(new Response(null, { status: 500 }));
    const hook = await service.create({ url: 'https://a.example/hook' }, '1');
    await service.enqueueForEvent(grant('e3'));

    let now = new Date();
    for (let i = 1; i <= MAX_ATTEMPTS; i++) {
      const due = await service.findDue(now, 10);
      expect(due).toHaveLength(1);
      await service.attempt(due[0].delivery, due[0].webhook);
      const [row] = await service.listDeliveries(hook.id);
      expect(row.attempts).toBe(i);
      if (i < MAX_ATTEMPTS) {
        expect(row.status).toBe('pending');
        expect(
          row.nextAttemptAt!.getTime() - row.lastAttemptAt!.getTime(),
        ).toBe(RETRY_SCHEDULE_MS[i - 1]);
        // not due before the backoff elapses
        expect(
          await service.findDue(new Date(row.lastAttemptAt!.getTime() + 1), 10),
        ).toHaveLength(0);
        now = new Date(row.nextAttemptAt!.getTime() + 1);
      } else {
        expect(row.status).toBe('failed');
        expect(row.lastError).toBe('HTTP 500');
      }
    }
  });

  it('holds deliveries of disabled webhooks', async () => {
    const hook = await service.create({ url: 'https://a.example/hook' }, '1');
    await service.enqueueForEvent(grant('e4'));
    await service.update(hook.id, { enabled: false });
    expect(await service.findDue(new Date(), 10)).toHaveLength(0);
    await service.update(hook.id, { enabled: true });
    expect(await service.findDue(new Date(), 10)).toHaveLength(1);
  });

  it('records network errors', async () => {
    fetchSpy.mockRejectedValue(new Error('ECONNREFUSED'));
    const hook = await service.create({ url: 'https://a.example/hook' }, '1');
    const result = await service.sendTest(hook.id);
    expect(result).toEqual({ ok: false, status: null, error: 'ECONNREFUSED' });
    const [row] = await service.listDeliveries(hook.id);
    expect(row).toMatchObject({ eventType: 'ping', status: 'failed' });
  });

  it('rotates the secret', async () => {
    const hook = await service.create({ url: 'https://a.example/hook' }, '1');
    const rotated = await service.rotateSecret(hook.id);
    expect(rotated.secret).not.toBe(hook.secret);
  });

  it('removes a webhook with its delivery log', async () => {
    const hook = await service.create({ url: 'https://a.example/hook' }, '1');
    await service.enqueueForEvent(grant('e5'));
    await service.remove(hook.id);
    expect(await db.select().from(schema.webhookDeliveries)).toHaveLength(0);
    await expect(service.get(hook.id)).rejects.toThrow('not found');
  });
});
