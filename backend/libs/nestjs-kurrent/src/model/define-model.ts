import { Injectable } from '@nestjs/common';
import { Decider } from '../decider/decider';
import { EventSourcedRepository } from '../repository/event-sourced-repository';

export function defineModel<
  State,
  Operations extends Record<string, (state: State, ...args: any[]) => any>,
  Reducers extends Record<string, (state: State, event: any) => State>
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
    }
  };

  @Injectable()
  class ModelService {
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
        command as any
      );
    };
  }

  type ServiceMethods = {
    [K in keyof Operations]: (
      id: string,
      ...args: Parameters<Operations[K]> extends [any, ...infer Rest] ? Rest : []
    ) => Promise<void>;
  };

  type ModelServiceType = ModelService & ServiceMethods;

  return {
    decider,
    Service: ModelService as unknown as new (
      repository: EventSourcedRepository
    ) => ModelServiceType,
  };
}
