import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { ConfigService, Permission } from './config.service';
import {
  catchError,
  combineLatest,
  map,
  Observable,
  of,
  switchMap,
} from 'rxjs';
import { Injectable } from '@angular/core';

export interface ClauseDto {
  identifier: string;
  name: string;
  description: string;
}

export interface ClauseResponseDto extends ClauseDto {
  isDeleted: boolean;
}

export const BackendConsentStatus = {
  Granted: 1,
  Revoked: 0,
} as const;
export type BackendConsentStatus =
  (typeof BackendConsentStatus)[keyof typeof BackendConsentStatus];

export interface UserDecidedOnClauseDto {
  user: {
    orcid: string;
  };
  clause?: ClauseDto | null;
  status: BackendConsentStatus | null;
}

export type UserConsentState = {
  user: {
    orcidId: string;
  };
  permission: Permission;
  hasPermission: boolean;
};

@Injectable()
export class ConsentClientService {
  private apiUrl$: Observable<URL>;

  constructor(protected http: HttpClient, protected config: ConfigService) {
    this.apiUrl$ = this.config.get('apiUrl').pipe(
      map((urlStr) => {
        const href = urlStr.endsWith('/') ? urlStr : urlStr + '/';
        return new URL(href);
      })
    );
  }

  getClauses(): Observable<ClauseResponseDto[]> {
    return this.apiUrl$.pipe(
      switchMap((apiUrl) =>
        this.http.get<ClauseResponseDto[]>(new URL('clauses', apiUrl.href).href)
      )
    );
  }

  getUserClauseDecisionStatus(
    clauseId: string,
    orcid: string
  ): Observable<UserDecidedOnClauseDto> {
    return this.apiUrl$.pipe(
      switchMap((apiUrl) => {
        const url = new URL(`consent/${clauseId}/${orcid}`, apiUrl.href).href;
        return this.http.get<UserDecidedOnClauseDto>(url).pipe(
          catchError((error) => {
            if (error instanceof HttpErrorResponse && error.status === 404) {
              return of({
                user: { orcid },
                clause: null,
                status: null,
              });
            }
            throw error;
          })
        );
      })
    );
  }

  grantConsent(
    orcidId: string,
    clause: ClauseDto | Permission,
    token?: string
  ): Observable<{ success: boolean }> {
    const headers = token
      ? new HttpHeaders({ Authorization: `Bearer ${token}` })
      : undefined;

    return this.apiUrl$.pipe(
      switchMap((apiUrl) =>
        this.http.post<{ success: boolean }>(
          new URL('consent/grant', apiUrl.href).href,
          {
            orcidId,
            clause: {
              name: clause.name,
              description: clause.description,
              identifier: clause.identifier,
            },
          },
          { headers }
        )
      )
    );
  }

  revokeConsent(
    orcidId: string,
    clauseIdentifier: string,
    token?: string
  ): Observable<{ success: boolean }> {
    const headers = token
      ? new HttpHeaders({ Authorization: `Bearer ${token}` })
      : undefined;

    return this.apiUrl$.pipe(
      switchMap((apiUrl) =>
        this.http.post<{ success: boolean }>(
          new URL('consent/revoke', apiUrl.href).href,
          {
            orcidId,
            clauseIdentifier,
          },
          { headers }
        )
      )
    );
  }

  fetchConsentState(orcidId: string): Observable<UserConsentState> {
    return combineLatest([this.config.config$, this.apiUrl$]).pipe(
      map(([config, apiUrl]) => ({
        permission: {
          name: config.permission_name || config.clause_name,
          description: config.permission_description || config.clause_description,
          identifier: config.permission_identifier || config.clause_identifier,
        },
        apiUrl: apiUrl,
      })),
      switchMap(({ permission, apiUrl }) => {
        return this.fetchUserConsentState(orcidId, permission, apiUrl);
      })
    );
  }

  fetchUserConsentState(
    orcidId: string,
    permission: Permission,
    apiUrl: URL
  ): Observable<UserConsentState> {
    const url = new URL(
      `consent/${permission.identifier}/${orcidId}`,
      apiUrl.href
    );
    return this.http.get<UserDecidedOnClauseDto>(url.href).pipe(
      catchError((error) => {
        if (error instanceof HttpErrorResponse && error.status === 404) {
          const emptyConsent: UserConsentState = {
            user: {
              orcidId: orcidId,
            },
            permission: permission,
            hasPermission: false,
          };
          return of(emptyConsent);
        }
        console.error('Error fetching consent state:', error);
        return of(null);
      }),
      map((consentState: UserDecidedOnClauseDto | UserConsentState | null) => {
        if (!consentState) {
          return {
            user: {
              orcidId: orcidId,
            },
            permission: permission,
            hasPermission: false,
          };
        }
        const hasPermission =
          'status' in consentState
            ? consentState.status === 1
            : 'hasPermission' in consentState
            ? consentState.hasPermission
            : false;
        return {
          user: {
            orcidId: orcidId,
          },
          permission: permission,
          hasPermission: !!hasPermission,
        };
      })
    );
  }
}

