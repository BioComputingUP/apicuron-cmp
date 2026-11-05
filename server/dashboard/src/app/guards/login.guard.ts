import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { map, catchError } from 'rxjs/operators';
import { of } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const loginGuard: CanActivateFn = () => {
  const router = inject(Router);
  return inject(AuthService)
    .needsSetup()
    .pipe(
      map((needsSetup) => (needsSetup ? router.parseUrl('/initial-setup') : true)),
      catchError(() => of(true)),
    );
};
