import { EventSourcedAggregateRoot } from './event-sourced-aggregate-root';
import { DomainEvent, RecordedEvent } from '../events/domain-event';

class TestUserConsentAggregate extends EventSourcedAggregateRoot {
  orcidId = '';
  permissions: string[] = [];

  onConsentGranted(
    event: DomainEvent<
      'ConsentGranted',
      { orcidId: string; permission: string }
    >,
  ) {
    this.orcidId = event.data.orcidId;
    if (!this.permissions.includes(event.data.permission)) {
      this.permissions.push(event.data.permission);
    }
  }

  grantConsent(orcidId: string, permission: string) {
    if (this.permissions.includes(permission)) {
      return;
    }
    this.applyEvent({
      type: 'ConsentGranted',
      data: { orcidId, permission },
    });
  }
}

describe('EventSourcedAggregateRoot', () => {
  it('should track version and rehydrate state from history', () => {
    const aggregate = new TestUserConsentAggregate();
    const history: RecordedEvent[] = [
      {
        type: 'ConsentGranted',
        data: { orcidId: '0000-0001', permission: 'read' },
        streamId: 'usersconsent-0000-0001',
        revision: 0n,
        created: new Date(),
      },
      {
        type: 'ConsentGranted',
        data: { orcidId: '0000-0001', permission: 'write' },
        streamId: 'usersconsent-0000-0001',
        revision: 1n,
        created: new Date(),
      },
    ];

    aggregate.loadFromHistory(history);

    expect(aggregate.version).toBe(1n);
    expect(aggregate.orcidId).toBe('0000-0001');
    expect(aggregate.permissions).toEqual(['read', 'write']);
    expect(aggregate.getUncommittedDomainEvents()).toHaveLength(0);
  });

  it('should track uncommitted events when executing domain commands and clear them on commit', () => {
    const aggregate = new TestUserConsentAggregate();
    aggregate.grantConsent('0000-0001', 'admin');

    expect(aggregate.permissions).toEqual(['admin']);
    const uncommitted = aggregate.getUncommittedDomainEvents();
    expect(uncommitted).toHaveLength(1);
    expect(uncommitted[0]).toEqual({
      type: 'ConsentGranted',
      data: { orcidId: '0000-0001', permission: 'admin' },
    });

    aggregate.commitDomainEvents();
    expect(aggregate.getUncommittedDomainEvents()).toHaveLength(0);
  });
});
