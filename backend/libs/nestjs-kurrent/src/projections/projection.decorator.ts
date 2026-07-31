import 'reflect-metadata';
import { RecordedEvent } from '../events/domain-event';
import { ErrorStrategy } from '../util/error-strategy';

export const PROJECTION_METADATA = Symbol('PROJECTION_METADATA');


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
