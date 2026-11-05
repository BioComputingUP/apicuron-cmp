import { TestBed } from '@angular/core/testing';
import { CMP_DEFAULT_API_URL, ConfigService } from './config.service';

describe('ConfigService', () => {
  it('uses the injected default API URL when none is configured', () => {
    TestBed.configureTestingModule({
      providers: [
        ConfigService,
        { provide: CMP_DEFAULT_API_URL, useValue: 'https://cmp.example.org/' },
      ],
    });
    const service = TestBed.inject(ConfigService);
    const conf = service.patchConfiguration({ clause_identifier: 'share' });
    expect(conf.apiUrl).toBe('https://cmp.example.org/');
    expect(conf.clause_identifier).toBe('share');
  });

  it('lets an explicit api-url override the default', () => {
    TestBed.configureTestingModule({
      providers: [
        ConfigService,
        { provide: CMP_DEFAULT_API_URL, useValue: 'https://cmp.example.org/' },
      ],
    });
    const service = TestBed.inject(ConfigService);
    service.patchConfiguration({ clause_identifier: 'share' });
    const conf = service.patchConfiguration({ apiUrl: 'https://other.example/' });
    expect(conf.apiUrl).toBe('https://other.example/');
    expect(conf.clause_identifier).toBe('share');
  });

  it('works without a default API URL', () => {
    TestBed.configureTestingModule({ providers: [ConfigService] });
    const service = TestBed.inject(ConfigService);
    const conf = service.patchConfiguration({ apiUrl: 'http://localhost:3000/' });
    expect(conf.apiUrl).toBe('http://localhost:3000/');
  });
});
