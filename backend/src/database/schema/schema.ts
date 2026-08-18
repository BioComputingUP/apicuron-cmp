import {
  text,
  integer,
  sqliteTable,
  blob,
  primaryKey,
} from 'drizzle-orm/sqlite-core';
import { ConsentStatus } from '../types';
import { defineRelations } from 'drizzle-orm';

export const clauses = sqliteTable('clauses', {
  identifier: text().primaryKey(),
  name: text().notNull(),
  description: text().notNull(),
  is_deleted: integer({ mode: 'boolean' }).notNull().default(false),
  version: blob({ mode: 'bigint' }).notNull(),
  updatedOn: integer(),
});

export const users = sqliteTable('users', {
  orcid_id: text().notNull().primaryKey()
});

export const userConsentDecisions = sqliteTable(
  'userConsentDecisions',
  {
    status: integer().$type<ConsentStatus>(),
    revision: blob({ mode: 'bigint' }).notNull(),
    timestamp: integer({ mode: 'timestamp_ms' }),
    clause_id: text().references(() => clauses.identifier),
    user_orcidId: text().references(() => users.orcid_id)
  },
  (table) => [
    primaryKey({
      columns: [table.clause_id, table.user_orcidId],
    }),
  ],
);

export const relations = defineRelations(
  { users, userConsentDecisions, clauses },
  (r) => ({
    users: {
      clauses: r.many.clauses({
        from: r.users.orcid_id.through(r.userConsentDecisions.user_orcidId),
        to: r.clauses.identifier.through(r.userConsentDecisions.clause_id),
      }),
    },
    clauses: {
      consentDecisions: r.many.userConsentDecisions(),
    },
  }),
);
