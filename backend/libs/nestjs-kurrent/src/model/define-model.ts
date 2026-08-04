import { Injectable } from '@nestjs/common';
import { Decider } from '../decider/decider';
import { EventSourcedRepository } from '../repository/event-sourced-repository';

export function defineModel<
  State,
  Operations extends Record<string, (state: State, ...args: any[]) => any>,
  Reducers extends Record<string, (state: State, event: any) => State>,
>(config: {
  name: string;
  initialState: () => State;
  operations: Operations;
  reducers: Reducers;
}) {
  type Command = {
    [K in keyof Operations]: {
      type: K;
      args: Parameters<Operations[K]> extends [any, ...infer Rest] ? Rest : [];
    };
  }[keyof Operations];

  const decider: Decider<State, Command, any> = {
    initialState: config.initialState,
    evolve: (state, event) => {
      const reducer = config.reducers[event.type as string];
      return reducer ? reducer(state, event) : state;
    },
    decide: (command, state) => {
      const operation = config.operations[command.type as string];
      if (!operation) {
        throw new Error(`Operation ${command.type as string} not found`);
      }
      return operation(state, ...command.args);
    },
  };

  @Injectable()
  class ModelService {
    public static readonly decider = decider;
    constructor(public readonly repository: EventSourcedRepository) {}
  }

  for (const key of Object.keys(config.operations)) {
    (ModelService.prototype as any)[key] = async function (
      id: string,
      ...args: any[]
    ) {
      const streamId = `${config.name}-${id}`;
      const command = { type: key, args };
      await this.repository.loadAndExecuteDecider(
        streamId,
        decider,
        command as any,
      );
    };
  }

  (ModelService.prototype as any).getState = async function (id: string) {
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
      ...args: Parameters<Operations[K]> extends [any, ...infer Rest]
        ? Rest
        : []
    ) => Promise<void>;
  } & { getState: (id: string) => Promise<State> };

  type ModelServiceType = ModelService & ServiceMethods;

  return ModelService as unknown as (new (
    repository: EventSourcedRepository,
  ) => ModelServiceType) & { decider: typeof decider };
}
