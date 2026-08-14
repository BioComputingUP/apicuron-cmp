import { Logger, Injectable } from '@nestjs/common';
import {
  Projection,
  IProjection,
  RecordedEvent,
  RecordedEventOf,
} from '@biocomputingup/nestjs-kurrent';
import { InjectDBClient } from '../../database';
import type { DBClient } from '../../database';
import { eq } from 'drizzle-orm';
import { systemPermissions } from '../../database/schema/schema';
import {
  PermissionCreatedEvent,
  PermissionModifiedEvent,
  PermissionDeletedEvent,
} from '../models/permission.event';

@Injectable()
@Projection({
  name: 'SystemPermissionProjection',
  stream: '$ce-permission',
})
export class PermissionProjector implements IProjection {
  private readonly logger = new Logger(PermissionProjector.name);

  constructor(@InjectDBClient() protected dbClient: DBClient) {}

  async handle(
    event: RecordedEventOf<
      | typeof PermissionCreatedEvent
      | typeof PermissionModifiedEvent
      | typeof PermissionDeletedEvent
    >,
  ): Promise<void> {
    if (PermissionCreatedEvent.type === event.type) {
      const { identifier, name, description } = event.data;
      await this.dbClient.insert(systemPermissions).values({
        identifier,
        name,
        description,
        is_deleted: false,
        version: event.revision,
      });
      this.logger.log(`Created permission ${identifier}`);
    } else if (PermissionModifiedEvent.type === event.type) {
      const { identifier, name, description } = event.data;
      await this.dbClient
        .update(systemPermissions)
        .set({ name, description, updatedOn: Date.now(), version: event.revision })
        .where(eq(systemPermissions.identifier, identifier));
      this.logger.log(`Modified permission ${identifier}`);
    } else if (PermissionDeletedEvent.type === event.type) {
      const { identifier } = event.data;
      await this.dbClient
        .update(systemPermissions)
        .set({ is_deleted: true, version: event.revision })
        .where(eq(systemPermissions.identifier, identifier));
      this.logger.log(`Deleted permission ${identifier}`);
    }
  }
}
