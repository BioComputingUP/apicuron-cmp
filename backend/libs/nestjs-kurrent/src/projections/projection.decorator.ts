import 'reflect-metadata';
import { RecordedEvent } from '../events/domain-event';

export const PROJECTION_METADATA = Symbol('PROJECTION_METADATA');

/**
 * Error handling strategies for projection and reactor event processing failures.
 *
 * @see {@link https://docs.kurrent.io/clients/node/v1.0/subscriptions.html | KurrentDB Subscription Handling Patterns}
 * @see {@link https://github.com/event-driven-io/emmett| Emmet Event Sourcing Framework}
 *
 * Strategy Reasoning:
 * - `'retry'` (Default): Retains the checkpoint without advancing position. On service restart or stream reconnection,
 *   the event is re-processed. Guarantees At-Least-Once processing for transient failures (e.g. DB connection drop or lock timeout).
 *
 * - `'skip'`: Advances the checkpoint past the failed event. Prevents a single unprocessable ("poison pill") event
 *   from permanently blocking the catch-up subscription pipeline. Best for non-critical projections that tolerate gaps.
 *
 * - `'dead-letter'`: Forwards unprocessable events to a Dead Letter Queue (DLQ) or error log and advances the checkpoint,
 *   allowing the subscription pipeline to proceed while isolating faulty events for manual inspection or offline re-ingestion.
 */
export type ErrorStrategy = 'retry' | 'skip' | 'dead-letter';

export interface ProjectionOptions {
  name: string;
  stream: string;
  errorStrategy?: ErrorStrategy;
}

export interface IProjection {
  handle(event: RecordedEvent): Promise<void>;
}

export function Projection(options: ProjectionOptions): ClassDecorator {
  return (target: object) => {
    Reflect.defineMetadata(PROJECTION_METADATA, options, target);
  };
}
