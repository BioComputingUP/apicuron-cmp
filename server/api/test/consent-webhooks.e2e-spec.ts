import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { createServer, type IncomingHttpHeaders, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import request from 'supertest';
import { setupE2eEnv } from './e2e-env';

setupE2eEnv();
/* eslint-disable @typescript-eslint/no-require-imports */
const { AppModule } = require('../src/app.module') as typeof import('../src/app.module');
const { configureApp } = require('../src/main') as typeof import('../src/main');
const { AuthService } =
  require('../src/auth/auth.service') as typeof import('../src/auth/auth.service');
const { OrcidService } =
  require('../src/orcid/orcid.service') as typeof import('../src/orcid/orcid.service');
const { verifyWebhookSignature } =
  require('../src/webhooks/webhook-signing') as typeof import('../src/webhooks/webhook-signing');
/* eslint-enable @typescript-eslint/no-require-imports */

const ORCID = '0000-0002-1825-0097';
const OTHER = '0000-0001-5109-3700';

type Received = { headers: IncomingHttpHeaders; body: string };

async function waitFor<T>(fn: () => Promise<T | undefined>, timeoutMs = 20_000): Promise<T> {
  const start = Date.now();
  for (;;) {
    const value = await fn();
    if (value !== undefined) return value;
    if (Date.now() - start > timeoutMs) throw new Error('Timed out waiting');
    await new Promise((r) => setTimeout(r, 250));
  }
}

describe('Consent + webhooks (e2e, real KurrentDB)', () => {
  let app: NestExpressApplication;
  let receiver: Server;
  const received: Received[] = [];
  let adminToken: string;
  let userToken: string;
  let otherToken: string;
  const clause = `e2e-${Date.now()}`;

  beforeAll(async () => {
    receiver = createServer((req, res) => {
      let body = '';
      req.on('data', (c: Buffer) => (body += c.toString()));
      req.on('end', () => {
        received.push({ headers: req.headers, body });
        res.statusCode = 204;
        res.end();
      });
    });
    await new Promise<void>((r) => receiver.listen(0, '127.0.0.1', r));

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(OrcidService)
      .useValue({ verifyOrcidId: jest.fn().mockResolvedValue(true) })
      .compile();
    app = moduleRef.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();

    const auth = app.get(AuthService);
    userToken = await auth.generateToken({ sub: ORCID, role: 'orcid_user' });
    otherToken = await auth.generateToken({ sub: OTHER, role: 'orcid_user' });
  });

  afterAll(async () => {
    await app?.close();
    receiver?.close();
  });

  const http = () => request(app.getHttpServer());

  it('sets up the first admin once', async () => {
    await http().get('/api/admin-auth/needs-setup').expect(200, { needsSetup: true });
    await http()
      .post('/api/admin-auth/setup')
      .send({ username: 'admin', password: 'secret123' })
      .expect(201);
    await http()
      .post('/api/admin-auth/setup')
      .send({ username: 'admin2', password: 'secret123' })
      .expect(409);
    const res = await http()
      .post('/api/admin-auth/login')
      .send({ username: 'admin', password: 'secret123' })
      .expect(201);
    adminToken = res.body.access_token;
  });

  it('validates clause input and creates a clause', async () => {
    await http()
      .post('/api/clauses')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ identifier: 'Bad Id!', name: 'x', description: 'y' })
      .expect(400);
    await http()
      .post('/api/clauses')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        identifier: clause,
        name: 'Share',
        description: 'Share with APICURON',
      })
      .expect(403);
    await http()
      .post('/api/clauses')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        identifier: clause,
        name: 'Share',
        description: 'Share with APICURON',
      })
      .expect(201);
  });

  it('registers a webhook for that clause', async () => {
    const { port } = receiver.address() as AddressInfo;
    const res = await http()
      .post('/api/webhooks')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ url: `http://127.0.0.1:${port}/hook`, clauses: [clause] })
      .expect(201);
    expect(res.body.secret).toMatch(/^whsec_/);
    (global as { webhookSecret?: string }).webhookSecret = res.body.secret;
    await http().get('/api/webhooks').expect(401);
  });

  it('only lets a user grant consent for themselves', async () => {
    await http()
      .post('/api/consent/grant')
      .set('Authorization', `Bearer ${otherToken}`)
      .send({ orcidId: ORCID, clauseIdentifier: clause })
      .expect(403);
    await http()
      .post('/api/consent/grant')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ orcidId: ORCID, clauseIdentifier: 'does-not-exist' })
      .expect(404);
    await http()
      .post('/api/consent/grant')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ orcidId: ORCID, clauseIdentifier: clause })
      .expect(201);
  });

  it('enforces read access rules (D2)', async () => {
    const decision = await waitFor(async () => {
      const res = await http()
        .get(`/api/consent/${clause}/${ORCID}`)
        .set('Authorization', `Bearer ${userToken}`);
      return res.status === 200 ? res.body : undefined;
    });
    expect(decision).toMatchObject({ user: { orcid: ORCID }, status: 1 });

    await http().get(`/api/consent/${clause}/${ORCID}`).expect(401);
    await http()
      .get(`/api/consent/${clause}/${ORCID}`)
      .set('Authorization', `Bearer ${otherToken}`)
      .expect(403);
    await http()
      .get(`/api/consent/${clause}/${ORCID}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(403);

    await http().get('/api/consent').expect(401);
    await http().get('/api/consent').set('Authorization', `Bearer ${userToken}`).expect(403);
    const all = await http()
      .get(`/api/consent/${clause}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(all.body.data).toEqual([{ orcid: ORCID, status: 1, timestamp: expect.any(String) }]);

    const everything = await http()
      .get('/api/consent')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    const mine = everything.body.data.find(
      (u: { user: { orcid: string } }) => u.user.orcid === ORCID,
    );
    expect(mine.decisions).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          status: 1,
          clause: expect.objectContaining({
            identifier: clause,
            name: 'Share',
          }),
        }),
      ]),
    );
  });

  it('delivers a signed webhook for the grant', async () => {
    const delivery = await waitFor(() =>
      Promise.resolve(received.find((r) => r.headers['x-cmp-event'] === 'UserGrantedConsent')),
    );
    const secret = (global as { webhookSecret?: string }).webhookSecret!;
    expect(
      verifyWebhookSignature(
        secret,
        Number(delivery.headers['x-cmp-timestamp']),
        delivery.body,
        delivery.headers['x-cmp-signature'] as string,
      ),
    ).toBe(true);
    expect(JSON.parse(delivery.body)).toMatchObject({
      type: 'UserGrantedConsent',
      data: { orcid: ORCID, clauseIdentifier: clause, status: 1 },
    });
  });
});
