import { TestBed } from '@angular/core/testing';
import { Router, UrlTree } from '@angular/router';
import { authGuard } from './auth.guard';
import { AuthService } from '../services/auth.service';
import { vi } from 'vitest';
import { of, Observable } from 'rxjs';

describe('authGuard', () => {
  let mockAuthService: any;
  let mockRouter: any;

  beforeEach(() => {
    mockAuthService = { isLoggedIn: vi.fn() };
    mockRouter = { parseUrl: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: mockAuthService },
        { provide: Router, useValue: mockRouter },
      ],
    });
  });

  it('should return true if logged in', () => {
    mockAuthService.isLoggedIn.mockReturnValue(of(true));
    const result = TestBed.runInInjectionContext(() =>
      authGuard({} as any, {} as any),
    ) as Observable<boolean>;

    result.subscribe((res) => {
      expect(res).toBe(true);
    });
  });

  it('should return UrlTree for /login if not logged in', () => {
    mockAuthService.isLoggedIn.mockReturnValue(of(false));
    const urlTree = {} as UrlTree;
    mockRouter.parseUrl.mockReturnValue(urlTree);

    const result = TestBed.runInInjectionContext(() =>
      authGuard({} as any, {} as any),
    ) as Observable<UrlTree>;

    result.subscribe((res) => {
      expect(res).toBe(urlTree);
      expect(mockRouter.parseUrl).toHaveBeenCalledWith('/login');
    });
  });
});
