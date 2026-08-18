import { Logger, Injectable } from '@nestjs/common';
import {
  Projection,
  IProjection,
  RecordedEvent,
  RecordedEventOf,
  ProjectionInitContext,
} from '@biocomputingup/nestjs-kurrent';
import { InjectDBClient } from '../../database';
import type { DBClient, schema } from '../../database';
import { eq } from 'drizzle-orm';
import {
  clauses,
  userConsentDecisions,
  users,
} from '../../database/schema/schema';
import { ClauseEvents } from '../models/permission.event';
import { ConsentStatus } from 'src/database/types';
import { Transaction } from '@libsql/client';
import { SQLiteAsyncTransaction } from 'drizzle-orm/sqlite-core';
import { DataSource } from 'typeorm';
import { Clause } from 'src/core/entities/clause.entity';
import { ConsentDecision } from 'src/core/entities/clause-to-orcid-user.entity';

@Injectable()
@Projection({
  name: 'SystemPermissionProjection',
  stream: '$ce-permission',
})
export class PermissionProjector implements IProjection {
  private readonly logger = new Logger(PermissionProjector.name);

  constructor(@InjectDBClient() protected dataSource: DataSource) {}
  async init(context: ProjectionInitContext): Promise<void> {
    if (!context.isInitialRun) {
      return;
    }
    await this.dataSource.transaction(async (tx) => {
      await tx.createQueryBuilder().delete().from(Clause);
      await tx.createQueryBuilder().delete().from(ConsentDecision)
    })
    await this.dbClient.transaction(async (tx) => {
      await tx.delete(clauses);
      await tx.delete(userConsentDecisions);
    });
  }

  async userExists(
    tx: SQLiteAsyncTransaction<'async', unknown, typeof schema.relations>,
    orcid_id: string,
  ): Promise<boolean> {
    const response = await (!!tx ? tx : this.dbClient).query.users.findFirst({
      where: {
        orcid_id,
      },
    });
    return !!response;
  }

  async handle(event: RecordedEventOf<ClauseEvents>): Promise<void> {
    if (ClauseEvents.Created.type === event.type) {
      const { identifier, name, description } = event.data;
      await this.dbClient.insert(clauses).values({
        identifier,
        name,
        description,
        is_deleted: false,
        version: event.revision,
      });
      this.logger.log(`Created permission ${identifier}`);
      return;
    }
    if (ClauseEvents.Modified.type === event.type) {
      const { identifier, name, description } = event.data;
      await this.dbClient
        .update(clauses)
        .set({
          name,
          description,
          updatedOn: Date.now(),
          version: event.revision,
        })
        .where(eq(clauses.identifier, identifier));
      this.logger.log(`Modified permission ${identifier}`);
      return;
    }
    if (ClauseEvents.Deleted.type === event.type) {
      const { identifier } = event.data;
      await this.dbClient
        .update(clauses)
        .set({ is_deleted: true, version: event.revision })
        .where(eq(clauses.identifier, identifier));
      this.logger.log(`Deleted permission ${identifier}`);
      return;
    }
    if (ClauseEvents.UserGranted.type == event.type) {
      const { orcidId, timestamp, clause_id } = event.data;
      await this.dbClient.transaction(async (tx) => {
        const userExists = await this.userExists(tx, orcidId);
        if (!userExists) {
          await tx.insert(users).values({
            orcid_id: orcidId,
          });
        }
        await tx.insert(userConsentDecisions).values({
          status: ConsentStatus.Granted,
          timestamp: new Date(timestamp),
          revision: event.revision,
          clause_id: clause_id,
          user_orcidId: orcidId,
        });
      });
    }
    if (ClauseEvents.UserRevoked.type == event.type) {

    }
  }
}
