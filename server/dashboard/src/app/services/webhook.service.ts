import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { AppConfigService } from './app-config.service';
import {
  Webhook,
  WebhookDelivery,
  WebhookInput,
  WebhookTestResult,
  WebhookWithSecret,
} from '../models/webhook.model';
import { errorMessage } from '../utils/error-message';

/** Admin management of webhook endpoints (APICURON and partner systems). */
@Injectable({ providedIn: 'root' })
export class WebhookService {
  private http = inject(HttpClient);
  private config = inject(AppConfigService);

  private readonly _webhooks = signal<Webhook[]>([]);
  private readonly _loading = signal(false);
  private readonly _error = signal<string | null>(null);

  readonly webhooks = this._webhooks.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();

  private url(path = '') {
    return this.config.url(`/webhooks${path}`);
  }

  async load(): Promise<void> {
    this._loading.set(true);
    this._error.set(null);
    try {
      this._webhooks.set(await firstValueFrom(this.http.get<Webhook[]>(this.url())));
    } catch (err) {
      this._error.set(errorMessage(err, 'Failed to load webhooks'));
    } finally {
      this._loading.set(false);
    }
  }

  async create(input: WebhookInput): Promise<WebhookWithSecret> {
    const created = await firstValueFrom(this.http.post<WebhookWithSecret>(this.url(), input));
    await this.load();
    return created;
  }

  async update(id: string, input: Partial<WebhookInput>): Promise<Webhook> {
    const updated = await firstValueFrom(this.http.put<Webhook>(this.url(`/${id}`), input));
    this._webhooks.update((list) => list.map((w) => (w.id === id ? updated : w)));
    return updated;
  }

  async remove(id: string): Promise<void> {
    await firstValueFrom(this.http.delete(this.url(`/${id}`)));
    this._webhooks.update((list) => list.filter((w) => w.id !== id));
  }

  rotateSecret(id: string): Promise<WebhookWithSecret> {
    return firstValueFrom(this.http.post<WebhookWithSecret>(this.url(`/${id}/rotate-secret`), {}));
  }

  test(id: string): Promise<WebhookTestResult> {
    return firstValueFrom(this.http.post<WebhookTestResult>(this.url(`/${id}/test`), {}));
  }

  deliveries(id: string, limit = 50): Promise<WebhookDelivery[]> {
    return firstValueFrom(
      this.http.get<WebhookDelivery[]>(this.url(`/${id}/deliveries`), {
        params: { limit },
      }),
    );
  }
}
