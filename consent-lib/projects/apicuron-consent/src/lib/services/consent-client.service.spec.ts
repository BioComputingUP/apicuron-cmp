import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { ConsentClientService } from './consent-client.service';
import { ConfigService } from './config.service';

describe('ConsentClientService', () => {
  let service: ConsentClientService;
  let httpMock: HttpTestingController;
  let configService: ConfigService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [ConsentClientService, ConfigService],
    });

    service = TestBed.inject(ConsentClientService);
    httpMock = TestBed.inject(HttpTestingController);
    configService = TestBed.inject(ConfigService);

    configService.loadConfiguration({
      apiUrl: 'http://localhost:3000/',
      clause_identifier: 'data-sharing-clause',
    });
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should get clauses list from /clauses', (done) => {
    const mockClauses = [
      {
        identifier: 'data-sharing-clause',
        name: 'Data Sharing',
        description: 'Allow data sharing with third parties',
        isDeleted: false,
      },
    ];

    service.getClauses().subscribe((clauses) => {
      expect(clauses).toEqual(mockClauses);
      done();
    });

    const req = httpMock.expectOne('http://localhost:3000/clauses');
    expect(req.request.method).toBe('GET');
    req.flush(mockClauses);
  });

  it('should get user clause decision status when found (granted: 1)', (done) => {
    const mockDecision = {
      user: { orcid: '0000-0002-1825-0097' },
      clause: {
        identifier: 'data-sharing-clause',
        name: 'Data Sharing',
        description: 'Desc',
      },
      status: 1 as const,
    };

    service
      .getUserClauseDecisionStatus('data-sharing-clause', '0000-0002-1825-0097', 'orcid-token')
      .subscribe((res) => {
        expect(res.status).toBe(1);
        expect(res.user.orcid).toBe('0000-0002-1825-0097');
        done();
      });

    const req = httpMock.expectOne(
      'http://localhost:3000/consent/data-sharing-clause/0000-0002-1825-0097'
    );
    expect(req.request.method).toBe('GET');
    expect(req.request.headers.get('Authorization')).toBe('Bearer orcid-token');
    req.flush(mockDecision);
  });

  it('should get user clause decision status when found (revoked: 0)', (done) => {
    const mockDecision = {
      user: { orcid: '0000-0002-1825-0097' },
      clause: {
        identifier: 'data-sharing-clause',
        name: 'Data Sharing',
        description: 'Desc',
      },
      status: 0 as const,
    };

    service
      .getUserClauseDecisionStatus('data-sharing-clause', '0000-0002-1825-0097', 'orcid-token')
      .subscribe((res) => {
        expect(res.status).toBe(0);
        expect(res.user.orcid).toBe('0000-0002-1825-0097');
        done();
      });

    const req = httpMock.expectOne(
      'http://localhost:3000/consent/data-sharing-clause/0000-0002-1825-0097'
    );
    expect(req.request.method).toBe('GET');
    req.flush(mockDecision);
  });

  it('should return null status when user clause decision returns 404', (done) => {
    service
      .getUserClauseDecisionStatus('data-sharing-clause', '0000-0002-1825-0097', 'orcid-token')
      .subscribe((res) => {
        expect(res.status).toBeNull();
        expect(res.user.orcid).toBe('0000-0002-1825-0097');
        expect(res.clause).toBeNull();
        done();
      });

    const req = httpMock.expectOne(
      'http://localhost:3000/consent/data-sharing-clause/0000-0002-1825-0097'
    );
    req.flush('Not Found', { status: 404, statusText: 'Not Found' });
  });

  it('should post to /consent/grant with Bearer token', (done) => {
    const clause = {
      identifier: 'data-sharing-clause',
      name: 'Data Sharing',
      description: 'Desc',
    };

    service
      .grantConsent('0000-0002-1825-0097', clause, 'jwt-bearer-token')
      .subscribe((res) => {
        expect(res.success).toBe(true);
        done();
      });

    const req = httpMock.expectOne('http://localhost:3000/consent/grant');
    expect(req.request.method).toBe('POST');
    expect(req.request.headers.get('Authorization')).toBe('Bearer jwt-bearer-token');
    expect(req.request.body).toEqual({
      orcidId: '0000-0002-1825-0097',
      clauseIdentifier: 'data-sharing-clause',
    });
    req.flush({ success: true });
  });

  it('should post to /consent/revoke with Bearer token', (done) => {
    service
      .revokeConsent('0000-0002-1825-0097', 'data-sharing-clause', 'jwt-bearer-token')
      .subscribe((res) => {
        expect(res.success).toBe(true);
        done();
      });

    const req = httpMock.expectOne('http://localhost:3000/consent/revoke');
    expect(req.request.method).toBe('POST');
    expect(req.request.headers.get('Authorization')).toBe('Bearer jwt-bearer-token');
    expect(req.request.body).toEqual({
      orcidId: '0000-0002-1825-0097',
      clauseIdentifier: 'data-sharing-clause',
    });
    req.flush({ success: true });
  });
});
