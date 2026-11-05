import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';

const stripSlash = (url: string) => url.replace(/\/+$/, '');

/** API location and timing settings (same-origin `/api`, see environment.ts). */
@Injectable({ providedIn: 'root' })
export class AppConfigService {
  readonly apiUrl = stripSlash(environment.apiUrl);
  readonly safetyDelay = environment.safetyDelay;

  /** Builds an API URL, e.g. `url('/clauses')` → `/api/clauses`. */
  url(path: string): string {
    return `${this.apiUrl}${path.startsWith('/') ? path : `/${path}`}`;
  }
}
