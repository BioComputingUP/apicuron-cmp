export const WEBHOOK_EVENT_TYPES = [
  'UserGrantedConsent',
  'UserRevokedConsent',
  'ClauseCreated',
  'ClauseModified',
  'ClauseDeleted',
] as const;
export type WebhookEventType = (typeof WEBHOOK_EVENT_TYPES)[number];

export const DEFAULT_WEBHOOK_EVENTS: WebhookEventType[] = [
  'UserGrantedConsent',
  'UserRevokedConsent',
];

export const WEBHOOK_EVENT_LABELS: Record<WebhookEventType, string> = {
  UserGrantedConsent: 'Consent granted',
  UserRevokedConsent: 'Consent revoked',
  ClauseCreated: 'Clause created',
  ClauseModified: 'Clause modified',
  ClauseDeleted: 'Clause deleted',
};

export interface Webhook {
  id: string;
  url: string;
  events: WebhookEventType[];
  clauses: string[] | null;
  description: string | null;
  enabled: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface WebhookWithSecret extends Webhook {
  secret: string;
}

export interface WebhookInput {
  url: string;
  events: WebhookEventType[];
  clauses?: string[];
  description?: string;
  enabled?: boolean;
}

export interface WebhookDelivery {
  id: string;
  eventId: string;
  eventType: string;
  status: 'pending' | 'succeeded' | 'failed';
  attempts: number;
  nextAttemptAt: string | null;
  lastAttemptAt: string | null;
  responseStatus: number | null;
  lastError: string | null;
  createdAt: string;
}

export interface WebhookTestResult {
  ok: boolean;
  status: number | null;
  error: string | null;
}
