import 'reflect-metadata';
import { RecordedEvent } from '../events/domain-event';
import { ErrorStrategy } from '../util/error-strategy';

export const REACTOR_METADATA = Symbol('REACTOR_METADATA');

export interface ReactorOptions {
  name: string;
  stream: string;
  errorStrategy?: ErrorStrategy;
  startFrom?: 'now' | 'checkpoint';
}

export interface ReactorHandlerContext {
  streamName: string;
  position: bigint;
  isReplaying: boolean;
}

export interface IReactor<Events extends RecordedEvent = RecordedEvent> {
  react(event: Events, context: ReactorHandlerContext): Promise<void>;
}

export function Reactor(options: ReactorOptions): ClassDecorator {
  return (target: object) => {
    Reflect.defineMetadata(REACTOR_METADATA, options, target);
  };
}
