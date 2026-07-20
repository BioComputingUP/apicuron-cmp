import { AggregateRoot } from '@nestjs/cqrs';
import { DomainEvent, RecordedEvent } from '../events/domain-event';

export abstract class EventSourcedAggregateRoot extends AggregateRoot {
  private _version: bigint = -1n;
  private _uncommittedEvents: DomainEvent[] = [];

  get version(): bigint {
    return this._version;
  }

  set version(value: bigint) {
    this._version = value;
  }

  /**
   * Applies an event to the aggregate.
   * If isNew is true (default when executing commands), it pushes to uncommitted events.
   */
  applyEvent(event: DomainEvent | RecordedEvent, isNew = true): void {
    if ('revision' in event) {
      this._version = event.revision;
    }

    // Invoke state handler method if defined (e.g. onOrcidConsentGranted)
    const handlerName = `on${event.type}`;
    if (typeof (this as any)[handlerName] === 'function') {
      (this as any)[handlerName](event);
    }

    if (isNew) {
      this._uncommittedEvents.push(event as DomainEvent);
      // Also call nestjs/cqrs super.apply if needed
      super.apply(event);
    }
  }

  /**
   * Rehydrates aggregate state from recorded event stream.
   */
  loadFromHistory(events: RecordedEvent[]): void {
    for (const event of events) {
      this.applyEvent(event, false);
    }
  }

  /**
   * Retrieves all uncommitted domain events.
   */
  getUncommittedDomainEvents(): DomainEvent[] {
    return [...this._uncommittedEvents];
  }

  /**
   * Clears uncommitted events after successful persistence.
   */
  commitDomainEvents(): void {
    this._uncommittedEvents = [];
    super.commit();
  }
}
