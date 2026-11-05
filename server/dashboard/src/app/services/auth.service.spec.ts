import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';
import { vi } from 'vitest';

vi.mock('jwt-decode', () => {
  return {
    jwtDecode: vi.fn((token: string) => {
      if (token === 'expired-token') {
        return { exp: Math.floor(Date.now() / 1000) - 60 };
      }
      if (token === 'valid-token') {
        return { exp: Math.floor(Date.now() / 1000) + 3600 };
      }
      throw new Error('Invalid token');
    }),
  };
});

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
    localStorage.clear();
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should login and set token', () => {
    const mockResponse = { access_token: 'fake-token' };

    service.login({ username: 'test', password: 'password' }).subscribe((res) => {
      expect(res).toEqual(mockResponse);
      expect(localStorage.getItem('access_token')).toBe('fake-token');
    });

    const req = httpMock.expectOne(`${environment.apiUrl}/admin-auth/login`);
    expect(req.request.method).toBe('POST');
    req.flush(mockResponse);
  });

  it('should clear token on logout', () => {
    localStorage.setItem('access_token', 'fake-token');
    service.logout();
    expect(localStorage.getItem('access_token')).toBeNull();
  });

  it('should check if logged in', () => {
    // 1. No token
    service.isLoggedIn().subscribe((loggedIn) => {
      expect(loggedIn).toBe(false);
    });

    // 2. Expired token
    localStorage.setItem('access_token', 'expired-token');
    service.isLoggedIn().subscribe((loggedIn) => {
      expect(loggedIn).toBe(false);
      expect(localStorage.getItem('access_token')).toBeNull();
    });

    // 3. Valid token (calls backend and returns valid)
    localStorage.setItem('access_token', 'valid-token');
    service.isLoggedIn().subscribe((loggedIn) => {
      expect(loggedIn).toBe(true);
    });
    const req = httpMock.expectOne(`${environment.apiUrl}/admin-auth/validate`);
    expect(req.request.method).toBe('GET');
    req.flush({ valid: true });

    // 4. Server rejects token (e.g. invalid signature/switched key)
    localStorage.setItem('access_token', 'valid-token');
    service.isLoggedIn().subscribe((loggedIn) => {
      expect(loggedIn).toBe(false);
      expect(localStorage.getItem('access_token')).toBeNull();
    });
    const req2 = httpMock.expectOne(`${environment.apiUrl}/admin-auth/validate`);
    expect(req2.request.method).toBe('GET');
    req2.flush('Unauthorized', { status: 401, statusText: 'Unauthorized' });
  });
});
