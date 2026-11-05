import { NestExpressApplication } from '@nestjs/platform-express';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { setupE2eEnv } from './e2e-env';

setupE2eEnv();
// Env must be set before the app module (and ConfigModule) is loaded.
/* eslint-disable-next-line @typescript-eslint/no-require-imports */
const { AppModule } = require('../src/app.module') as typeof import('../src/app.module'); // prettier-ignore
/* eslint-disable-next-line @typescript-eslint/no-require-imports */
const { configureApp } = require('../src/main') as typeof import('../src/main');

describe('AppController (e2e)', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
  });

  afterAll(() => app.close());

  it('serves the API under /api', () => {
    return request(app.getHttpServer() as App)
      .get('/api')
      .expect(200)
      .expect('Hello World!');
  });

  it('keeps the widget outside the /api prefix', async () => {
    const server = app.getHttpServer() as App;
    await request(server).get('/api/widget/manifest.json').expect(404);
    await request(server).get('/clauses').expect(404);
  });
});
