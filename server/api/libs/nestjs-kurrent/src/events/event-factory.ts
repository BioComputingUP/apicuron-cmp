import { JSONType } from '@kurrent/kurrentdb-client';
import { DomainEvent, RecordedEvent } from './domain-event';

export interface EventDefinition<
  Type extends string = string,
  Data extends JSONType = JSONType,
  Metadata extends JSONType = JSONType,
> {
  type: Type;
  create: (
    data: Data,
    metadata?: Metadata,
  ) => DomainEvent<Type, Data, Metadata>;
  is: (
    event: DomainEvent | RecordedEvent,
  ) => event is DomainEvent<Type, Data, Metadata>;
  isRecorded: (
    event: DomainEvent | RecordedEvent,
  ) => event is RecordedEvent<Type, Data, Metadata>;
}

/**
 * Creates a strongly typed event definition and factory function.
 */
export function defineEvent<
  Type extends string,
  Data extends JSONType = JSONType,
  Metadata extends JSONType = JSONType,
>(type: Type): EventDefinition<Type, Data, Metadata> {
  return {
    type,
    create: (
      data: Data,
      metadata?: Metadata,
    ): DomainEvent<Type, Data, Metadata> => ({
      type,
      data,
      metadata,
    }),
    is: (
      event: DomainEvent | RecordedEvent,
    ): event is DomainEvent<Type, Data, Metadata> => event.type === type,
    isRecorded: (
      event: DomainEvent | RecordedEvent,
    ): event is RecordedEvent<Type, Data, Metadata> =>
      event.type === type && 'revision' in event && 'streamId' in event,
  };
}

/**
 * Utility type to extract the DomainEvent type from an EventDefinition.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- wildcard: EventDefinition is invariant in its parameters
export type DomainEventOf<T extends EventDefinition<any, any, any>> =
  T extends EventDefinition<infer Type, infer Data, infer Metadata>
    ? DomainEvent<Type, Data, Metadata>
    : never;

/**
 * Utility type to extract the RecordedEvent type from an EventDefinition.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- wildcard: EventDefinition is invariant in its parameters
export type RecordedEventOf<T extends EventDefinition<any, any, any>> =
  T extends EventDefinition<infer Type, infer Data, infer Metadata>
    ? RecordedEvent<Type, Data, Metadata>
    : never;
