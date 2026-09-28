import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { BehaviorSubject, of } from 'rxjs';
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
      loginWithOrcid: jest.fn().mockImplementation(() => {
        const user = { orcid: '0000-0002-1825-0097', name: 'Sofia Hernandez' };
        currentUserSubject.next(user);
        isAuthenticatedSubject.next(true);
        return Promise.resolve(user);
      }),
      logout: jest.fn().mockImplementation(() => {
        currentUserSubject.next(null);
        isAuthenticatedSubject.next(false);
      }),
    };

    mockConsentClientService = {
      getClauses: jest.fn().mockReturnValue(
        of([
          {
            identifier: 'test-clause',
            name: 'Test Clause',
            description: 'Test Description',
            isDeleted: false,
          },
        ])
      ),
      getUserClauseDecisionStatus: jest.fn().mockReturnValue(
        of({
          user: { orcid: '0000-0002-1825-0097' },
          clause: {
            identifier: 'test-clause',
            name: 'Test Clause',
            description: 'Test Description',
          },
          isGranted: false,
        })
      ),
      grantConsent: jest.fn().mockReturnValue(of({ success: true })),
      revokeConsent: jest.fn().mockReturnValue(of({ success: true })),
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

  it('should create and have initial undecided state', () => {
    expect(component).toBeTruthy();
    expect(component.consentStatus).toBe('undecided');
  });

  it('should load user consent status when authenticated', async () => {
    const user = { orcid: '0000-0002-1825-0097', name: 'Sofia Hernandez' };
    currentUserSubject.next(user);
    isAuthenticatedSubject.next(true);

    await component.fetchUserConsentStatus(user.orcid);
    expect(mockConsentClientService.getUserClauseDecisionStatus).toHaveBeenCalledWith(
      'test-clause',
      '0000-0002-1825-0097'
    );
    expect(component.consentStatus).toBe('revoked');
  });

  it('should grant consent and emit grant and change events', async () => {
    const user = { orcid: '0000-0002-1825-0097', name: 'Sofia Hernandez' };
    currentUserSubject.next(user);
    isAuthenticatedSubject.next(true);

    const grantSpy = jest.spyOn(component.onConsentEvent, 'emit');

    let nativeEventFired = false;
    fixture.nativeElement.addEventListener('consent-grant', (e: any) => {
      nativeEventFired = true;
      expect(e.detail.orcid).toBe('0000-0002-1825-0097');
    });

    await component.onGrantConsent();

    expect(mockConsentClientService.grantConsent).toHaveBeenCalledWith(
      '0000-0002-1825-0097',
      expect.objectContaining({ identifier: 'test-clause' }),
      'test-bearer-token'
    );
    expect(component.consentStatus).toBe('granted');
    expect(grantSpy).toHaveBeenCalledWith(
      expect.objectContaining({ orcid: '0000-0002-1825-0097' })
    );
    expect(changeSpy).toHaveBeenCalledWith(
      expect.objectContaining({ orcid: '0000-0002-1825-0097', isGranted: true })
    );
    expect(nativeEventFired).toBe(true);
  });

  it('should revoke consent and emit revoke and change events', async () => {
    const user = { orcid: '0000-0002-1825-0097', name: 'Sofia Hernandez' };
    currentUserSubject.next(user);
    isAuthenticatedSubject.next(true);
    component.consentStatus = 'granted';

    const revokeSpy = jest.spyOn(component.onConsentEvent, 'emit');

    let nativeEventFired = false;
    fixture.nativeElement.addEventListener('consent-revoke', (e: any) => {
      nativeEventFired = true;
      expect(e.detail.orcid).toBe('0000-0002-1825-0097');
    });

    await component.onRevokeConsent();

    expect(mockConsentClientService.revokeConsent).toHaveBeenCalledWith(
      '0000-0002-1825-0097',
      'test-clause',
      'test-bearer-token'
    );
    expect(component.consentStatus).toBe('revoked');
    expect(revokeSpy).toHaveBeenCalledWith(
      expect.objectContaining({ orcid: '0000-0002-1825-0097' })
    );
    expect(changeSpy).toHaveBeenCalledWith(
      expect.objectContaining({ orcid: '0000-0002-1825-0097', isGranted: false })
    );
    expect(nativeEventFired).toBe(true);
  });
});
