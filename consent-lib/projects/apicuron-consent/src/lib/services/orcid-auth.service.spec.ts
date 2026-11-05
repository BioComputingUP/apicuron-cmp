import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { OrcidAuthService } from './orcid-auth.service';
import { ConfigService } from './config.service';

describe('OrcidAuthService', () => {
  let service: OrcidAuthService;
  let httpMock: HttpTestingController;
  let configService: ConfigService;

  beforeEach(() => {
    sessionStorage.clear();

    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [OrcidAuthService, ConfigService],
    });

    service = TestBed.inject(OrcidAuthService);
    httpMock = TestBed.inject(HttpTestingController);
    configService = TestBed.inject(ConfigService);

    configService.loadConfiguration({
      apiUrl: 'http://localhost:3000/',
      clause_identifier: 'test-clause',
    });
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  it('should be created and start unauthenticated', () => {
    expect(service).toBeTruthy();
    expect(service.currentUser).toBeNull();
    expect(service.accessToken).toBeNull();
  });

  it('should fetch oauth configuration from backend', (done) => {
    const mockConfig = {
      clientId: 'APP-12345',
      isSandbox: true,
      authorizeUrl: 'https://sandbox.orcid.org/oauth/authorize',
      callbackUrl: 'http://localhost:3000/orcid/oauth/callback',
    };

    service.fetchOauthConfig().subscribe((config) => {
      expect(config).toEqual(mockConfig);
      done();
    });

    const req = httpMock.expectOne('http://localhost:3000/orcid/oauth/config');
    expect(req.request.method).toBe('GET');
    req.flush(mockConfig);
  });

  it('should clear session on logout', () => {
    (service as any).accessTokenSubject.next('jwt-token-123');
    (service as any).currentUserSubject.next({
      orcid: '0000-0002-1825-0097',
      name: 'Sofia Hernandez',
    });

    expect(service.currentUser).not.toBeNull();
    service.logout();
    expect(service.currentUser).toBeNull();
    expect(service.accessToken).toBeNull();
  });

  describe('popup message handling (OAuth state + origin checks)', () => {
    const origin = 'http://localhost:3000';
    let popup: { closed: boolean; close: jasmine.Spy };

    beforeEach(() => {
      popup = { closed: false, close: jasmine.createSpy('close') };
      spyOn(window, 'open').and.returnValue(popup as unknown as Window);
    });

    function open(state = 'abc') {
      const svc = service as any;
      const promise: Promise<string> = svc.openAuthPopup('https://orcid/authorize', origin, state);
      return { promise, deliver: (event: Partial<MessageEvent>) => svc.messageListener(event) };
    }

    it('resolves with the code from our popup, origin and state', async () => {
      const { promise, deliver } = open();
      deliver({
        data: { type: 'ORCID_AUTH_CODE', code: 'c0de', state: 'abc' },
        origin,
        source: popup as any,
      });
      await expectAsync(promise).toBeResolvedTo('c0de');
    });

    it('ignores messages with a wrong state, origin or source', async () => {
      const { promise, deliver } = open();
      deliver({
        data: { type: 'ORCID_AUTH_CODE', code: 'evil', state: 'other' },
        origin,
        source: popup as any,
      });
      deliver({
        data: { type: 'ORCID_AUTH_CODE', code: 'evil', state: 'abc' },
        origin: 'https://evil.example',
        source: popup as any,
      });
      deliver({
        data: { type: 'ORCID_AUTH_CODE', code: 'evil', state: 'abc' },
        origin,
        source: window,
      });
      deliver({
        data: { type: 'ORCID_AUTH_CODE', code: 'good', state: 'abc' },
        origin,
        source: popup as any,
      });
      await expectAsync(promise).toBeResolvedTo('good');
    });

    it('rejects when ORCID reports an error', async () => {
      const { promise, deliver } = open();
      deliver({
        data: { type: 'ORCID_AUTH_CODE', error: 'access_denied', state: 'abc' },
        origin,
        source: popup as any,
      });
      await expectAsync(promise).toBeRejectedWithError(/access_denied/);
    });
  });
});
