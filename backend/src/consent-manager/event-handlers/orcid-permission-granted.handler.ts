import {
    IProjection,
    Projection,
    RecordedEventOf
} from '@biocomputingup/nestjs-kurrent';
import { Injectable, Logger } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import type { DBClient } from '../../database';
import { InjectDBClient } from '../../database';
import {
    permissions,
    userConsents
} from '../../database/schema/schema';
import {
    PermissionModifiedEvent,
    UserGrantedConsentEvent,
    UserRevokedConsentEvent,
} from '../../permission-manager/models/permission.event';

@Injectable()
@Projection({
  name: 'OrcidPermissionGrantedProjection',
  stream: '$ce-permission',
})
export class OrcidPermissionGrantedHandler implements IProjection {
  private readonly logger = new Logger(OrcidPermissionGrantedHandler.name);

  constructor(@InjectDBClient() protected dbClient: DBClient) {}

  async handle(
    event: RecordedEventOf<
      | typeof PermissionModifiedEvent
      | typeof UserRevokedConsentEvent
      | typeof UserGrantedConsentEvent
    >,
  ): Promise<void> {
    const permissionId = event.streamId.replace('permission-', '');

    if (event.type === PermissionModifiedEvent.type) {
      this.logger.log(
        `Permission ${permissionId} modified, discarding all related consents.`,
      );
      await this.dbClient
        .delete(permissions)
        .where(eq(permissions.identifier, permissionId));
      return;
    }

    if (event.type === UserRevokedConsentEvent.type) {
      const { orcidId } = event.data as any;
      this.logger.log(
        `Projecting Revoke for orcidId: ${orcidId}, permission: ${permissionId}`,
      );
      const foundUser = await this.dbClient.query.userConsents.findFirst({
        where: (fields) => eq(fields.user_orcidId, orcidId),
      });
      if (foundUser) {
        await this.dbClient
          .delete(permissions)
          .where(
            and(
              eq(permissions.identifier, permissionId),
              eq(permissions.user_id, foundUser.id),
            ),
          );
      }
      return;
    }

    if (event.type === UserGrantedConsentEvent.type) {
      const { orcidId, timestamp } = event.data as any;

      this.logger.log(
        `Projecting UserGrantedConsentEvent for orcidId: ${orcidId}, permission: ${permissionId}, revision: ${event.revision}`,
      );

      const systemPermission =
        await this.dbClient.query.systemPermissions.findFirst({
          where: (fields) => eq(fields.identifier, permissionId),
        });

      if (!systemPermission) {
        this.logger.error(
          `Permission ${permissionId} not found in systemPermissions`,
        );
        return;
      }

      const foundUser = await this.dbClient.query.userConsents
        .findFirst({
          where: (fields) => eq(fields.user_orcidId, orcidId),
          with: {
            permissions: true,
          },
        })
        .catch((err) => {
          this.logger.error('Error querying userConsents table:', err);
          throw err;
        });

      if (!foundUser) {
        await this.createNewUserConsent(
          orcidId,
          {
            identifier: systemPermission.identifier,
            name: systemPermission.name,
            description: systemPermission.description,
          },
          new Date(timestamp),
          event.revision,
        );
        return;
      }

      const alreadyHasPermission = foundUser.permissions.some(
        (p) => p.identifier === permissionId,
      );
      if (alreadyHasPermission) {
        this.logger.warn(
          `User ${orcidId} already has permission ${permissionId}`,
        );
        return;
      }

      await this.assignPermissionToUser(foundUser.id, {
        identifier: systemPermission.identifier,
        name: systemPermission.name,
        description: systemPermission.description,
      });
    }
  }

  async assignPermissionToUser(userId: number, permission: any) {
    await this.dbClient.insert(permissions).values({
      identifier: permission.identifier,
      name: permission.name,
      description: permission.description,
      user_id: userId,
    });
    this.logger.log(
      `Assigned permission ${permission.name} to user with ID ${userId}`,
    );
  }

  async createNewUserConsent(
    orcidId: string,
    permission: any,
    timestamp: Date,
    revision: bigint,
  ) {
    const newUser: typeof userConsents.$inferInsert = {
      user_orcidId: orcidId,
      revision: Number(revision),
      last_update: new Date(timestamp),
      first_declared: new Date(timestamp),
    };

    await this.dbClient.transaction(async (tx) => {
      const userResult = await tx
        .insert(userConsents)
        .values(newUser)
        .returning()
        .catch((err) => {
          this.logger.error('Error inserting into userConsents table:', err);
          throw err;
        });

      const userId = userResult[0].id;

      const permInsert: typeof permissions.$inferInsert = {
        identifier: permission.identifier,
        name: permission.name,
        description: permission.description,
        user_id: userId,
      };

      await tx.insert(permissions).values(permInsert);
    });

    this.logger.log('New user consent record projected successfully.');
  }
}
