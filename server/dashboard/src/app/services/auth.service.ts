import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap, map, catchError } from 'rxjs/operators';
import { Observable, of } from 'rxjs';
import { jwtDecode } from 'jwt-decode';
import { AppConfigService } from './app-config.service';

const TOKEN_KEY = 'access_token';

export interface CurrentAdmin {
  id: string;
  username: string;
}

/** Single owner of admin authentication state (token storage, setup, login). */
@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private http = inject(HttpClient);
  private config = inject(AppConfigService);

  login(credentials: { username: string; password: string }): Observable<{ access_token: string }> {
    return this.http
      .post<{ access_token: string }>(this.config.url('/admin-auth/login'), credentials)
      .pipe(tap((res) => this.setToken(res.access_token)));
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
  }

  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  /** The signed-in admin, decoded from the stored token. */
  currentUser(): CurrentAdmin | null {
    const token = this.getToken();
    if (!token) return null;
    try {
      const payload = jwtDecode<{ sub?: string; username?: string }>(token);
      return { id: String(payload.sub ?? ''), username: payload.username ?? 'Admin' };
    } catch {
      return null;
    }
  }

  /** True while no administrator exists yet (initial setup required). */
  needsSetup(): Observable<boolean> {
    return this.http
      .get<{ needsSetup: boolean }>(this.config.url('/admin-auth/needs-setup'))
      .pipe(map((res) => !!res.needsSetup));
  }

  setup(username: string, password: string): Observable<unknown> {
    return this.http.post(this.config.url('/admin-auth/setup'), { username, password });
  }

  isLoggedIn(): Observable<boolean> {
    const token = this.getToken();
    if (!token) {
      return of(false);
    }

    try {
      const decoded = jwtDecode<{ exp?: number }>(token);
      if (decoded.exp !== undefined) {
        const isExpired = Date.now() >= decoded.exp * 1000;
        if (isExpired) {
          this.logout();
          return of(false);
        }
      }
    } catch {
      this.logout();
      return of(false);
    }

    return this.http.get<{ valid: boolean }>(this.config.url('/admin-auth/validate')).pipe(
      map((res) => !!res && res.valid),
      catchError(() => {
        this.logout();
        return of(false);
      }),
    );
  }

  private setToken(token: string): void {
    localStorage.setItem(TOKEN_KEY, token);
  }
}
