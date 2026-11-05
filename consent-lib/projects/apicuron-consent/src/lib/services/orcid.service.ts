import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, combineLatest, of } from 'rxjs';
import { map, shareReplay, switchMap } from 'rxjs/operators';
import { OrcidProfile, OrcidSearchResult } from '../model/orcid-profile.model';
import { ConfigService } from './config.service';

/** Response of the CMP backend's `GET orcid/search` (ORCID expanded search). */
interface OrcidSearchResponse {
  'expanded-result'?: OrcidSearchResult[] | null;
}

type OrcidValue = { value?: string | null } | null;

/** The subset of an ORCID v3.0 public record read here. */
interface OrcidRecordResponse {
  person?: {
    name?: {
      'given-names'?: OrcidValue;
      'family-name'?: OrcidValue;
      'credit-name'?: OrcidValue;
    } | null;
  } | null;
}

@Injectable()
export class OrcidService {
  private apiUrl$: Observable<string>;
  constructor(
    protected http: HttpClient,
    protected config: ConfigService
  ) {
    this.apiUrl$ = this.config.get('apiUrl');
  }

  orcid_url = 'https://pub.orcid.org/v3.0/';

  private base_headers = {
    Accept: 'application/json'
  };
  searchOrcidProfile(query: string): Observable<OrcidProfile[]> {
    return this.apiUrl$.pipe(
      switchMap((apiUrl) =>
        this.http.get<OrcidSearchResponse>(`${apiUrl}orcid/search`, {
          headers: this.base_headers,
          params: {
            query
          }
        })
      ),
      shareReplay(1),
      map((response) => response['expanded-result'] ?? []),
      map((results): OrcidProfile[] => {
        return results.map((result) => new OrcidProfile().deserialize(result));
      })
    );
  }

  getOrcidProfile(orcid_id: string): Observable<OrcidProfile> {
    return this.http
      .get<OrcidRecordResponse>(`${this.orcid_url}${orcid_id}`, {
        headers: {
          ...this.base_headers
        }
      })
      .pipe(
        map((response) => {
          const name = response?.person?.name;
          const [given_names, family_name, credit_name] = [
            name?.['given-names']?.['value'],
            name?.['family-name']?.['value'],
            name?.['credit-name']?.['value']
          ];

          const profileObj: OrcidSearchResult = {
            'orcid-id': orcid_id,
            'given-names': given_names,
            'family-names': family_name,
            'credit-name': credit_name
          };

          return new OrcidProfile().deserialize(profileObj);
        })
      );
  }

  getOrcidProfiles(orcid_ids: string[]): Observable<OrcidProfile[]> {
    return of(orcid_ids).pipe(
      switchMap((ids: string[]) => {
        const profiles = ids.map((id) => this.getOrcidProfile(id));

        return combineLatest(profiles);
      })
    );
  }
}
