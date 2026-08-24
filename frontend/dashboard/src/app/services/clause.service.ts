import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { concatMap, delay, firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { Clause } from '../models/clause.model';

interface ClauseState {
  data: Clause[];
  loading: boolean;
  error: string | null;
}

@Injectable({ providedIn: 'root' })
export class ClauseService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/clauses`;

  private _state = signal<ClauseState>({
    data: [],
    loading: false,
    error: null,
  });

  readonly clauses = computed(() => this._state().data);
  readonly loading = computed(() => this._state().loading);
  readonly error = computed(() => this._state().error);

  async loadClauses(): Promise<void> {
    this._state.update((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await firstValueFrom(this.http.get<Clause[]>(this.apiUrl));
      this._state.update((s) => ({ ...s, data, loading: false }));
    } catch (err: any) {
      console.error('Failed to load clauses', err);
      this._state.update((s) => ({
        ...s,
        loading: false,
        error: err.message || 'Failed to load clauses',
      }));
    }
  }

  async createClause(data: {
    identifier: string;
    name: string;
    description: string;
  }): Promise<void> {
    this._state.update((s) => ({ ...s, loading: true, error: null }));
    try {
      await firstValueFrom(
        this.http.post(this.apiUrl, data).pipe(
          delay(environment.safetyDelay),
          concatMap(async () => {
            return await this.loadClauses();
          }),
        ),
      );
    } catch (err: unknown) {
      console.error('Failed to create clause', err);
      if (!(err instanceof Error)) {
        throw err;
      }
      this._state.update((s) => ({
        ...s,
        loading: false,
        error: err?.message || 'Failed to create clause',
      }));
      throw err;
    }
  }

  async deleteClause(identifier: string): Promise<void> {
    this._state.update((s) => ({ ...s, loading: true, error: null }));
    try {
      await firstValueFrom(
        this.http.delete(`${this.apiUrl}/${identifier}`).pipe(
          delay(environment.safetyDelay),
          concatMap(async () => {
            return await this.loadClauses();
          }),
        ),
      );
    } catch (err: any) {
      console.error('Failed to delete clause', err);
      this._state.update((s) => ({
        ...s,
        loading: false,
        error: err.message || 'Failed to delete clause',
      }));
      throw err;
    }
  }
}
