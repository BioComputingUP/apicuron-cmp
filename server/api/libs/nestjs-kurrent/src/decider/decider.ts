import { DomainEvent, RecordedEvent } from '../events/domain-event';

/**
 * Pure Decider interface.
 * Decoupled from framework, infrastructure, and databases.
 */
export interface Decider<
  State,
  Command,
  Event extends DomainEvent,
  Recorded extends RecordedEvent = RecordedEvent,
> {
  initialState: () => State;
  evolve: (state: State, event: Event | Recorded) => State;
  decide: (command: Command, state: State) => Event | Event[];
}

/* eslint-disable @typescript-eslint/no-explicit-any --
 * Wildcards in conditional types: Decider is invariant in its type parameters
 * (they appear in parameter and return positions), so `unknown`/`never` would
 * not match concrete deciders. */
export type StateOf<D> = D extends Decider<infer S, any, any, any> ? S : never;
export type CommandOf<D> =
  D extends Decider<any, infer C, any, any> ? C : never;
export type EventOf<D> = D extends Decider<any, any, infer E, any> ? E : never;
/* eslint-enable @typescript-eslint/no-explicit-any */
