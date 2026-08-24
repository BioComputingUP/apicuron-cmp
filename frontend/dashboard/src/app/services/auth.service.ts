import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap, map, catchError } from 'rxjs/operators';
import { Observable, of } from 'rxjs';
import { environment } from '../../environments/environment';
import { jwtDecode } from 'jwt-decode';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);

  login(credentials: any): Observable<{access_token: string}> {
    return this.http.post<{access_token: string}>(`${environment.apiUrl}/admin-auth/login`, credentials).pipe(
      tap(res => this.setToken(res.access_token))
    );
  }

  logout(): void {
    localStorage.removeItem('access_token');
  }

  getToken(): string | null {
    return localStorage.getItem('access_token');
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

    return this.http.get<{ valid: boolean }>(`${environment.apiUrl}/admin-auth/validate`).pipe(
      map(res => !!res && res.valid),
      catchError(() => {
        this.logout();
        return of(false);
      })
    );
  }

  private setToken(token: string): void {
    localStorage.setItem('access_token', token);
  }
}
