import {
  Component,
  ElementRef,
  EventEmitter,
  Inject,
  Input,
  OnDestroy,
  OnInit,
  Optional,
  Output,
  PLATFORM_ID,
  ViewEncapsulation
} from '@angular/core';
import {
  BehaviorSubject,
  Observable,
  Subject,
  combineLatest,
  firstValueFrom,
  merge,
  of
} from 'rxjs';
import {
  catchError,
  distinctUntilChanged,
  map,
  shareReplay,
  startWith,
  switchMap
} from 'rxjs/operators';
import { ApiCompatService } from '../../services/api-compat.service';
import { ComponentConf, ConfigInput, ConfigService } from '../../services/config.service';
import { ClauseDto, ConsentClientService } from '../../services/consent-client.service';
import { errorMessage } from '../../util/error-message';
import { OrcidAuthService, OrcidUser } from '../../services/orcid-auth.service';
import { isPlatformBrowser } from '@angular/common';

export interface ConsentDecisionEvent {
  orcid: string;
  clauseIdentifier: string;
  timestamp: Date;
  status: ConsentStatus;
}

export type ConsentStatus = 'loading' | 'granted' | 'revoked' | 'undecided';

export type ConsentAction = { type: 'SET_STATUS'; status: ConsentStatus } | { type: 'FETCH' };

@Component({
  selector: 'ac-consent-gather',
  templateUrl: './orcid-consent-gather.component.html',
  styleUrls: ['../../../../styles.css'],
  encapsulation: ViewEncapsulation.ShadowDom
})
export class OrcidConsentGatherComponent implements OnInit, OnDestroy {
  // Public API name, kept for compatibility with existing integrations.
  // eslint-disable-next-line @angular-eslint/no-output-on-prefix
  @Output() onConsentEvent = new EventEmitter<ConsentDecisionEvent>();

  config$: Observable<ComponentConf>;
  currentUser$: Observable<OrcidUser | null>;
  isAuthenticated$: Observable<boolean>;
  authLoading$: Observable<boolean>;
  authError$: Observable<string | null>;

  clauseData: ClauseDto = {
    identifier: '',
    name: '',
    description: ''
  };

  clauseLoading = false;
  submitting = false;
  actionFeedback: { type: 'success' | 'error'; message: string } | null = null;
  disabled$ = new BehaviorSubject<boolean>(false);
  darkMode$ = new BehaviorSubject<boolean>(false);

  private actionSubject$ = new Subject<ConsentAction>();
  private destroy$ = new Subject<void>();

  public consentStatus$: Observable<ConsentStatus>;

  constructor(
    public configService: ConfigService,
    public orcidAuth: OrcidAuthService,
    public consentClient: ConsentClientService,
    private elementRef: ElementRef,
    @Inject(PLATFORM_ID) private platformId: object,
    @Optional() private apiCompat?: ApiCompatService
  ) {
    this.config$ = this.configService.config$;
    this.currentUser$ = this.orcidAuth.currentUser$;
    this.isAuthenticated$ = this.orcidAuth.isAuthenticated$;
    this.authLoading$ = this.orcidAuth.authLoading$;
    this.authError$ = this.orcidAuth.authError$;

    this.consentStatus$ = combineLatest([this.currentUser$, this.configService.config$]).pipe(
      switchMap(([user, config]) => {
        const clauseId =
          this.clauseData?.identifier || config.clause_identifier || config.permission_identifier;

        if (!user || !clauseId) {
          return of('undecided' as ConsentStatus);
        }

        return merge(of({ type: 'FETCH' as const }), this.actionSubject$).pipe(
          switchMap((action) => {
            if (action.type === 'SET_STATUS') {
              return of(action.status);
            }
            return this.consentClient
              .getUserClauseDecisionStatus(clauseId, user.orcid, this.orcidAuth.accessToken ?? '')
              .pipe(
                map((decision): ConsentStatus => {
                  if (decision.status === 1) return 'granted';
                  if (decision.status === 0) return 'revoked';
                  return 'undecided';
                }),
                startWith('loading' as ConsentStatus),
                catchError((err) => {
                  console.error('Error fetching user clause decision status:', err);
                  return of('undecided' as ConsentStatus);
                })
              );
          })
        );
      }),
      distinctUntilChanged(),
      shareReplay({ bufferSize: 1, refCount: true })
    );
  }

  @Input() set config(value: ConfigInput) {
    if (!value) return;
    this.configService.loadConfiguration(value);
    if (value.darkMode !== undefined) {
      this.darkMode$.next(value.darkMode);
    }
    this.initClauseData();
  }

  @Input('api-url') set setApiUrl(val: string) {
    if (!val) return;
    this.configService.patchConfiguration({ apiUrl: val });
    this.initClauseData();
  }

  @Input('clause-identifier') set setClauseId(val: string) {
    if (!val) return;
    this.configService.patchConfiguration({
      clause_identifier: val,
      permission_identifier: val
    });
    this.initClauseData();
  }

  @Input('disabled') set setDisabled(val: string | boolean | undefined | null) {
    if (typeof val === 'string') {
      this.disabled$.next(val === 'true');
    } else if (typeof val === 'boolean') {
      this.disabled$.next(val);
    }
  }

  @Input('dark-mode') set setDarkMode(val: string | boolean | undefined | null) {
    if (typeof val === 'string') {
      this.darkMode$.next(val === 'true');
    } else if (typeof val === 'boolean') {
      this.darkMode$.next(val);
    }
  }

  ngOnInit(): void {
    this.initClauseData();
    if (isPlatformBrowser(this.platformId)) this.apiCompat?.check();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  /** `${apiUrl}|${clauseId}` of the most recently requested clause load. */
  private clauseLoadKey: string | null = null;
  private clauseLoad: Promise<void> = Promise.resolve();
  /** Key for which the authoritative (server) clause text was loaded. */
  private serverClauseKey: string | null = null;

  /**
   * Shows the clause from the local config and loads its authoritative text
   * from the server. Called by every input setter and ngOnInit, so the request
   * is deferred by a microtask (inputs set in the same tick collapse into one
   * request) and skipped when the (apiUrl, clause) pair did not change.
   */
  public initClauseData(): Promise<void> {
    const conf = this.configService.configValue;
    if (!conf) return Promise.resolve();

    const clauseId = conf.clause_identifier || conf.permission_identifier;
    const key = `${conf.apiUrl}|${clauseId}`;

    if (this.serverClauseKey !== key) {
      // Local fallback until (or unless) the server text is available.
      this.clauseData = {
        identifier: clauseId,
        name: conf.clause_name || conf.permission_name || clauseId,
        description: conf.clause_description || conf.permission_description || ''
      };
    }

    if (key === this.clauseLoadKey) return this.clauseLoad;
    this.clauseLoadKey = key;
    if (!clauseId || !conf.apiUrl) {
      this.clauseLoad = Promise.resolve();
      return this.clauseLoad;
    }

    this.clauseLoad = Promise.resolve().then(() =>
      // A later setter in the same tick may have changed the key already.
      this.clauseLoadKey === key ? this.loadClauseFromServer(clauseId, key) : undefined
    );
    return this.clauseLoad;
  }

  private async loadClauseFromServer(clauseId: string, key: string): Promise<void> {
    this.clauseLoading = true;
    try {
      const clauses = await firstValueFrom(this.consentClient.getClauses());
      if (this.clauseLoadKey !== key) return; // superseded by a newer load
      const matching = clauses.find((c) => c.identifier === clauseId);
      if (matching) {
        this.serverClauseKey = key;
        this.clauseData = {
          identifier: matching.identifier,
          name: matching.name,
          description: matching.description
        };
        this.configService.updateClause(matching.name, matching.description);
      }
    } catch (e) {
      if (this.clauseLoadKey === key) {
        // allow a retry on the next initClauseData() call
        this.clauseLoadKey = null;
      }
      console.warn(
        'Could not load authoritative clause definition from server, using local config fallback:',
        e
      );
    } finally {
      this.clauseLoading = false;
    }
  }

  /** Re-reads the signed-in user's decision from the server. */
  public refreshConsentStatus(): void {
    this.actionSubject$.next({ type: 'FETCH' });
  }

  public async onConnectOrcid(): Promise<void> {
    this.actionFeedback = null;
    try {
      await this.orcidAuth.loginWithOrcid();
    } catch (err) {
      console.error('ORCID login error:', err);
    }
  }

  public onDisconnect(): void {
    this.orcidAuth.logout();
    this.actionSubject$.next({ type: 'SET_STATUS', status: 'undecided' });
    this.actionFeedback = null;
  }

  public async onGrantConsent(): Promise<void> {
    const user = this.orcidAuth.currentUser;
    const token = this.orcidAuth.accessToken;
    if (!user || !token) {
      this.actionFeedback = {
        type: 'error',
        message: 'You must authenticate with ORCID first.'
      };
      return;
    }

    this.submitting = true;
    this.actionFeedback = null;

    try {
      await firstValueFrom(
        this.consentClient.grantConsent(user.orcid, this.clauseData.identifier, token)
      );

      this.actionSubject$.next({ type: 'SET_STATUS', status: 'granted' });
      this.actionFeedback = {
        type: 'success',
        message: 'Consent successfully granted and recorded on the CMP server.'
      };

      const eventPayload: ConsentDecisionEvent = {
        orcid: user.orcid,
        clauseIdentifier: this.clauseData.identifier,
        timestamp: new Date(),
        status: 'granted'
      };

      this.onConsentEvent.emit(eventPayload);
      this.dispatchNativeCustomEvent('consent-event', eventPayload);
    } catch (err) {
      this.actionFeedback = {
        type: 'error',
        message: errorMessage(err, 'Failed to grant consent.')
      };
    } finally {
      this.submitting = false;
    }
  }

  public async onRevokeConsent(): Promise<void> {
    const user = this.orcidAuth.currentUser;
    const token = this.orcidAuth.accessToken;
    if (!user || !token) {
      this.actionFeedback = {
        type: 'error',
        message: 'You must authenticate with ORCID first.'
      };
      return;
    }

    this.submitting = true;
    this.actionFeedback = null;

    try {
      await firstValueFrom(
        this.consentClient.revokeConsent(user.orcid, this.clauseData.identifier, token)
      );

      this.actionSubject$.next({ type: 'SET_STATUS', status: 'revoked' });
      this.actionFeedback = {
        type: 'success',
        message: 'Consent successfully revoked on the CMP server.'
      };

      const eventPayload: ConsentDecisionEvent = {
        orcid: user.orcid,
        clauseIdentifier: this.clauseData.identifier,
        timestamp: new Date(),
        status: 'revoked'
      };

      this.onConsentEvent.emit(eventPayload);
      this.dispatchNativeCustomEvent('consent-event', eventPayload);
    } catch (err) {
      this.actionFeedback = {
        type: 'error',
        message: errorMessage(err, 'Failed to revoke consent.')
      };
    } finally {
      this.submitting = false;
    }
  }

  private dispatchNativeCustomEvent(name: string, detail: unknown): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    try {
      const event = new CustomEvent(name, {
        detail,
        bubbles: true,
        composed: true
      });
      this.elementRef.nativeElement.dispatchEvent(event);
    } catch (e) {
      console.warn(`Could not dispatch CustomEvent ${name}:`, e);
    }
  }
}
