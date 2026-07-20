import 'reflect-metadata';
import { RecordedEvent } from '../events/domain-event';

export const PROJECTION_METADATA = Symbol('PROJECTION_METADATA');

export interface ProjectionOptions {
  name: string;
  stream: string;
}

export interface IProjection {
  handle(event: RecordedEvent): Promise<void>;
}

export function Projection(options: ProjectionOptions): ClassDecorator {
  return (target: object) => {
    Reflect.defineMetadata(PROJECTION_METADATA, options, target);
  };
}
