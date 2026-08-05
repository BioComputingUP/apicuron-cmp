import { relations } from 'drizzle-orm';
import { text, integer, sqliteTable, blob } from 'drizzle-orm/sqlite-core';

export const systemPermissions = sqliteTable('SYSTEM_PERMISSIONS', {
  identifier: text().primaryKey(),
  name: text().notNull(),
  description: text().notNull(),
  is_deleted: integer({ mode: 'boolean' }).notNull().default(false),
  version: blob({ mode: 'bigint'}).notNull(),
  updatedOn: integer(),
});

export const permissions = sqliteTable('PERMISSIONS', {
  id: integer().primaryKey({ autoIncrement: true }),
  identifier: text().notNull(),
  name: text().notNull(),
  description: text().notNull(),
  user_id: integer().notNull(),
});

export const userConsents = sqliteTable('USER_CONSENTS', {
  id: integer().primaryKey({ autoIncrement: true }),
  last_update: integer({ mode: 'timestamp_ms' })
    .notNull()
    .$defaultFn(() => new Date())
    .$onUpdateFn(() => new Date()),
  first_declared: integer({ mode: 'timestamp_ms' })
    .notNull()
    .$defaultFn(() => new Date())
    .$onUpdateFn(() => new Date()),
  revision: integer().notNull(),
  user_orcidId: text(),
});

export const projectionCheckpoints = sqliteTable('PROJECTION_CHECKPOINTS', {
  projection_name: text().primaryKey(),
  position: text().notNull(),
  updated_at: integer({ mode: 'timestamp_ms' })
    .notNull()
    .$defaultFn(() => new Date())
    .$onUpdateFn(() => new Date()),
});

export const perimissionsRelations = relations(permissions, ({ one }) => ({
  user: one(userConsents, {
    fields: [permissions.user_id],
    references: [userConsents.id],
  }),
}));

export const userConsentsRelations = relations(userConsents, ({ many }) => ({
  permissions: many(permissions),
}));
