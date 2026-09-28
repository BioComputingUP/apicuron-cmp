import {
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnDestroy,
  OnInit,
  Output,
  ViewEncapsulation,
} from '@angular/core';
import { BehaviorSubject, Observable, Subject, firstValueFrom } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import {
  ComponentConf,
  ConfigInput,
  ConfigService,
} from '../../services/config.service';
import {
  ClauseDto,
  ConsentClientService,
} from '../../services/consent-client.service';
import { OrcidAuthService, OrcidUser } from '../../services/orcid-auth.service';

export interface ConsentDecisionEvent {
  orcid: string;
  clauseIdentifier: string;
  timestamp: Date;
  status: ConsentStatus;
}


export type ConsentStatus = 'loading' | 'granted' | 'revoked' | 'undecided';

@Component({
  selector: 'ac-consent-gather',
  templateUrl: './orcid-consent-gather.component.html',
  styleUrls: ['../../../../styles.css'],
  encapsulation: ViewEncapsulation.ShadowDom,
})
export class OrcidConsentGatherComponent implements OnInit, OnDestroy {
  @Output() onConsentEvent = new EventEmitter<ConsentDecisionEvent>();

  config$: Observable<ComponentConf>;
  currentUser$: Observable<OrcidUser | null>;
  isAuthenticated$: Observable<boolean>;
  authLoading$: Observable<boolean>;
  authError$: Observable<string | null>;

  clauseData: ClauseDto = {
    identifier: '',
    name: '',
    description: '',
  };

  clauseLoading = false;
  submitting = false;
  consentStatus: ConsentStatus = 'undecided';
  actionFeedback: { type: 'success' | 'error'; message: string } | null = null;
  disabled$ = new BehaviorSubject<boolean>(false);
  darkMode$ = new BehaviorSubject<boolean>(false);

  private destroy$ = new Subject<void>();

  constructor(
    public configService: ConfigService,
    public orcidAuth: OrcidAuthService,
    public consentClient: ConsentClientService,
    private elementRef: ElementRef
  ) {
    this.config$ = this.configService.config$;
    this.currentUser$ = this.orcidAuth.currentUser$;
    this.isAuthenticated$ = this.orcidAuth.isAuthenticated$;
    this.authLoading$ = this.orcidAuth.authLoading$;
    this.authError$ = this.orcidAuth.authError$;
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
    const current = this.configService._config$.value || {
      apiUrl: '',
      clause_identifier: '',
      tosUrl: '',
      privacyPolicyUrl: '',
      permission_name: '',
      permission_description: '',
      permission_identifier: '',
      clause_name: '',
      clause_description: '',
      orcidInputLabel: '',
      orcidInputPlaceholder: '',
      searchHint: '',
    };
    this.configService.loadConfiguration({
      ...current,
      apiUrl: val,
    });
  }

  @Input('clause-identifier') set setClauseId(val: string) {
    if (!val) return;
    const current = this.configService._config$.value || {
      apiUrl: '',
      clause_identifier: '',
      tosUrl: '',
      privacyPolicyUrl: '',
      permission_name: '',
      permission_description: '',
      permission_identifier: '',
      clause_name: '',
      clause_description: '',
      orcidInputLabel: '',
      orcidInputPlaceholder: '',
      searchHint: '',
    };
    this.configService.loadConfiguration({
      ...current,
      clause_identifier: val,
      permission_identifier: val,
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
    this.currentUser$
      .pipe(takeUntil(this.destroy$))
      .subscribe((user) => {
        if (user) {
          this.fetchUserConsentStatus(user.orcid);
        } else {
          this.consentStatus = 'undecided';
        }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  public async initClauseData(): Promise<void> {
    const conf = this.configService.configValue;
    if (!conf) return;

    const clauseId = conf.clause_identifier || conf.permission_identifier;
    this.clauseData = {
      identifier: clauseId,
      name: conf.clause_name || conf.permission_name || clauseId,
      description: conf.clause_description || conf.permission_description || '',
    };

    if (!clauseId || !conf.apiUrl) return;

    this.clauseLoading = true;
    try {
      const clauses = await firstValueFrom(this.consentClient.getClauses());
      const matching = clauses.find((c) => c.identifier === clauseId);
      if (matching) {
        this.clauseData = {
          identifier: matching.identifier,
          name: matching.name,
          description: matching.description,
        };
        this.configService.updateClause(matching.name, matching.description);
      }
    } catch (e) {
      console.warn('Could not load authoritative clause definition from server, using local config fallback:', e);
    } finally {
      this.clauseLoading = false;
    }
  }

  public async fetchUserConsentStatus(orcid: string): Promise<void> {
    const clauseId = this.clauseData.identifier || this.configService.configValue?.clause_identifier;
    if (!clauseId) return;

    this.consentStatus = 'loading';
    try {
      const decision = await firstValueFrom(
        this.consentClient.getUserClauseDecisionStatus(clauseId, orcid)
      );

      if (decision.isGranted) {
        this.consentStatus = 'granted';
      } else if (decision.clause) {
        this.consentStatus = 'revoked';
      } else {
        this.consentStatus = 'undecided';
      }
    } catch (e) {
      console.error('Error fetching user clause decision status:', e);
      this.consentStatus = 'undecided';
    }
  }

  public async onConnectOrcid(): Promise<void> {
    this.actionFeedback = null;
    try {
      await this.orcidAuth.loginWithOrcid();
    } catch (err: any) {
      console.error('ORCID login error:', err);
    }
  }

  public onDisconnect(): void {
    this.orcidAuth.logout();
    this.consentStatus = 'undecided';
    this.actionFeedback = null;
  }

  public async onGrantConsent(): Promise<void> {
    const user = this.orcidAuth.currentUser;
    const token = this.orcidAuth.accessToken;
    if (!user || !token) {
      this.actionFeedback = {
        type: 'error',
        message: 'You must authenticate with ORCID first.',
      };
      return;
    }

    this.submitting = true;
    this.actionFeedback = null;

    try {
      await firstValueFrom(
        this.consentClient.grantConsent(user.orcid, this.clauseData, token)
      );

      this.consentStatus = 'granted';
      this.actionFeedback = {
        type: 'success',
        message: 'Consent successfully granted and recorded on the CMP server.',
      };

      const eventPayload: ConsentDecisionEvent = {
        orcid: user.orcid,
        clauseIdentifier: this.clauseData.identifier,
        timestamp: new Date(),
        status: this.consentStatus
      };

      this.onConsentEvent.emit(eventPayload);
      this.dispatchNativeCustomEvent('consent-grant', eventPayload);
      this.dispatchNativeCustomEvent('consent-change', { ...eventPayload, isGranted: true });
    } catch (err: any) {
      this.actionFeedback = {
        type: 'error',
        message: err?.error?.message || err?.message || 'Failed to grant consent.',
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
        message: 'You must authenticate with ORCID first.',
      };
      return;
    }

    this.submitting = true;
    this.actionFeedback = null;

    try {
      await firstValueFrom(
        this.consentClient.revokeConsent(user.orcid, this.clauseData.identifier, token)
      );

      this.consentStatus = 'revoked';
      this.actionFeedback = {
        type: 'success',
        message: 'Consent successfully revoked on the CMP server.',
      };

      const eventPayload: ConsentDecisionEvent = {
        orcid: user.orcid,
        clauseIdentifier: this.clauseData.identifier,
        timestamp: new Date(),
        status: this.consentStatus
      };

      this.onConsentEvent.emit(eventPayload);
      this.dispatchNativeCustomEvent('consent-revoke', eventPayload);
      this.dispatchNativeCustomEvent('consent-change', { ...eventPayload, isGranted: false });
    } catch (err: any) {
      this.actionFeedback = {
        type: 'error',
        message: err?.error?.message || err?.message || 'Failed to revoke consent.',
      };
    } finally {
      this.submitting = false;
    }
  }

  private dispatchNativeCustomEvent(name: string, detail: any): void {
    try {
      const event = new CustomEvent(name, {
        detail,
        bubbles: true,
        composed: true,
      });
      this.elementRef.nativeElement.dispatchEvent(event);
    } catch (e) {
      console.warn(`Could not dispatch CustomEvent ${name}:`, e);
    }
  }
}
