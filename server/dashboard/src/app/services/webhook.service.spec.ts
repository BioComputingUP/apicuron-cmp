import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { WebhookService } from './webhook.service';

describe('WebhookService', () => {
  let service: WebhookService;
  let http: HttpTestingController;
  const base = 'http://localhost:3000/webhooks';
  const hook = {
    id: 'a1',
    url: 'https://apicuron.org/hook',
    events: ['UserGrantedConsent'],
    clauses: null,
    description: null,
    enabled: true,
    createdBy: '1',
    createdAt: '',
    updatedAt: '',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(WebhookService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('creates a webhook, returns the secret and reloads the list', async () => {
    const created = service.create({ url: hook.url, events: ['UserGrantedConsent'] });
    const req = http.expectOne(base);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ url: hook.url, events: ['UserGrantedConsent'] });
    req.flush({ ...hook, secret: 'whsec_x' });
    await Promise.resolve();
    http.expectOne(base).flush([hook]);
    expect((await created).secret).toBe('whsec_x');
    expect(service.webhooks()).toEqual([hook] as never);
  });

  it('toggles, rotates, tests and deletes', async () => {
    const update = service.update('a1', { enabled: false });
    http.expectOne(`${base}/a1`).flush({ ...hook, enabled: false });
    expect((await update).enabled).toBe(false);

    const rotate = service.rotateSecret('a1');
    http.expectOne(`${base}/a1/rotate-secret`).flush({ ...hook, secret: 'whsec_new' });
    expect((await rotate).secret).toBe('whsec_new');

    const test = service.test('a1');
    http.expectOne(`${base}/a1/test`).flush({ ok: true, status: 204, error: null });
    expect((await test).ok).toBe(true);

    const deliveries = service.deliveries('a1');
    http.expectOne(`${base}/a1/deliveries?limit=50`).flush([]);
    expect(await deliveries).toEqual([]);

    const remove = service.remove('a1');
    const req = http.expectOne(`${base}/a1`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null);
    await remove;
  });
});
