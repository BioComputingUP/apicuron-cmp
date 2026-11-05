import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe, NgClass } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { WebhookService } from '../../services/webhook.service';
import { ClauseService } from '../../services/clause.service';
import {
  DEFAULT_WEBHOOK_EVENTS,
  WEBHOOK_EVENT_LABELS,
  WEBHOOK_EVENT_TYPES,
  Webhook,
  WebhookDelivery,
  WebhookEventType,
  WebhookTestResult,
} from '../../models/webhook.model';
import { apiErrorMessage, errorMessage } from '../../utils/error-message';

/**
 * Admin page to connect APICURON and other systems: register endpoints,
 * reveal/rotate signing secrets, send test pings and inspect deliveries.
 */
@Component({
  selector: 'app-webhooks',
  standalone: true,
  imports: [ReactiveFormsModule, DatePipe, NgClass],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './webhooks.component.html',
})
export class WebhooksComponent implements OnInit {
  protected webhookService = inject(WebhookService);
  protected clauseService = inject(ClauseService);
  private fb = inject(FormBuilder);

  readonly eventTypes = WEBHOOK_EVENT_TYPES;
  readonly eventLabels = WEBHOOK_EVENT_LABELS;

  readonly showForm = signal(false);
  readonly saving = signal(false);
  readonly formError = signal<string | null>(null);
  /** Secret shown once after create/rotate. */
  readonly revealed = signal<{ webhookId: string; url: string; secret: string } | null>(null);
  readonly testResults = signal<Record<string, WebhookTestResult | 'running'>>({});
  readonly openDeliveries = signal<string | null>(null);
  readonly deliveries = signal<WebhookDelivery[]>([]);
  readonly deliveriesLoading = signal(false);

  form = this.fb.nonNullable.group({
    url: ['', [Validators.required, Validators.pattern(/^https?:\/\/.+/)]],
    description: [''],
    events: this.fb.nonNullable.control<WebhookEventType[]>([...DEFAULT_WEBHOOK_EVENTS], {
      validators: [Validators.required, Validators.minLength(1)],
    }),
    clauses: this.fb.nonNullable.control<string[]>([]),
  });

  ngOnInit() {
    void this.webhookService.load();
    void this.clauseService.loadClauses();
  }

  toggleInList(control: 'events' | 'clauses', value: string, checked: boolean) {
    const ctrl = this.form.controls[control];
    const current = ctrl.value as string[];
    const next = checked ? [...new Set([...current, value])] : current.filter((v) => v !== value);
    (ctrl as { setValue(v: string[]): void }).setValue(next);
    ctrl.markAsDirty();
  }

  openForm() {
    this.form.reset({
      url: '',
      description: '',
      events: [...DEFAULT_WEBHOOK_EVENTS],
      clauses: [],
    });
    this.formError.set(null);
    this.showForm.set(true);
  }

  async submit() {
    if (this.form.invalid) return;
    this.saving.set(true);
    this.formError.set(null);
    const value = this.form.getRawValue();
    try {
      const created = await this.webhookService.create({
        url: value.url.trim(),
        events: value.events,
        clauses: value.clauses,
        description: value.description.trim() || undefined,
      });
      this.revealed.set({ webhookId: created.id, url: created.url, secret: created.secret });
      this.showForm.set(false);
    } catch (err) {
      const message = apiErrorMessage(err);
      this.formError.set(
        Array.isArray(message) ? message.join(', ') : message || 'Failed to create webhook',
      );
    } finally {
      this.saving.set(false);
    }
  }

  async toggleEnabled(hook: Webhook) {
    await this.webhookService.update(hook.id, { enabled: !hook.enabled });
  }

  async rotate(hook: Webhook) {
    if (
      !confirm(`Rotate the secret for ${hook.url}? The current secret stops working immediately.`)
    ) {
      return;
    }
    const rotated = await this.webhookService.rotateSecret(hook.id);
    this.revealed.set({ webhookId: hook.id, url: hook.url, secret: rotated.secret });
  }

  async test(hook: Webhook) {
    this.testResults.update((r) => ({ ...r, [hook.id]: 'running' }));
    try {
      const result = await this.webhookService.test(hook.id);
      this.testResults.update((r) => ({ ...r, [hook.id]: result }));
    } catch (err) {
      this.testResults.update((r) => ({
        ...r,
        [hook.id]: { ok: false, status: null, error: errorMessage(err, 'Request failed') },
      }));
    }
    if (this.openDeliveries() === hook.id) await this.loadDeliveries(hook.id);
  }

  async remove(hook: Webhook) {
    if (!confirm(`Delete the webhook ${hook.url}? Its delivery log is deleted too.`)) return;
    await this.webhookService.remove(hook.id);
    if (this.revealed()?.webhookId === hook.id) this.revealed.set(null);
  }

  async toggleDeliveries(hook: Webhook) {
    if (this.openDeliveries() === hook.id) {
      this.openDeliveries.set(null);
      return;
    }
    this.openDeliveries.set(hook.id);
    await this.loadDeliveries(hook.id);
  }

  async loadDeliveries(id: string) {
    this.deliveriesLoading.set(true);
    try {
      this.deliveries.set(await this.webhookService.deliveries(id));
    } finally {
      this.deliveriesLoading.set(false);
    }
  }

  async copy(text: string) {
    await navigator.clipboard?.writeText(text);
  }

  testResult(id: string): WebhookTestResult | 'running' | undefined {
    return this.testResults()[id];
  }

  /** Arrow function: also used unbound, e.g. `hook.events.map(labelFor)`. */
  readonly labelFor = (event: string): string =>
    this.eventLabels[event as WebhookEventType] ?? event;
}
