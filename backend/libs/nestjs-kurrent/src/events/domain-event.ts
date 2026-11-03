import {
  JSONEventType,
  JSONType,
  ResolvedEvent,
  jsonEvent,
  EventData,
} from '@kurrent/kurrentdb-client';
import { EventContext } from './event-context';

/**
 * Domain Event representing an event before it is persisted to a stream (To-Be-Appended).
 */
export interface DomainEvent<
  Type extends string = string,
  Data extends JSONType = JSONType,
  Metadata extends JSONType = JSONType,
> {
  type: Type;
  data: Data;
  metadata?: Metadata;
}

/**
 * Recorded Event representing an event read from a KurrentDB stream.
 */
export interface RecordedEvent<
  Type extends string = string,
  Data extends JSONType = JSONType,
  Metadata extends JSONType = JSONType,
> {
  type: Type;
  data: Data;
  metadata?: Metadata;
  /** Unique event id assigned by KurrentDB (stable across reads/replays). */
  id?: string;
  streamId: string;
  revision: bigint;
  position?: bigint;
  created: Date;
}

/**
 * Converts a DomainEvent into KurrentDB's jsonEvent structure, injecting tracing context.
 */
export function toKurrentJsonEvent<
  Type extends string = string,
  Data extends JSONType = JSONType,
  Metadata extends JSONType = JSONType,
>(
  event: DomainEvent<Type, Data, Metadata>,
): EventData<JSONEventType<Type, Data, Metadata>> {
  const metadata: Record<string, unknown> = {
    timestamp: new Date().toISOString(),
  };

  const context = EventContext.current();
  if (context) {
    if (context.correlationId) metadata.correlationId = context.correlationId;
    if (context.causationId) metadata.causationId = context.causationId;
    if (context.userId) metadata.userId = context.userId;
  }

  if (event.metadata && typeof event.metadata === 'object') {
    Object.assign(metadata, event.metadata);
  }

  return jsonEvent({
    type: event.type,
    data: event.data,
    metadata: metadata as Metadata,
  }) as EventData<JSONEventType<Type, Data, Metadata>>;
}

/**
 * Converts a KurrentDB ResolvedEvent into a strongly typed RecordedEvent.
 */
export function toRecordedEvent<
  Type extends string = string,
  Data extends JSONType = JSONType,
  Metadata extends JSONType = JSONType,
>(
  resolvedEvent: ResolvedEvent<JSONEventType<Type, Data, Metadata>>,
): RecordedEvent<Type, Data, Metadata> | null {
  const event = resolvedEvent.event;
  if (!event) {
    return null;
  }

  let createdDate = new Date();
  if (event.created) {
    if (event.created instanceof Date) {
      createdDate = event.created;
    } else if (
      typeof event.created === 'number' ||
      typeof event.created === 'string'
    ) {
      createdDate = new Date(event.created);
    } else if (typeof event.created === 'bigint') {
      createdDate = new Date(Number(event.created / 10000n));
    }
  }

  return {
    type: event.type,
    data: event.data as Data,
    metadata: event.metadata as Metadata,
    id: event.id,
    streamId: event.streamId,
    revision: event.revision,
    position: resolvedEvent.commitPosition,
    created: createdDate,
  };
}

// Utils

/**
 *
 * @param event A DomainEvent (to be appended "new") or RecordedEvent (already recorded, "!new")
 * @returns if the event is a recordedEvent
 */
export function isRecordedEvent(
  event: DomainEvent | RecordedEvent,
): event is RecordedEvent {
  return 'revision' in event;
}
