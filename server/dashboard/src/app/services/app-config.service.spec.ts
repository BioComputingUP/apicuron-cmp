import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { AppConfigService } from './app-config.service';

describe('AppConfigService', () => {
  it('falls back to the environment when /config.json is missing', async () => {
    const service = TestBed.inject(AppConfigService);
    await service.load(vi.fn().mockRejectedValue(new Error('404')) as unknown as typeof fetch);
    expect(service.apiUrl).toBe('http://localhost:3000');
    expect(service.url('/clauses')).toBe('http://localhost:3000/clauses');
  });

  it('uses the runtime config and strips trailing slashes', async () => {
    const service = TestBed.inject(AppConfigService);
    const fetchFn = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ apiUrl: 'https://cmp.example.org/' }),
    });
    await service.load(fetchFn as unknown as typeof fetch);
    expect(fetchFn).toHaveBeenCalledWith('config.json', { cache: 'no-store' });
    expect(service.url('consent')).toBe('https://cmp.example.org/consent');
    expect(service.safetyDelay).toBe(300);
  });
});
