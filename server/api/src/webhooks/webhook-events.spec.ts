import type { RecordedEvent } from '@biocomputingup/nestjs-kurrent';
import { toWebhookEvent } from './webhook-events';

const recorded = (
  type: string,
  data: Record<string, unknown>,
  id = 'evt-1',
): RecordedEvent =>
  ({
    id,
    type,
    data,
    streamId: 'clause-share',
    revision: 3n,
    created: new Date('2026-01-01T00:00:00Z'),
  }) as unknown as RecordedEvent;

describe('toWebhookEvent', () => {
  it('maps a grant to the public payload', () => {
    const mapped = toWebhookEvent(
      recorded('UserGrantedConsent', {
        orcidId: '0000-0002-1825-0097',
        clause_id: 'share',
        timestamp: Date.UTC(2026, 10, 3, 10, 15),
        clauseHash: 'sha256:abc',
      }),
    );
    expect(mapped).toEqual({
      clauseIdentifier: 'share',
      payload: {
        id: 'evt-1',
        type: 'UserGrantedConsent',
        occurredAt: '2026-11-03T10:15:00.000Z',
        data: {
          orcid: '0000-0002-1825-0097',
          clauseIdentifier: 'share',
          status: 1,
        },
      },
    });
  });

  it('maps a revoke with status 0', () => {
    const mapped = toWebhookEvent(
      recorded('UserRevokedConsent', {
        orcidId: '0000-0002-1825-0097',
        clause_id: 'share',
        timestamp: 0,
      }),
    );
    expect(mapped?.payload.data.status).toBe(0);
  });

  it('maps clause events without leaking admin ids', () => {
    const mapped = toWebhookEvent(
      recorded('ClauseCreated', {
        identifier: 'share',
        name: 'Share',
        description: 'desc',
        adminId: 1,
        onTimestamp: 1000,
      }),
    );
    expect(mapped?.payload.data).toEqual({
      clauseIdentifier: 'share',
      name: 'Share',
      description: 'desc',
    });
    expect(mapped?.payload.occurredAt).toBe(new Date(1000).toISOString());
  });

  it('ignores unknown events', () => {
    expect(toWebhookEvent(recorded('SomethingElse', {}))).toBeNull();
  });

  it('falls back to stream@revision when the event id is missing', () => {
    const event = recorded('ClauseDeleted', { identifier: 'share' });
    delete (event as { id?: string }).id;
    expect(toWebhookEvent(event)?.payload.id).toBe('clause-share@3');
  });
});
