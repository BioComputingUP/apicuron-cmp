import type { RecordedEvent } from '@biocomputingup/nestjs-kurrent';
import { ConsentStatus } from '../database/types';

export const WebhookEventTypes = {
  UserGrantedConsent: 'UserGrantedConsent',
  UserRevokedConsent: 'UserRevokedConsent',
  ClauseCreated: 'ClauseCreated',
  ClauseModified: 'ClauseModified',
  ClauseDeleted: 'ClauseDeleted',
} as const;
export type WebhookEventType =
  (typeof WebhookEventTypes)[keyof typeof WebhookEventTypes];

export const ALL_WEBHOOK_EVENT_TYPES = Object.values(WebhookEventTypes);
export const DEFAULT_WEBHOOK_EVENT_TYPES: WebhookEventType[] = [
  WebhookEventTypes.UserGrantedConsent,
  WebhookEventTypes.UserRevokedConsent,
];

/** Test event sent by POST /webhooks/:id/test. Not subscribable. */
export const PING_EVENT_TYPE = 'ping';

export type WebhookPayload = {
  id: string;
  type: WebhookEventType | typeof PING_EVENT_TYPE;
  occurredAt: string;
  data: Record<string, unknown>;
};

export type MappedWebhookEvent = {
  payload: WebhookPayload;
  clauseIdentifier: string | null;
};

type AnyData = Record<string, unknown>;

const asString = (v: unknown): string | undefined =>
  typeof v === 'string' ? v : undefined;

function isoFrom(timestamp: unknown, fallback: Date): string {
  if (typeof timestamp === 'number' && Number.isFinite(timestamp)) {
    return new Date(timestamp).toISOString();
  }
  return fallback.toISOString();
}

/**
 * Maps a domain event from the `clause` category to the public webhook payload.
 * Returns null for events that are not exposed through webhooks.
 */
export function toWebhookEvent(
  event: RecordedEvent,
): MappedWebhookEvent | null {
  const data = (event.data ?? {}) as AnyData;
  const id = event.id ?? `${event.streamId}@${event.revision.toString()}`;
  const created = event.created ?? new Date();

  switch (event.type) {
    case WebhookEventTypes.UserGrantedConsent:
    case WebhookEventTypes.UserRevokedConsent: {
      const clauseIdentifier = asString(data.clause_id) ?? null;
      return {
        clauseIdentifier,
        payload: {
          id,
          type: event.type,
          occurredAt: isoFrom(data.timestamp, created),
          data: {
            orcid: asString(data.orcidId),
            clauseIdentifier,
            status:
              event.type === WebhookEventTypes.UserGrantedConsent
                ? ConsentStatus.Granted
                : ConsentStatus.Revoked,
          },
        },
      };
    }
    case WebhookEventTypes.ClauseCreated:
    case WebhookEventTypes.ClauseModified:
    case WebhookEventTypes.ClauseDeleted: {
      const clauseIdentifier = asString(data.identifier) ?? null;
      const payloadData: AnyData = { clauseIdentifier };
      if (event.type !== WebhookEventTypes.ClauseDeleted) {
        if (data.name !== undefined) payloadData.name = data.name;
        if (data.description !== undefined) {
          payloadData.description = data.description;
        }
      }
      return {
        clauseIdentifier,
        payload: {
          id,
          type: event.type,
          occurredAt: isoFrom(data.onTimestamp, created),
          data: payloadData,
        },
      };
    }
    default:
      return null;
  }
}
