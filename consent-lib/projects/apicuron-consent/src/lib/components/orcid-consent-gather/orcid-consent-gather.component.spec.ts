import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { BehaviorSubject, of, firstValueFrom } from 'rxjs';
import { delay } from 'rxjs/operators';
import { OrcidConsentGatherComponent } from './orcid-consent-gather.component';
import { ConfigService } from '../../services/config.service';
import { ConsentClientService } from '../../services/consent-client.service';
import { OrcidAuthService, OrcidUser } from '../../services/orcid-auth.service';

describe('OrcidConsentGatherComponent', () => {
  let component: OrcidConsentGatherComponent;
  let fixture: ComponentFixture<OrcidConsentGatherComponent>;

  let mockOrcidAuthService: any;
  let mockConsentClientService: any;
  let mockConfigService: any;

  let currentUserSubject: BehaviorSubject<OrcidUser | null>;
  let isAuthenticatedSubject: BehaviorSubject<boolean>;
  let authLoadingSubject: BehaviorSubject<boolean>;
  let authErrorSubject: BehaviorSubject<string | null>;

  beforeEach(async () => {
    currentUserSubject = new BehaviorSubject<OrcidUser | null>(null);
    isAuthenticatedSubject = new BehaviorSubject<boolean>(false);
    authLoadingSubject = new BehaviorSubject<boolean>(false);
    authErrorSubject = new BehaviorSubject<string | null>(null);

    mockOrcidAuthService = {
      currentUser$: currentUserSubject.asObservable(),
      isAuthenticated$: isAuthenticatedSubject.asObservable(),
      authLoading$: authLoadingSubject.asObservable(),
      authError$: authErrorSubject.asObservable(),
      get currentUser() {
        return currentUserSubject.value;
      },
      get accessToken() {
        return currentUserSubject.value ? 'test-bearer-token' : null;
      },
      loginWithOrcid: jasmine.createSpy('loginWithOrcid').and.callFake(() => {
        const user = { orcid: '0000-0002-1825-0097', name: 'Sofia Hernandez' };
        currentUserSubject.next(user);
        isAuthenticatedSubject.next(true);
        return Promise.resolve(user);
      }),
      logout: jasmine.createSpy('logout').and.callFake(() => {
        currentUserSubject.next(null);
        isAuthenticatedSubject.next(false);
      }),
    };

    mockConsentClientService = {
      getClauses: jasmine.createSpy('getClauses').and.returnValue(
        of([
          {
            identifier: 'test-clause',
            name: 'Test Clause',
            description: 'Test Description',
            isDeleted: false,
          },
        ]),
      ),
      getUserClauseDecisionStatus: jasmine.createSpy('getUserClauseDecisionStatus').and.returnValue(
        of({
          user: { orcid: '0000-0002-1825-0097' },
          clause: {
            identifier: 'test-clause',
            name: 'Test Clause',
            description: 'Test Description',
          },
          status: 0, // 0 = Revoked
        }),
      ),
      grantConsent: jasmine.createSpy('grantConsent').and.returnValue(of({ success: true })),
      revokeConsent: jasmine.createSpy('revokeConsent').and.returnValue(of({ success: true })),
    };

    mockConfigService = new ConfigService();
    mockConfigService.loadConfiguration({
      apiUrl: 'http://localhost:3000/',
      clause_identifier: 'test-clause',
    });

    await TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      declarations: [OrcidConsentGatherComponent],
      providers: [
        { provide: ConfigService, useValue: mockConfigService },
        { provide: OrcidAuthService, useValue: mockOrcidAuthService },
        { provide: ConsentClientService, useValue: mockConsentClientService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(OrcidConsentGatherComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and have initial undecided state when unauthenticated', async () => {
    expect(component).toBeTruthy();
    const status = await firstValueFrom(component.consentStatus$);
    expect(status).toBe('undecided');
  });

  it('should reactively acquire status: 0 (revoked) when user authenticates', fakeAsync(() => {
    let latestStatus: string | undefined;
    const sub = component.consentStatus$.subscribe((s) => (latestStatus = s));
    const onConsentSpy = spyOn(component.onConsentEvent, 'emit');
    const user = { orcid: '0000-0002-1825-0097', name: 'Sofia Hernandez' };

    currentUserSubject.next(user);
    isAuthenticatedSubject.next(true);
    tick();

    expect(mockConsentClientService.getUserClauseDecisionStatus).toHaveBeenCalledWith(
      'test-clause',
      '0000-0002-1825-0097',
      'test-bearer-token',
    );
    expect(latestStatus).toBe('revoked');
    // Verify onConsentEvent was NOT emitted on passive state gathering
    expect(onConsentSpy).not.toHaveBeenCalled();
    sub.unsubscribe();
  }));

  it('should reactively acquire status: 1 (granted) when user has granted consent in backend', fakeAsync(() => {
    mockConsentClientService.getUserClauseDecisionStatus.and.returnValue(
      of({
        user: { orcid: '0000-0002-1825-0097' },
        clause: {
          identifier: 'test-clause',
          name: 'Test Clause',
          description: 'Test Description',
        },
        status: 1, // 1 = Granted
      }),
    );

    let latestStatus: string | undefined;
    const sub = component.consentStatus$.subscribe((s) => (latestStatus = s));
    const user = { orcid: '0000-0002-1825-0097', name: 'Sofia Hernandez' };
    currentUserSubject.next(user);
    isAuthenticatedSubject.next(true);
    tick();

    expect(latestStatus).toBe('granted');
    sub.unsubscribe();
  }));

  it('should reactively set undecided status when backend returns 404 (status: null)', fakeAsync(() => {
    mockConsentClientService.getUserClauseDecisionStatus.and.returnValue(
      of({
        user: { orcid: '0000-0002-1825-0097' },
        clause: null,
        status: null, // 404 Not Found
      }),
    );

    let latestStatus: string | undefined;
    const sub = component.consentStatus$.subscribe((s) => (latestStatus = s));
    const user = { orcid: '0000-0002-1825-0097', name: 'Sofia Hernandez' };
    currentUserSubject.next(user);
    isAuthenticatedSubject.next(true);
    tick();

    expect(latestStatus).toBe('undecided');
    sub.unsubscribe();
  }));

  it('should reactively reset consentStatus to undecided when user logs out', fakeAsync(() => {
    let latestStatus: string | undefined;
    const sub = component.consentStatus$.subscribe((s) => (latestStatus = s));

    const user = { orcid: '0000-0002-1825-0097', name: 'Sofia Hernandez' };
    currentUserSubject.next(user);
    isAuthenticatedSubject.next(true);
    tick();
    expect(latestStatus).toBe('revoked');

    currentUserSubject.next(null);
    isAuthenticatedSubject.next(false);
    tick();
    expect(latestStatus).toBe('undecided');
    sub.unsubscribe();
  }));

  it('should grant consent and emit onConsentEvent with status: granted', async () => {
    const user = { orcid: '0000-0002-1825-0097', name: 'Sofia Hernandez' };
    currentUserSubject.next(user);
    isAuthenticatedSubject.next(true);

    let latestStatus: string | undefined;
    const sub = component.consentStatus$.subscribe((s) => (latestStatus = s));

    const grantSpy = spyOn(component.onConsentEvent, 'emit');

    let nativeEventFired = false;
    fixture.nativeElement.addEventListener('consent-event', (e: any) => {
      nativeEventFired = true;
      expect(e.detail.orcid).toBe('0000-0002-1825-0097');
      expect(e.detail.status).toBe('granted');
    });

    await component.onGrantConsent();

    expect(mockConsentClientService.grantConsent).toHaveBeenCalledWith(
      '0000-0002-1825-0097',
      'test-clause',
      'test-bearer-token',
    );
    expect(latestStatus).toBe('granted');
    expect(grantSpy).toHaveBeenCalledWith(
      jasmine.objectContaining({
        orcid: '0000-0002-1825-0097',
        status: 'granted',
      }),
    );
    expect(nativeEventFired).toBe(true);
    sub.unsubscribe();
  });

  it('should revoke consent and emit onConsentEvent with status: revoked', async () => {
    const user = { orcid: '0000-0002-1825-0097', name: 'Sofia Hernandez' };
    currentUserSubject.next(user);
    isAuthenticatedSubject.next(true);

    let latestStatus: string | undefined;
    const sub = component.consentStatus$.subscribe((s) => (latestStatus = s));

    const revokeSpy = spyOn(component.onConsentEvent, 'emit');

    let nativeEventFired = false;
    fixture.nativeElement.addEventListener('consent-event', (e: any) => {
      nativeEventFired = true;
      expect(e.detail.orcid).toBe('0000-0002-1825-0097');
      expect(e.detail.status).toBe('revoked');
    });

    await component.onRevokeConsent();

    expect(mockConsentClientService.revokeConsent).toHaveBeenCalledWith(
      '0000-0002-1825-0097',
      'test-clause',
      'test-bearer-token',
    );
    expect(latestStatus).toBe('revoked');
    expect(revokeSpy).toHaveBeenCalledWith(
      jasmine.objectContaining({
        orcid: '0000-0002-1825-0097',
        status: 'revoked',
      }),
    );
    expect(nativeEventFired).toBe(true);
    sub.unsubscribe();
  });

  it('should cancel in-flight backend query when user explicitly grants consent', fakeAsync(() => {
    let latestStatus: string | undefined;
    const sub = component.consentStatus$.subscribe((s) => (latestStatus = s));

    // Slow backend query (1000ms delay) returning revoked
    const slowBackend$ = of({
      user: { orcid: '0000-0002-1825-0097' },
      clause: { identifier: 'test-clause', name: 'Test', description: '' },
      status: 0,
    }).pipe(delay(1000));
    mockConsentClientService.getUserClauseDecisionStatus.and.returnValue(slowBackend$);

    const user = { orcid: '0000-0002-1825-0097', name: 'Sofia Hernandez' };
    currentUserSubject.next(user);
    isAuthenticatedSubject.next(true);
    tick(100); // in-flight

    expect(latestStatus).toBe('loading');

    // User explicitly grants consent before query completes
    component.onGrantConsent();
    tick();

    expect(latestStatus).toBe('granted');

    // Advance remaining time of slow query
    tick(1000);
    // Crucial: slow query's revoked status must not overwrite the granted status
    expect(latestStatus).toBe('granted');
    sub.unsubscribe();
  }));

  describe('clause loading (FE-5)', () => {
    it('loads the clause once although every input setter and ngOnInit trigger it', async () => {
      // ngOnInit ran in beforeEach; simulate the element setting its inputs
      component.config = { apiUrl: 'http://localhost:3000/', clause_identifier: 'test-clause' };
      component.setClauseId = 'test-clause';
      component.setApiUrl = 'http://localhost:3000/';
      await component.initClauseData();

      expect(mockConsentClientService.getClauses).toHaveBeenCalledTimes(1);
      // server text is kept, not overwritten by the local fallback
      expect(component.clauseData.name).toBe('Test Clause');
      expect(component.clauseData.description).toBe('Test Description');
    });

    it('collapses inputs set in the same tick into a single request for the final clause', async () => {
      mockConsentClientService.getClauses.calls.reset();
      component.setClauseId = 'other-clause';
      component.setClauseId = 'test-clause-2';
      await component.initClauseData();
      expect(mockConsentClientService.getClauses).toHaveBeenCalledTimes(1);
      expect(component.clauseData.identifier).toBe('test-clause-2');
    });

    it('reloads when the clause changes later', async () => {
      mockConsentClientService.getClauses.calls.reset();
      component.setClauseId = 'test-clause';
      await component.initClauseData(); // same as initial: no request
      expect(mockConsentClientService.getClauses).not.toHaveBeenCalled();

      component.setClauseId = 'another';
      await component.initClauseData();
      expect(mockConsentClientService.getClauses).toHaveBeenCalledTimes(1);
    });
  });
});
