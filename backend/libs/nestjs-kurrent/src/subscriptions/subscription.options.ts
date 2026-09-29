import { RecordedEvent } from '../events/domain-event';

export const DeadLetterHandlerToken = Symbol('DeadLetterHandlerToken');
export const SubscriptionManagerOptionsToken = Symbol(
  'SubscriptionManagerOptionsToken',
);

export interface DeadLetterHandler {
  onDeadLetter(
    event: RecordedEvent,
    error: Error,
    handlerName: string,
  ): Promise<void>;
}

export interface SubscriptionManagerOptions {
  checkpointBatchSize?: number;
  enabled?: boolean;
}
