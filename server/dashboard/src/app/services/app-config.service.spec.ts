import { TestBed } from '@angular/core/testing';
import { AppConfigService } from './app-config.service';

describe('AppConfigService', () => {
  it('builds same-origin API URLs under /api', () => {
    const service = TestBed.inject(AppConfigService);
    expect(service.apiUrl).toBe('/api');
    expect(service.url('/clauses')).toBe('/api/clauses');
    expect(service.url('consent')).toBe('/api/consent');
    expect(service.safetyDelay).toBe(300);
  });
});
