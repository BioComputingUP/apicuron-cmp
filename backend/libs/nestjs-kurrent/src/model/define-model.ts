import { Injectable } from '@nestjs/common';
import { Decider } from '../decider/decider';
import { DomainEvent } from '../events/domain-event';
import { EventSourcedRepository } from '../repository/event-sourced-repository';

export function defineModel<
  State,
  Operations extends Record<
    string,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- operation arguments are user-defined and inferred per key
    (state: State, ...args: any[]) => DomainEvent | DomainEvent[]
  >,
  Reducers extends Record<
    string,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- each reducer narrows the event to its own type
    (state: State, event: any) => State
  >,
>(config: {
  name: string;
  initialState: () => State;
  operations: Operations;
  reducers: Reducers;
}) {
  type Command = {
    [K in keyof Operations]: {
      type: K;
      args: Parameters<Operations[K]> extends [unknown, ...infer Rest]
        ? Rest
        : [];
    };
  }[keyof Operations];

  const decider: Decider<State, Command, DomainEvent> = {
    initialState: config.initialState,
    evolve: (state, event) => {
      const reducer = config.reducers[event.type];
      return reducer ? reducer(state, event) : state;
    },
    decide: (command, state) => {
      const operation = config.operations[command.type as string];
      if (!operation) {
        throw new Error(`Operation ${command.type as string} not found`);
      }
      return operation(state, ...(command.args as unknown[]));
    },
  };

  @Injectable()
  class ModelService {
    public static readonly decider = decider;
    constructor(public readonly repository: EventSourcedRepository) {}
  }

  // Generated methods are attached to the prototype; their public types are
  // declared by `ServiceMethods` below.
  const proto = ModelService.prototype as unknown as Record<string, unknown>;

  for (const key of Object.keys(config.operations)) {
    proto[key] = async function (
      this: ModelService,
      id: string,
      ...args: unknown[]
    ): Promise<void> {
      const streamId = `${config.name}-${id}`;
      const command = { type: key, args } as unknown as Command;
      await this.repository.loadAndExecuteDecider(streamId, decider, command);
    };
  }

  proto.getState = async function (
    this: ModelService,
    id: string,
  ): Promise<State> {
    const streamId = `${config.name}-${id}`;
    const { events } = await this.repository.readStream(streamId);
    let state = config.initialState();
    for (const event of events) {
      state = decider.evolve(state, event);
    }
    return state;
  };

  type ServiceMethods = {
    [K in keyof Operations]: (
      id: string,
      ...args: Parameters<Operations[K]> extends [unknown, ...infer Rest]
        ? Rest
        : []
    ) => Promise<void>;
  } & { getState: (id: string) => Promise<State> };

  type ModelServiceType = ModelService & ServiceMethods;

  return ModelService as unknown as (new (
    repository: EventSourcedRepository,
  ) => ModelServiceType) & { decider: typeof decider };
}
