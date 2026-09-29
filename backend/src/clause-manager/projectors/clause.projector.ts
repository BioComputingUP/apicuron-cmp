import {
  IProjection,
  Projection,
  ProjectionInitContext,
  RecordedEventOf,
} from '@biocomputingup/nestjs-kurrent';
import { Injectable, Logger } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import { SQLiteAsyncTransaction } from 'drizzle-orm/sqlite-core';
import { ConsentStatus } from '../../database/types';
import type { DBClient, schema } from '../../database';
import { InjectDBClient } from '../../database';
import {
  clauses,
  userConsentDecisions,
  users,
} from '../../database/schema/schema';
import { ClauseEvents } from '../models/clause.event';

@Injectable()
@Projection({
  name: 'ClauseProjection',
  stream: '$ce-clause',
})
export class ClauseProjector implements IProjection {
  private readonly logger = new Logger(ClauseProjector.name);

  constructor(@InjectDBClient() protected dbClient: DBClient) {}
  async init(context: ProjectionInitContext): Promise<void> {
    if (!context.isInitialRun) {
      return;
    }

    this.logger.verbose(`Flushing clauses and consent decisions`);
    await this.dbClient.transaction(async (tx) => {
      await tx.delete(userConsentDecisions);
      await tx.delete(clauses);
    });
  }

  async userExists(
    tx: SQLiteAsyncTransaction<'async', unknown, typeof schema.relations>,
    orcid_id: string,
  ): Promise<boolean> {
    const response = await (tx ? tx : this.dbClient).query.users.findFirst({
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
      this.logger.log(`Created clause ${identifier}`);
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
      this.logger.log(`Modified clause ${identifier}`);
      return;
    }
    if (ClauseEvents.Deleted.type === event.type) {
      const { identifier } = event.data;
      await this.dbClient
        .update(clauses)
        .set({ is_deleted: true, version: event.revision })
        .where(eq(clauses.identifier, identifier));
      this.logger.log(`Deleted clause ${identifier}`);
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
        const result = await tx.query.userConsentDecisions.findFirst({
          where: {
            clause_id: clause_id,
            user_orcidId: orcidId,
          },
        });
        if (!result) {
          await tx.insert(userConsentDecisions).values({
            status: ConsentStatus.Granted,
            timestamp: new Date(timestamp),
            revision: event.revision,
            clause_id: clause_id,
            user_orcidId: orcidId,
          });
          return;
        }
        await tx
          .update(userConsentDecisions)
          .set({
            status: ConsentStatus.Granted,
            timestamp: new Date(timestamp),
            revision: event.revision,
          })
          .where(
            and(
              eq(userConsentDecisions.clause_id, clause_id),
              eq(userConsentDecisions.user_orcidId, orcidId),
            ),
          );
      });
    }
    if (ClauseEvents.UserRevoked.type == event.type) {
      const { orcidId, timestamp, clause_id } = event.data;
      await this.dbClient.transaction(async (tx) => {
        const userExists = await this.userExists(tx, orcidId);
        if (!userExists) {
          await tx.insert(users).values({
            orcid_id: orcidId,
          });
        }
        const result = await tx.query.userConsentDecisions.findFirst({
          where: {
            clause_id: clause_id,
            user_orcidId: orcidId,
          },
        });
        if (!result) {
          await tx.insert(userConsentDecisions).values({
            status: ConsentStatus.Revoked,
            timestamp: new Date(timestamp),
            revision: event.revision,
            clause_id: clause_id,
            user_orcidId: orcidId,
          });
          return;
        }
        await tx
          .update(userConsentDecisions)
          .set({
            status: ConsentStatus.Revoked,
            timestamp: new Date(timestamp),
            revision: event.revision,
          })
          .where(
            and(
              eq(userConsentDecisions.clause_id, clause_id),
              eq(userConsentDecisions.user_orcidId, orcidId),
            ),
          );
      });
    }
  }
}
