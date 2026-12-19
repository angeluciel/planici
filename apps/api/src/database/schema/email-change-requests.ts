import { sql } from 'drizzle-orm';
import {
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import { users } from './users.js';

/**
 * A pending e-mail change (SPEC-0011 R7–R12): the code sent to the new
 * address. Account data, not tenant data: every query filters by `user_id`
 * from the access token. The wait between codes is per address, across
 * accounts (R8), hence the index on `new_email`. Only the SHA-256 of the code
 * is stored.
 */
export const emailChangeRequests = pgTable(
  'email_change_requests',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    newEmail: text('new_email').notNull(),
    codeHash: text('code_hash').notNull(),

    attempts: integer('attempts').notNull().default(0),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    consumedAt: timestamp('consumed_at', { withTimezone: true }),

    requestIp: text('request_ip'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('idx_email_change_requests_user_id').on(table.userId),
    index('idx_email_change_requests_new_email').on(table.newEmail),
    index('idx_email_change_requests_expires_at').on(table.expiresAt),
  ],
);

export type EmailChangeRequestRow = typeof emailChangeRequests.$inferSelect;
