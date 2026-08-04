import 'reflect-metadata';
import { RecordedEvent } from '../events/domain-event';
import { ErrorStrategy } from '../util/error-strategy';

export const PROJECTION_METADATA = Symbol('PROJECTION_METADATA');

export interface ProjectionOptions {
  name: string;
  stream: string;
  errorStrategy?: ErrorStrategy;
}

export interface IProjection<Events extends RecordedEvent = RecordedEvent> {
  handle(event: Events): Promise<void>;
}

export function Projection(options: ProjectionOptions): ClassDecorator {
  return (target: object) => {
    Reflect.defineMetadata(PROJECTION_METADATA, options, target);
  };
}
