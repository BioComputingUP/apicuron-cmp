import { Inject, Injectable, InjectionToken, Optional } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { BehaviorSubject, filter, map, Observable } from 'rxjs';

export type ConfigInput = {
  apiUrl: string;
  tosUrl?: string;
  privacyPolicyUrl?: string;
  permission_name?: string;
  permission_description?: string;
  permission_identifier?: string;
  clause_identifier?: string;
  clause_name?: string;
  clause_description?: string;
  orcidClientId?: string;
  orcidRedirectUri?: string;
  orcidSandbox?: boolean;
  darkMode?: boolean;
  orcidInputPlaceholder?: string;
  searchHint?: string;
  orcidInputLabel?: string;
};

export type ComponentConf = {
  apiUrl: string;
  orcidInputPlaceholder: string;
  tosUrl: string;
  privacyPolicyUrl: string;
  searchHint: string;
  orcidInputLabel: string;
  permission_name: string;
  permission_description: string;
  permission_identifier: string;
  clause_identifier: string;
  clause_name: string;
  clause_description: string;
  orcidClientId: string;
  orcidRedirectUri: string;
  orcidSandbox: boolean;
  darkMode: boolean;
};
export type FormType<T extends Record<string, any>> = {
  [K in keyof T]: FormControl<T[K]>;
};
export type Permission = {
  name: string;
  description: string;
  identifier: string;
};

/**
 * Default backend URL used when the host page doesn't set `api-url`.
 * The web component bundle provides the origin of its own <script src>, so a
 * widget served by the CMP backend talks to that backend automatically.
 */
export const CMP_DEFAULT_API_URL = new InjectionToken<string>(
  'CMP_DEFAULT_API_URL'
);

@Injectable()
export class ConfigService {
  configurationForm = new FormGroup<FormType<ComponentConf>>({
    apiUrl: new FormControl<string>('', { nonNullable: true, validators: [Validators.required] }),
    orcidInputPlaceholder: new FormControl<string>(
      'Search by ORCID ID or Name',
      { nonNullable: true }
    ),
    tosUrl: new FormControl<string>('', { nonNullable: true }),
    privacyPolicyUrl: new FormControl<string>('', { nonNullable: true }),
    searchHint: new FormControl<string>(
      'You can link your Account to your ORCID ID to get credited for your contributions.',
      { nonNullable: true }
    ),
    orcidInputLabel: new FormControl<string>('Enter your ORCID ID', {
      nonNullable: true,
    }),
    permission_name: new FormControl<string>('', {
      nonNullable: true,
    }),
    permission_description: new FormControl<string>('', {
      nonNullable: true,
    }),
    permission_identifier: new FormControl<string>('', {
      nonNullable: true,
    }),
    clause_identifier: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.minLength(1)],
    }),
    clause_name: new FormControl<string>('', {
      nonNullable: true,
    }),
    clause_description: new FormControl<string>('', {
      nonNullable: true,
    }),
    orcidClientId: new FormControl<string>('', { nonNullable: true }),
    orcidRedirectUri: new FormControl<string>('', { nonNullable: true }),
    orcidSandbox: new FormControl<boolean>(false, { nonNullable: true }),
    darkMode: new FormControl<boolean>(false, { nonNullable: true }),
  });

  constructor(
    @Optional() @Inject(CMP_DEFAULT_API_URL) defaultApiUrl?: string | null
  ) {
    if (defaultApiUrl) {
      this.configurationForm.controls.apiUrl.setValue(defaultApiUrl);
    }
  }

  _config$ = new BehaviorSubject<ComponentConf | null>(null);
  config$ = this._config$
    .asObservable()
    .pipe(filter((conf): conf is ComponentConf => conf !== null));
  private set configValue(value: ComponentConf) {
    this._config$.next(value);
  }
  get configValue(): ComponentConf {
    return this._config$.value as ComponentConf;
  }

  get<K extends keyof ComponentConf>(key: K): Observable<ComponentConf[K]> {
    return this.config$.pipe(
      map((config: ComponentConf) => {
        if (!(key in config)) {
          throw new Error(`Config key ${String(key)} does not exist in configuration`);
        }
        return config[key];
      })
    );
  }

  updateClause(name: string, description: string) {
    if (this._config$.value) {
      const current = this._config$.value;
      const updated: ComponentConf = {
        ...current,
        clause_name: name,
        permission_name: name,
        clause_description: description,
        permission_description: description,
      };
      this.configurationForm.patchValue({
        clause_name: name,
        permission_name: name,
        clause_description: description,
        permission_description: description,
      });
      this._config$.next(updated);
    }
  }

  /** Merges a partial configuration into the current one (or the defaults). */
  patchConfiguration(partial: Partial<ConfigInput>): ComponentConf {
    const current: ConfigInput = this._config$.value ?? {
      apiUrl: this.configurationForm.controls.apiUrl.value,
    };
    return this.loadConfiguration({ ...current, ...partial });
  }

  loadConfiguration(config: ConfigInput): ComponentConf {
    const clauseId = config.clause_identifier || config.permission_identifier || '';
    const clauseName = config.clause_name || config.permission_name || '';
    const clauseDesc = config.clause_description || config.permission_description || '';

    const defaultValue = this.configurationForm.getRawValue();
    const merged: ComponentConf = {
      ...defaultValue,
      ...(config as Partial<ComponentConf>),
      clause_identifier: clauseId,
      permission_identifier: clauseId,
      clause_name: clauseName,
      permission_name: clauseName,
      clause_description: clauseDesc,
      permission_description: clauseDesc,
      apiUrl: config.apiUrl || defaultValue.apiUrl,
      tosUrl: config.tosUrl ?? defaultValue.tosUrl,
      privacyPolicyUrl: config.privacyPolicyUrl ?? defaultValue.privacyPolicyUrl,
      orcidClientId: config.orcidClientId ?? defaultValue.orcidClientId,
      orcidRedirectUri: config.orcidRedirectUri ?? defaultValue.orcidRedirectUri,
      orcidSandbox: config.orcidSandbox ?? defaultValue.orcidSandbox,
      darkMode: config.darkMode ?? defaultValue.darkMode,
    };

    this.configurationForm.setValue(merged);
    if (!this.configurationForm.valid) {
      const errors = Object.entries(this.configurationForm.errors || {})
        .map(([key, value]) => `Error (${key}): ${value}`)
        .join(' ,\n');
      throw new Error(`
                Passed Configuration is invalid, Errors include \n${errors}`);
    }
    const configValue = this.configurationForm.getRawValue();
    this.configValue = configValue;
    return configValue;
  }
}
