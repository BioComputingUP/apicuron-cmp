import { AggregateRoot } from '@nestjs/cqrs';
import {
  DomainEvent,
  isRecordedEvent,
  RecordedEvent,
} from '../events/domain-event';

export abstract class EventSourcedAggregateRoot extends AggregateRoot {
  private _version: bigint = -1n;

  get version(): bigint {
    return this._version;
  }

  set version(value: bigint) {
    this._version = value;
  }

  /**
   * Overrides @nestjs/cqrs getEventName to support plain DomainEvents with a .type property
   * as well as class-based event instances.
   */
  protected override getEventName(event: unknown): string {
    const name = super.getEventName(event);

    // If base @nestjs/cqrs identified a POJO (constructor name === 'Object'),
    // extract its domain event .type property.
    if (
      name === 'Object' &&
      typeof (event as Record<string, unknown>)?.type === 'string'
    ) {
      return (event as { type: string }).type;
    }

    // Otherwise, return the class constructor name
    return name;
  }

  /**
   * Applies an event to the aggregate.
   * Updates version if revision is present and delegates to super.apply() to handle state mutation
   * (invoking on<Type> method) and uncommitted event tracking.
   */
  applyEvent(event: DomainEvent | RecordedEvent, isNew = true): void {
    if (isRecordedEvent(event)) {
      this._version = event.revision;
    }

    // super.apply calls handler (on<Type>) and handles uncommitted event tracking:
    // isFromHistory = !isNew
    super.apply(event, !isNew);
  }

  /**
   * Rehydrates aggregate state from recorded event stream history.
   */
  override loadFromHistory(events: RecordedEvent[]): void {
    for (const event of events) {
      this.applyEvent(event, false);
    }
  }

  /**
   * Retrieves all uncommitted domain events.
   */
  getUncommittedDomainEvents(): DomainEvent[] {
    return this.getUncommittedEvents() as DomainEvent[];
  }

  /**
   * Clears uncommitted events after successful persistence and triggers NestJS CQRS event publishing.
   */
  commitDomainEvents(): void {
    super.commit();
  }
}
