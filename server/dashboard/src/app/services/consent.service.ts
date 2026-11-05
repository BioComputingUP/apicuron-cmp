import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { AppConfigService } from './app-config.service';
import { ConsentDecisionRow, ConsentResponse, UserConsentSummary } from '../models/consent.model';
import { errorMessage } from '../utils/error-message';

/** Maps the GET /consent payload to table rows (newest first). */
export function toDecisionRows(response: ConsentResponse | null | undefined): ConsentDecisionRow[] {
  const rows: ConsentDecisionRow[] = [];
  for (const entry of response?.data ?? []) {
    const orcid = entry.user?.orcid || 'Unknown';
    for (const decision of entry.decisions ?? []) {
      const identifier = decision.clause?.identifier ?? 'unknown';
      rows.push({
        orcid,
        clauseIdentifier: identifier,
        clauseName: decision.clause?.name || identifier,
        status: decision.status === 1 ? 'Granted' : 'Revoked',
        date: new Date(decision.timestamp),
      });
    }
  }
  return rows.sort((a, b) => b.date.getTime() - a.date.getTime());
}

/** Read-only access to all consent decisions (admin). */
@Injectable({ providedIn: 'root' })
export class ConsentService {
  private http = inject(HttpClient);
  private config = inject(AppConfigService);

  private readonly _rows = signal<ConsentDecisionRow[]>([]);
  private readonly _loading = signal(false);
  private readonly _error = signal<string | null>(null);

  readonly rows = this._rows.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();

  /** Decisions grouped per data subject, most recently active first. */
  readonly users = computed<UserConsentSummary[]>(() => {
    const byOrcid = new Map<string, ConsentDecisionRow[]>();
    for (const row of this._rows()) {
      const list = byOrcid.get(row.orcid) ?? [];
      list.push(row);
      byOrcid.set(row.orcid, list);
    }
    return [...byOrcid.entries()]
      .map(([orcid, decisions]) => ({
        orcid,
        decisions,
        lastActivity: decisions[0]?.date ?? null,
      }))
      .sort((a, b) => (b.lastActivity?.getTime() ?? 0) - (a.lastActivity?.getTime() ?? 0));
  });

  async load(): Promise<void> {
    this._loading.set(true);
    this._error.set(null);
    try {
      const response = await firstValueFrom(
        this.http.get<ConsentResponse>(this.config.url('/consent')),
      );
      this._rows.set(toDecisionRows(response));
    } catch (err) {
      console.error('Failed to fetch consents', err);
      this._error.set(errorMessage(err, 'Failed to load consent decisions'));
    } finally {
      this._loading.set(false);
    }
  }
}
