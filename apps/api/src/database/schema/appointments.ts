import { sql } from 'drizzle-orm';
import {
  check,
  customType,
  index,
  pgTable,
  smallint,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import { appointmentStatus } from './enums.js';
import { clients } from './clients.js';
import { services } from './services.js';
import { tenants } from './tenants.js';

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType: () => 'bytea',
});

/**
 * Appointment of SPEC-0014. Every row carries `tenant_id` (RN-02).
 *
 * The no-overlap guarantee (R6) is `ex_appointments_no_overlap`, an exclusion
 * constraint Drizzle cannot express; it lives in the custom migration
 * `0010_appointments_no_overlap` (tenant_id with =, tstzrange(starts_at,
 * ends_at, '[)') with &&).
 */
export const appointments = pgTable(
  'appointments',
  {
    // set by the app before insert, so the notes ciphertext can bind it (R17)
    id: uuid('id').primaryKey(),
    tenantId: text('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    // no action: a client or service with an appointment can never be deleted
    // (R13); a tenant delete still cascades
    clientId: uuid('client_id')
      .notNull()
      .references(() => clients.id),
    serviceId: uuid('service_id')
      .notNull()
      .references(() => services.id),

    // R5, R9: whole minutes, at most 24 hours
    startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
    endsAt: timestamp('ends_at', { withTimezone: true }).notNull(),

    status: appointmentStatus('status').notNull().default('scheduled'),

    // R17: AES-256-GCM, bound to tenant and appointment; both null or both set
    notesCiphertext: bytea('notes_ciphertext'),
    notesKeyVersion: smallint('notes_key_version'),

    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    // list order and keyset (R12)
    index('idx_appointments_tenant_starts').on(
      table.tenantId,
      table.startsAt,
      table.id,
    ),
    // history readers (R13)
    index('idx_appointments_tenant_client').on(table.tenantId, table.clientId),
    index('idx_appointments_tenant_service').on(
      table.tenantId,
      table.serviceId,
    ),
    check(
      'ck_appointments_duration',
      sql`${table.endsAt} > ${table.startsAt} and ${table.endsAt} - ${table.startsAt} <= interval '24 hours'`,
    ),
    // in UTC so the session time zone cannot change the result
    check(
      'ck_appointments_whole_minutes',
      sql`date_trunc('minute', ${table.startsAt} at time zone 'UTC') = ${table.startsAt} at time zone 'UTC' and date_trunc('minute', ${table.endsAt} at time zone 'UTC') = ${table.endsAt} at time zone 'UTC'`,
    ),
    check(
      'ck_appointments_notes',
      sql`(${table.notesCiphertext} is null) = (${table.notesKeyVersion} is null)`,
    ),
  ],
);

export type AppointmentRow = typeof appointments.$inferSelect;
export type NewAppointmentRow = typeof appointments.$inferInsert;
