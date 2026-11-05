import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { KurrentDBClient, jsonEvent } from '@kurrent/kurrentdb-client';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import request from 'supertest';
import { setupE2eEnv } from './e2e-env';

setupE2eEnv();
/* eslint-disable @typescript-eslint/no-require-imports */
const { AppModule } =
  require('../src/app.module') as typeof import('../src/app.module');
const { configureApp } = require('../src/main') as typeof import('../src/main');
/* eslint-enable @typescript-eslint/no-require-imports */

const ORCID = '0000-0002-1825-0097';

async function boot(): Promise<NestExpressApplication> {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>();
  configureApp(app);
  await app.init();
  return app;
}

/**
 * Regression test for persisted subscription checkpoints: consent events
 * appended while the backend is down must still produce webhook deliveries
 * once it restarts (and must not be delivered twice).
 */
describe('Webhook delivery across restarts (e2e, real KurrentDB)', () => {
  let receiver: Server;
  const received: { type: string; id: string }[] = [];
  const clause = `restart-${Date.now()}`;

  beforeAll(async () => {
    receiver = createServer((req, res) => {
      let body = '';
      req.on('data', (c: Buffer) => (body += c.toString()));
      req.on('end', () => {
        const parsed = JSON.parse(body) as { type: string; id: string };
        received.push(parsed);
        res.statusCode = 204;
        res.end();
      });
    });
    await new Promise<void>((r) => receiver.listen(0, '127.0.0.1', r));
  });

  afterAll(() => receiver.close());

  it('queues events appended during downtime after restart', async () => {
    // 1st run: set up admin, clause and webhook.
    let app = await boot();
    const http = () => request(app.getHttpServer());
    await http()
      .post('/admin-auth/setup')
      .send({ username: 'admin', password: 'secret123' });
    const login = await http()
      .post('/admin-auth/login')
      .send({ username: 'admin', password: 'secret123' });
    const admin = `Bearer ${login.body.access_token}`;
    await http()
      .post('/clauses')
      .set('Authorization', admin)
      .send({ identifier: clause, name: 'Share', description: 'd' })
      .expect(201);
    const { port } = receiver.address() as AddressInfo;
    await http()
      .post('/webhooks')
      .set('Authorization', admin)
      .send({ url: `http://127.0.0.1:${port}/hook`, clauses: [clause] })
      .expect(201);
    // let the subscription catch up and persist its checkpoint
    await new Promise((r) => setTimeout(r, 1500));
    await app.close();

    // Backend is down: a consent event is appended directly to the stream.
    const client = KurrentDBClient.connectionString(
      process.env.KURRENTDB_CONNECTION_STRING!,
    );
    const appended = jsonEvent({
      type: 'UserGrantedConsent',
      data: { orcidId: ORCID, clause_id: clause, timestamp: Date.now() },
    });
    await client.appendToStream(`clause-${clause}`, appended);
    await client.dispose();

    // 2nd run on the same SQLite file: the event must be delivered once.
    app = await boot();
    const deadline = Date.now() + 20_000;
    while (
      !received.some((r) => r.id === appended.id) &&
      Date.now() < deadline
    ) {
      await new Promise((r) => setTimeout(r, 250));
    }
    await new Promise((r) => setTimeout(r, 2500)); // allow possible duplicates
    await app.close();

    expect(received.filter((r) => r.id === appended.id)).toEqual([
      {
        ...received.find((r) => r.id === appended.id)!,
        type: 'UserGrantedConsent',
      },
    ]);
  });
});
