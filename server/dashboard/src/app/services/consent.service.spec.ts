import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ConsentService, toDecisionRows } from './consent.service';

const response = {
  data: [
    {
      user: { orcid: '0000-0002-1825-0097' },
      decisions: [
        {
          clause: { identifier: 'share', name: 'Share' },
          status: 1,
          timestamp: '2026-01-02T00:00:00Z',
        },
        {
          clause: { identifier: 'other', name: 'Other' },
          status: 0,
          timestamp: '2026-01-01T00:00:00Z',
        },
      ],
    },
    {
      user: { orcid: '0000-0001-5109-3700' },
      decisions: [
        { clause: { identifier: 'share' }, status: 0, timestamp: '2026-01-03T00:00:00Z' },
      ],
    },
  ],
};

describe('toDecisionRows', () => {
  it('maps numeric status and clause names, newest first', () => {
    const rows = toDecisionRows(response);
    expect(rows.map((r) => [r.orcid, r.clauseName, r.status])).toEqual([
      ['0000-0001-5109-3700', 'share', 'Revoked'],
      ['0000-0002-1825-0097', 'Share', 'Granted'],
      ['0000-0002-1825-0097', 'Other', 'Revoked'],
    ]);
  });

  it('handles empty responses', () => {
    expect(toDecisionRows(undefined)).toEqual([]);
  });
});

describe('ConsentService', () => {
  it('loads decisions and groups them per user', async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const service = TestBed.inject(ConsentService);
    const http = TestBed.inject(HttpTestingController);

    const done = service.load();
    http.expectOne('http://localhost:3000/consent').flush(response);
    await done;

    expect(service.rows().length).toBe(3);
    expect(service.users().map((u) => [u.orcid, u.decisions.length])).toEqual([
      ['0000-0001-5109-3700', 1],
      ['0000-0002-1825-0097', 2],
    ]);
    http.verify();
  });
});
