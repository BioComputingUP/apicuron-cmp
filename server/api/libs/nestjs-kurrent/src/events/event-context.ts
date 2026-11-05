import { AsyncLocalStorage } from 'async_hooks';

export interface IEventTracingContext {
  correlationId?: string;
  causationId?: string;
  userId?: string;
}

const tracingStorage = new AsyncLocalStorage<IEventTracingContext>();

export class EventContext {
  /**
   * Runs a synchronous or asynchronous function within a tracing context.
   */
  static run<R>(context: IEventTracingContext, fn: () => R): R {
    return tracingStorage.run(context, fn);
  }

  /**
   * Retrieves the current active tracing context.
   */
  static current(): IEventTracingContext | undefined {
    return tracingStorage.getStore();
  }
}
