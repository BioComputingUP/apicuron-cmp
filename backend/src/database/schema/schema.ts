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
  orcid_id: text().notNull().primaryKey(),
});

export const userConsentDecisions = sqliteTable(
  'userConsentDecisions',
  {
    status: integer().$type<ConsentStatus>().notNull(),
    revision: blob({ mode: 'bigint' }).notNull(),
    timestamp: integer({ mode: 'timestamp_ms' }).notNull(),
    clause_id: text()
      .references(() => clauses.identifier)
      .notNull(),
    user_orcidId: text()
      .references(() => users.orcid_id)
      .notNull(),
  },
  (table) => [
    primaryKey({
      name: 'unique_key',
      columns: [table.clause_id, table.user_orcidId],
    }),
  ],
);

export const relations = defineRelations(
  { users, userConsentDecisions, clauses },
  (r) => ({
    userConsentDecisions: {
      user: r.one.users({
        from: r.userConsentDecisions.user_orcidId,
        to: r.users.orcid_id,
        optional: false,
      }),
      clause: r.one.clauses({
        from: r.userConsentDecisions.clause_id,
        to: r.clauses.identifier,
        optional: false,
      }),
    },
    users: {
      clauses: r.many.clauses({
        from: r.users.orcid_id.through(r.userConsentDecisions.user_orcidId),
        to: r.clauses.identifier.through(r.userConsentDecisions.clause_id),
      }),
      userConsentDecisions: r.many.userConsentDecisions(),
    },
    clauses: {
      users: r.many.users({
        from: r.clauses.identifier.through(r.userConsentDecisions.clause_id),
        to: r.users.orcid_id.through(r.userConsentDecisions.user_orcidId),
      }),
      userConsentDecisions: r.many.userConsentDecisions(),
    },
  }),
);

export const adminAccounts = sqliteTable('admin_accounts', {
  id: integer('id', { mode: 'number' }).primaryKey({ autoIncrement: true }),
  username: text('username').notNull().unique(),
  password: text('password').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp_ms' })
    .notNull()
    .$defaultFn(() => new Date()),
});
