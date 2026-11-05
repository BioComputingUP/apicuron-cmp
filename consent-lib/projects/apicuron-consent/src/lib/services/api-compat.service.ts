import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { distinctUntilChanged, filter, switchMap, take } from 'rxjs';
import { satisfies } from '../util/semver';
import { API_COMPAT } from '../version';
import { ConfigService } from './config.service';

export interface ApiVersionDto {
  version: string;
  apiVersion: string;
}

/** API URLs already checked on this page (several widgets may share one backend). */
const checked = new Set<string>();

/**
 * Warns in the console when the CMP backend's API version is outside
 * {@link API_COMPAT}, e.g. when a site installs a library version that doesn't
 * match its backend. Never blocks the widget.
 */
@Injectable()
export class ApiCompatService {
  constructor(
    private readonly http: HttpClient,
    private readonly config: ConfigService
  ) {}

  /** Checks the configured backend once (per API URL, per page). */
  check(): void {
    this.config
      .get('apiUrl')
      .pipe(
        filter((url) => !!url),
        distinctUntilChanged(),
        filter((url) => !checked.has(url)),
        take(1),
        switchMap((url) => {
          checked.add(url);
          const base = url.endsWith('/') ? url : `${url}/`;
          return this.http.get<ApiVersionDto>(`${base}version`);
        })
      )
      .subscribe({
        next: (res) => {
          if (!satisfies(res.apiVersion, API_COMPAT)) {
            console.warn(
              `[apicuron-consent] The CMP backend API version ${res.apiVersion} (server ${res.version}) ` +
                `is outside the range this library supports (${API_COMPAT}). ` +
                'Use a library version that matches your backend.'
            );
          }
        },
        error: () => {
          console.warn(
            `[apicuron-consent] Could not read the CMP backend version; ` +
              `this library expects API ${API_COMPAT}.`
          );
        }
      });
  }
}
