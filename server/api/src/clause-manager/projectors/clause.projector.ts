import {
  IProjection,
  Projection,
  ProjectionInitContext,
  RecordedEventOf,
} from '@biocomputingup/nestjs-kurrent';
import { Injectable, Logger } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import { ConsentStatus } from '../../database/types';
import type { DBClient } from '../../database';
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
    // better-sqlite3 transactions are synchronous: they run to completion
    // before any other query of this process can start.
    this.dbClient.transaction((tx) => {
      tx.delete(userConsentDecisions).run();
      tx.delete(clauses).run();
    });
    return Promise.resolve();
  }

  /** Records the user's latest decision on a clause, atomically. */
  private recordDecision(
    event: RecordedEventOf<ClauseEvents>,
    data: { orcidId: string; timestamp: number; clause_id: string },
    status: ConsentStatus,
  ): void {
    const { orcidId, timestamp, clause_id } = data;
    const decision = {
      status,
      timestamp: new Date(timestamp),
      revision: event.revision,
    };
    this.dbClient.transaction((tx) => {
      tx.insert(users)
        .values({ orcid_id: orcidId })
        .onConflictDoNothing()
        .run();
      const existing = tx.query.userConsentDecisions
        .findFirst({ where: { clause_id, user_orcidId: orcidId } })
        .sync();
      if (!existing) {
        tx.insert(userConsentDecisions)
          .values({ ...decision, clause_id, user_orcidId: orcidId })
          .run();
        return;
      }
      tx.update(userConsentDecisions)
        .set(decision)
        .where(
          and(
            eq(userConsentDecisions.clause_id, clause_id),
            eq(userConsentDecisions.user_orcidId, orcidId),
          ),
        )
        .run();
    });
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
    if (ClauseEvents.UserGranted.type === event.type) {
      this.recordDecision(event, event.data, ConsentStatus.Granted);
      return;
    }
    if (ClauseEvents.UserRevoked.type === event.type) {
      this.recordDecision(event, event.data, ConsentStatus.Revoked);
    }
  }
}
