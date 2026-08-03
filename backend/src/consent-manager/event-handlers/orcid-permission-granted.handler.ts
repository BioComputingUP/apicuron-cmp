import { Logger, Injectable } from '@nestjs/common';
import {
  Projection,
  IProjection,
  RecordedEvent,
} from '@biocomputingup/nestjs-kurrent';
import { InjectDBClient } from '../../database';
import type { DBClient } from '../../database';
import { eq, and } from 'drizzle-orm';
import { permissions, userConsents } from '../../database/schema/schema';
import { OrcidPermissionGrantedType, Permission } from '../events';
import { OrcidPermissionRevokedType } from '../user-consent.decider';

@Injectable()
@Projection({
  name: 'OrcidPermissionGrantedProjection',
  stream: '$ce-usersconsent',
})
export class OrcidPermissionGrantedHandler implements IProjection {
  private readonly logger = new Logger(OrcidPermissionGrantedHandler.name);

  constructor(@InjectDBClient() protected dbClient: DBClient) {}

  async handle(event: RecordedEvent): Promise<void> {
    if (event.type !== OrcidPermissionGrantedType && event.type !== OrcidPermissionRevokedType) {
      return;
    }

    if (event.type === OrcidPermissionRevokedType) {
      const { orcidId, permissionIdentifier } = event.data as any;
      this.logger.log(`Projecting Revoke for orcidId: ${orcidId}, permission: ${permissionIdentifier}`);
      const foundUser = await this.dbClient.query.userConsents.findFirst({
        where: (fields) => eq(fields.user_orcidId, orcidId)
      });
      if (foundUser) {
        await this.dbClient.delete(permissions).where(
          and(
            eq(permissions.identifier, permissionIdentifier),
            eq(permissions.user_id, foundUser.id)
          )
        );
      }
      return;
    }

    const { orcidId, permission, timestamp } = event.data as {
      orcidId: string;
      permission: Permission;
      timestamp: Date;
    };

    this.logger.log(
      `Projecting OrcidPermissionGrantedEvent for orcidId: ${orcidId}, permission: ${permission?.name}, revision: ${event.revision}`,
    );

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
        permission,
        timestamp,
        event.revision,
      );
      return;
    }

    if (foundUser.revision >= Number(event.revision)) {
      this.logger.warn(
        `Event revision ${event.revision} already processed (stored: ${foundUser.revision})`,
      );
      return;
    }

    await this.assignPermissionToUser(foundUser.id, permission);
  }

  async assignPermissionToUser(userId: number, permission: Permission) {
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
    permission: Permission,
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
