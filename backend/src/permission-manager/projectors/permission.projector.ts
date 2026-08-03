import { Logger, Injectable } from '@nestjs/common';
import {
  Projection,
  IProjection,
  RecordedEvent,
} from '@biocomputingup/nestjs-kurrent';
import { InjectDBClient } from '../../database';
import type { DBClient } from '../../database';
import { eq } from 'drizzle-orm';
import { systemPermissions } from '../../database/schema/schema';
import {
  PermissionCreatedEvent,
  PermissionModifiedEvent,
  PermissionDeletedEvent,
} from '../models/permission.model';

@Injectable()
@Projection({
  name: 'SystemPermissionProjection',
  stream: '$ce-permission',
})
export class PermissionProjector implements IProjection {
  private readonly logger = new Logger(PermissionProjector.name);

  constructor(@InjectDBClient() protected dbClient: DBClient) {}

  async handle(event: RecordedEvent): Promise<void> {
    if (PermissionCreatedEvent.type === event.type) {
      const { identifier, name, description } = event.data as any;
      await this.dbClient.insert(systemPermissions).values({
        identifier,
        name,
        description,
        is_deleted: false,
      });
      this.logger.log(`Created permission ${identifier}`);
    } else if (PermissionModifiedEvent.type === event.type) {
      const { identifier, name, description } = event.data as any;
      await this.dbClient
        .update(systemPermissions)
        .set({ name, description })
        .where(eq(systemPermissions.identifier, identifier));
      this.logger.log(`Modified permission ${identifier}`);
    } else if (PermissionDeletedEvent.type === event.type) {
      const { identifier } = event.data as any;
      await this.dbClient
        .update(systemPermissions)
        .set({ is_deleted: true })
        .where(eq(systemPermissions.identifier, identifier));
      this.logger.log(`Deleted permission ${identifier}`);
    }
  }
}
