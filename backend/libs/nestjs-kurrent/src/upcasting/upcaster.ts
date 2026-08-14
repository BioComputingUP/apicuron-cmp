import { JSONType } from '@kurrent/kurrentdb-client';
import { RecordedEvent } from '../events/domain-event';

export const UpcasterChainToken = Symbol('UpcasterChainToken');


export interface Upcaster<
  OldType extends string = string,
  NewType extends string = string,
  OldData extends JSONType = JSONType,
  NewData extends JSONType = JSONType,
> {
  eventType: OldType;
  upcast: (
    event: RecordedEvent<OldType, OldData>,
  ) => RecordedEvent<NewType, NewData>;
}

export class UpcasterChain {
  private upcasters = new Map<string, Upcaster[]>();

  register<
    OldType extends string,
    NewType extends string,
    OldData extends JSONType,
    NewData extends JSONType,
  >(upcaster: Upcaster<OldType, NewType, OldData, NewData>): this {
    const list = this.upcasters.get(upcaster.eventType) ?? [];
    list.push(upcaster as unknown as Upcaster);
    this.upcasters.set(upcaster.eventType, list);
    return this;
  }

  upcast(event: RecordedEvent): RecordedEvent {
    let currentEvent = event;
    const chain = this.upcasters.get(currentEvent.type);

    if (chain) {
      for (const upcaster of chain) {
        currentEvent = upcaster.upcast(currentEvent);
      }
    }

    return currentEvent;
  }
}
