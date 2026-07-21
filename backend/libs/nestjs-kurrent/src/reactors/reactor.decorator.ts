import 'reflect-metadata';
import { RecordedEvent } from '../events/domain-event';
import { ErrorStrategy } from '../projections/projection.decorator';

export const REACTOR_METADATA = Symbol('REACTOR_METADATA');

export interface ReactorOptions {
  name: string;
  stream: string;
  errorStrategy?: ErrorStrategy;
}

export interface IReactor {
  react(event: RecordedEvent): Promise<void>;
}

export function Reactor(options: ReactorOptions): ClassDecorator {
  return (target: object) => {
    Reflect.defineMetadata(REACTOR_METADATA, options, target);
  };
}
