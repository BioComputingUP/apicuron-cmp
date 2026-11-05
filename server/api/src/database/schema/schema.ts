import {
  text,
  integer,
  sqliteTable,
  blob,
  primaryKey,
  index,
  uniqueIndex,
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

/**
 * Persistent checkpoints for KurrentDB projections and reactors, expressed as
 * revisions of the subscribed stream (see nestjs-kurrent stream-subscription).
 */
export const kurrentCheckpoints = sqliteTable('kurrent_checkpoints', {
  name: text().primaryKey(),
  position: blob({ mode: 'bigint' }).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const webhooks = sqliteTable('webhooks', {
  id: text().primaryKey(),
  url: text().notNull(),
  secret: text().notNull(),
  /** JSON array of subscribed event types */
  events: text({ mode: 'json' }).$type<string[]>().notNull(),
  /** JSON array of clause identifiers; null = all clauses */
  clauses: text({ mode: 'json' }).$type<string[] | null>(),
  description: text(),
  enabled: integer({ mode: 'boolean' }).notNull().default(true),
  createdBy: text('created_by').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp_ms' })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const WebhookDeliveryStatus = {
  Pending: 'pending',
  Succeeded: 'succeeded',
  Failed: 'failed',
} as const;
export type WebhookDeliveryStatus =
  (typeof WebhookDeliveryStatus)[keyof typeof WebhookDeliveryStatus];

/** Outbox + delivery log: one row per (webhook, event). */
export const webhookDeliveries = sqliteTable(
  'webhook_deliveries',
  {
    id: text().primaryKey(),
    webhookId: text('webhook_id')
      .references(() => webhooks.id, { onDelete: 'cascade' })
      .notNull(),
    eventId: text('event_id').notNull(),
    eventType: text('event_type').notNull(),
    payload: text().notNull(),
    status: text().$type<WebhookDeliveryStatus>().notNull(),
    attempts: integer().notNull().default(0),
    nextAttemptAt: integer('next_attempt_at', { mode: 'timestamp_ms' }),
    lastAttemptAt: integer('last_attempt_at', { mode: 'timestamp_ms' }),
    responseStatus: integer('response_status'),
    lastError: text('last_error'),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    uniqueIndex('webhook_deliveries_webhook_event_idx').on(
      table.webhookId,
      table.eventId,
    ),
    index('webhook_deliveries_due_idx').on(table.status, table.nextAttemptAt),
  ],
);
