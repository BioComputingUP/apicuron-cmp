import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { map, catchError } from 'rxjs/operators';
import { of } from 'rxjs';
import { environment } from '../../environments/environment';

export const setupGuard: CanActivateFn = () => {
  const router = inject(Router);
  const http = inject(HttpClient);
  
  return http.get<{needsSetup: boolean}>(`${environment.apiUrl}/admin-auth/needs-setup`).pipe(
    map(res => {
      if (res.needsSetup) {
        return true;
      }
      return router.parseUrl('/login');
    }),
    catchError(() => of(router.parseUrl('/login')))
  );
};
