import { Injectable, Logger } from '@nestjs/common';
import {
  AppendStreamState,
  FORWARDS,
  NO_STREAM,
  START,
  StreamNotFoundError,
  WrongExpectedVersionError,
} from '@kurrent/kurrentdb-client';
import { NestjsKurrentService } from '../nestjs-kurrent.service';
import { DomainEvent, RecordedEvent, toKurrentJsonEvent, toRecordedEvent } from '../events/domain-event';
import { Decider } from '../decider/decider';
import { EventSourcedAggregateRoot } from '../aggregate/event-sourced-aggregate-root';

export class ConcurrencyException extends Error {
  constructor(streamId: string, expectedRevision: bigint, cause?: Error) {
    super(`Concurrency conflict on stream '${streamId}'. Expected revision: ${expectedRevision}`);
    this.name = 'ConcurrencyException';
    this.cause = cause;
  }
}

@Injectable()
export class EventSourcedRepository {
  private readonly logger = new Logger(EventSourcedRepository.name);

  constructor(private readonly kurrentService: NestjsKurrentService) {}

  /**
   * Reads recorded events from a KurrentDB stream.
   */
  async readStream(streamId: string): Promise<{ events: RecordedEvent[]; revision: bigint }> {
    const recordedEvents: RecordedEvent[] = [];
    let lastRevision: bigint = -1n;

    try {
      const events = this.kurrentService.client.readStream(streamId, {
        fromRevision: START,
        direction: FORWARDS,
      });

      for await (const resolved of events) {
        const recorded = toRecordedEvent(resolved);
        if (recorded) {
          recordedEvents.push(recorded);
          lastRevision = recorded.revision;
        }
      }
    } catch (error) {
      if (error instanceof StreamNotFoundError) {
        return { events: [], revision: -1n };
      }
      throw error;
    }

    return { events: recordedEvents, revision: lastRevision };
  }

  /**
   * Loads and rehydrates an EventSourcedAggregateRoot from a stream.
   */
  async loadAggregate<T extends EventSourcedAggregateRoot>(
    aggregateType: new () => T,
    streamId: string,
  ): Promise<T> {
    const aggregate = new aggregateType();
    const { events, revision } = await this.readStream(streamId);
    aggregate.loadFromHistory(events);
    aggregate.version = revision;
    return aggregate;
  }

  /**
   * Appends uncommitted events from an aggregate to KurrentDB and commits aggregate state.
   */
  async saveAggregate<T extends EventSourcedAggregateRoot>(
    aggregate: T,
    streamId: string,
  ): Promise<DomainEvent[]> {
    const uncommitted = aggregate.getUncommittedDomainEvents();
    if (uncommitted.length === 0) {
      return [];
    }

    const expectedState: AppendStreamState =
      aggregate.version === -1n ? NO_STREAM : aggregate.version;

    const kurrentEvents = uncommitted.map((e) => toKurrentJsonEvent(e));

    try {
      await this.kurrentService.client.appendToStream(streamId, kurrentEvents, {
        streamState: expectedState,
      });
    } catch (error) {
      if (error instanceof WrongExpectedVersionError) {
        throw new ConcurrencyException(streamId, aggregate.version, error);
      }
      throw error;
    }

    aggregate.commitDomainEvents();
    return uncommitted;
  }

  /**
   * Executes a pure Decider against a stream: loads state, runs decider, appends events with optimistic concurrency.
   */
  async loadAndExecuteDecider<State, Command, Event extends DomainEvent>(
    streamId: string,
    decider: Decider<State, Command, Event>,
    command: Command,
  ): Promise<{ events: Event[]; revision: bigint }> {
    const { events: recordedEvents, revision } = await this.readStream(streamId);

    // Evolve state
    let state = decider.initialState();
    for (const recorded of recordedEvents) {
      state = decider.evolve(state, recorded);
    }

    // Evaluate decision
    const decisionResult = decider.decide(command, state);
    const newEvents = Array.isArray(decisionResult) ? decisionResult : [decisionResult];

    if (newEvents.length === 0) {
      return { events: [], revision };
    }

    const expectedState: AppendStreamState = revision === -1n ? NO_STREAM : revision;
    const kurrentEvents = newEvents.map((e) => toKurrentJsonEvent(e));

    try {
      await this.kurrentService.client.appendToStream(streamId, kurrentEvents, {
        streamState: expectedState,
      });
    } catch (error) {
      if (error instanceof WrongExpectedVersionError) {
        throw new ConcurrencyException(streamId, revision, error);
      }
      throw error;
    }

    return { events: newEvents, revision };
  }
}
