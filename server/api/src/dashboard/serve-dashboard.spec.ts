import { Controller, Get } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { App } from 'supertest/types';
import { serveDashboard } from './serve-dashboard';

@Controller('things')
class ThingsController {
  @Get()
  list() {
    return ['a'];
  }
}

describe('serveDashboard', () => {
  let app: NestExpressApplication;
  let server: App;

  beforeAll(async () => {
    const dir = mkdtempSync(join(tmpdir(), 'cmp-dashboard-'));
    writeFileSync(join(dir, 'index.html'), '<html>dashboard</html>');
    writeFileSync(join(dir, 'main-ABC123.js'), 'console.log(1)');

    const moduleRef = await Test.createTestingModule({ controllers: [ThingsController] }).compile();
    app = moduleRef.createNestApplication<NestExpressApplication>();
    app.setGlobalPrefix('api');
    expect(serveDashboard(app, dir)).toBe(true);
    await app.init();
    server = app.getHttpServer() as App;
  });

  afterAll(() => app.close());

  it('serves index.html at / without long-term caching', async () => {
    const res = await request(server).get('/').set('Accept', 'text/html').expect(200);
    expect(res.text).toContain('dashboard');
    expect(res.headers['cache-control']).toBe('no-cache');
  });

  it('falls back to index.html for client-side routes', async () => {
    const res = await request(server).get('/clauses/abc').set('Accept', 'text/html').expect(200);
    expect(res.text).toContain('dashboard');
  });

  it('serves hashed assets with immutable caching', async () => {
    const res = await request(server).get('/main-ABC123.js').expect(200);
    expect(res.headers['cache-control']).toContain('immutable');
  });

  it('leaves /api and /widget to Nest', async () => {
    await request(server).get('/api/things').set('Accept', 'text/html').expect(200, ['a']);
    await request(server).get('/api/missing').set('Accept', 'text/html').expect(404);
    await request(server).get('/widget/widget.js').set('Accept', 'text/html').expect(404);
  });

  it('serves nothing when the build is missing', () => {
    const other = { useStaticAssets: jest.fn(), use: jest.fn() };
    expect(serveDashboard(other as unknown as NestExpressApplication, '/nonexistent')).toBe(false);
    expect(other.useStaticAssets).not.toHaveBeenCalled();
  });
});
