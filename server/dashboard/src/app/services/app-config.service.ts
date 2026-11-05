import { Injectable, signal } from '@angular/core';
import { environment } from '../../environments/environment';

export interface AppConfig {
  apiUrl: string;
  safetyDelay: number;
}

const stripSlash = (url: string) => url.replace(/\/+$/, '');

/**
 * Runtime configuration. Loaded once at startup from `/config.json` so a
 * single dashboard image works for any deployment; falls back to the
 * build-time environment (development).
 */
@Injectable({ providedIn: 'root' })
export class AppConfigService {
  private readonly config = signal<AppConfig>({
    apiUrl: stripSlash(environment.apiUrl),
    safetyDelay: environment.safetyDelay,
  });

  get apiUrl(): string {
    return this.config().apiUrl;
  }

  get safetyDelay(): number {
    return this.config().safetyDelay;
  }

  /** Builds an absolute API URL, e.g. `url('/clauses')`. */
  url(path: string): string {
    return `${this.apiUrl}${path.startsWith('/') ? path : `/${path}`}`;
  }

  async load(fetchFn: typeof fetch = fetch): Promise<void> {
    try {
      const res = await fetchFn('config.json', { cache: 'no-store' });
      if (!res.ok) return;
      const json = (await res.json()) as Partial<AppConfig>;
      this.config.update((current) => ({
        apiUrl: json.apiUrl ? stripSlash(json.apiUrl) : current.apiUrl,
        safetyDelay:
          typeof json.safetyDelay === 'number' ? json.safetyDelay : current.safetyDelay,
      }));
    } catch {
      // No runtime config (e.g. `ng serve`): keep the environment defaults.
    }
  }
}
