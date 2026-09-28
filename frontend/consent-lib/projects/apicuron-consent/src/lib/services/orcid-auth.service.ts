import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, firstValueFrom } from 'rxjs';
import { map } from 'rxjs/operators';
import { ConfigService } from './config.service';

export interface OrcidUser {
  orcid: string;
  name: string;
}

export interface OrcidOauthConfig {
  clientId: string;
  isSandbox: boolean;
  authorizeUrl: string;
  callbackUrl: string;
}

export interface TokenExchangeResponse {
  access_token: string;
  orcid: string;
  name: string;
}

const STORAGE_KEY_TOKEN = 'apicuron_cmp_orcid_token';
const STORAGE_KEY_USER = 'apicuron_cmp_orcid_user';

@Injectable()
export class OrcidAuthService {
  private currentUserSubject = new BehaviorSubject<OrcidUser | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();

  private accessTokenSubject = new BehaviorSubject<string | null>(null);
  public accessToken$ = this.accessTokenSubject.asObservable();

  private authLoadingSubject = new BehaviorSubject<boolean>(false);
  public authLoading$ = this.authLoadingSubject.asObservable();

  private authErrorSubject = new BehaviorSubject<string | null>(null);
  public authError$ = this.authErrorSubject.asObservable();

  public isAuthenticated$: Observable<boolean> = this.accessToken$.pipe(
    map((token) => !!token)
  );

  private messageListener: ((event: MessageEvent) => void) | null = null;
  private popupRef: Window | null = null;
  private popupCheckInterval: any = null;

  constructor(
    private http: HttpClient,
    private configService: ConfigService
  ) {
    this.restoreSession();
  }

  get currentUser(): OrcidUser | null {
    return this.currentUserSubject.value;
  }

  get accessToken(): string | null {
    return this.accessTokenSubject.value;
  }

  private restoreSession(): void {
    try {
      const storedToken = sessionStorage.getItem(STORAGE_KEY_TOKEN);
      const storedUser = sessionStorage.getItem(STORAGE_KEY_USER);

      if (storedToken && storedUser) {
        this.accessTokenSubject.next(storedToken);
        this.currentUserSubject.next(JSON.parse(storedUser));
      }
    } catch (e) {
      console.warn('Could not restore ORCID session from sessionStorage:', e);
    }
  }

  private saveSession(token: string, user: OrcidUser): void {
    try {
      sessionStorage.setItem(STORAGE_KEY_TOKEN, token);
      sessionStorage.setItem(STORAGE_KEY_USER, JSON.stringify(user));
    } catch (e) {
      console.warn('Could not persist ORCID session to sessionStorage:', e);
    }
  }

  private clearSession(): void {
    try {
      sessionStorage.removeItem(STORAGE_KEY_TOKEN);
      sessionStorage.removeItem(STORAGE_KEY_USER);
    } catch (e) {
      console.warn('Could not clear ORCID session in sessionStorage:', e);
    }
  }

  public fetchOauthConfig(): Observable<OrcidOauthConfig> {
    const config = this.configService.configValue;
    const apiUrl = config.apiUrl.endsWith('/') ? config.apiUrl : `${config.apiUrl}/`;
    return this.http.get<OrcidOauthConfig>(`${apiUrl}orcid/oauth/config`);
  }

  public async loginWithOrcid(): Promise<OrcidUser> {
    this.authLoadingSubject.next(true);
    this.authErrorSubject.next(null);

    try {
      const serverConfig = await firstValueFrom(this.fetchOauthConfig());
      const localConfig = this.configService.configValue;

      const clientId = localConfig.orcidClientId || serverConfig.clientId;
      const callbackUrl = localConfig.orcidRedirectUri || serverConfig.callbackUrl;
      const authorizeUrl = serverConfig.authorizeUrl;

      if (!clientId) {
        throw new Error('ORCID Client ID is not configured on the server or widget');
      }

      const authUrl = `${authorizeUrl}?client_id=${encodeURIComponent(
        clientId
      )}&response_type=code&scope=/authenticate&redirect_uri=${encodeURIComponent(
        callbackUrl
      )}`;

      const code = await this.openAuthPopup(authUrl);

      // Exchange authorization code for local JWT
      const exchangeResult = await this.exchangeCode(code, callbackUrl);

      const user: OrcidUser = {
        orcid: exchangeResult.orcid,
        name: exchangeResult.name,
      };

      this.accessTokenSubject.next(exchangeResult.access_token);
      this.currentUserSubject.next(user);
      this.saveSession(exchangeResult.access_token, user);
      this.authLoadingSubject.next(false);

      return user;
    } catch (error: any) {
      this.authLoadingSubject.next(false);
      const message = error?.message || 'Authentication with ORCID failed';
      this.authErrorSubject.next(message);
      throw error;
    }
  }

  private openAuthPopup(url: string): Promise<string> {
    return new Promise((resolve, reject) => {
      this.cleanupPopup();

      const width = 600;
      const height = 700;
      const left = window.screenX + (window.outerWidth - width) / 2;
      const top = window.screenY + (window.outerHeight - height) / 2;

      this.popupRef = window.open(
        url,
        'orcid_oauth_popup',
        `width=${width},height=${height},left=${left},top=${top},status=0,toolbar=0,menubar=0`
      );

      if (!this.popupRef || this.popupRef.closed) {
        reject(new Error('Popup blocked. Please allow popups for this site.'));
        return;
      }

      this.messageListener = (event: MessageEvent) => {
        if (!event.data || event.data.type !== 'ORCID_AUTH_CODE') {
          return;
        }

        this.cleanupPopup();

        if (event.data.error) {
          reject(new Error(`ORCID authorization rejected: ${event.data.error}`));
        } else if (event.data.code) {
          resolve(event.data.code);
        } else {
          reject(new Error('No authorization code returned from ORCID'));
        }
      };

      window.addEventListener('message', this.messageListener);

      // Poll to detect if user manually closes popup
      this.popupCheckInterval = setInterval(() => {
        if (!this.popupRef || this.popupRef.closed) {
          this.cleanupPopup();
          reject(new Error('ORCID authentication window was closed before completion'));
        }
      }, 500);
    });
  }

  private async exchangeCode(code: string, redirectUri: string): Promise<TokenExchangeResponse> {
    const config = this.configService.configValue;
    const apiUrl = config.apiUrl.endsWith('/') ? config.apiUrl : `${config.apiUrl}/`;

    return firstValueFrom(
      this.http.post<TokenExchangeResponse>(`${apiUrl}orcid/oauth/exchange`, {
        code,
        redirectUri,
      })
    );
  }

  private cleanupPopup(): void {
    if (this.messageListener) {
      window.removeEventListener('message', this.messageListener);
      this.messageListener = null;
    }
    if (this.popupCheckInterval) {
      clearInterval(this.popupCheckInterval);
      this.popupCheckInterval = null;
    }
    if (this.popupRef && !this.popupRef.closed) {
      this.popupRef.close();
    }
    this.popupRef = null;
  }

  public logout(): void {
    this.cleanupPopup();
    this.clearSession();
    this.accessTokenSubject.next(null);
    this.currentUserSubject.next(null);
    this.authErrorSubject.next(null);
  }
}
