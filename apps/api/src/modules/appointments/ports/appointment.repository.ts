import type { Database } from '@src/database/database.module.js';
import type { TenantTransaction } from '@modules/tenants/infrastructure/persistence/tenant-scope.js';

export const APPOINTMENT_REPOSITORY = Symbol('APPOINTMENT_REPOSITORY');

/** The caller's transaction, or the pool for a read on its own. */
export type AppointmentExecutor = TenantTransaction | Database;

/** Stored values of `appointment_status`; later specs add more. */
export type AppointmentStatus = 'scheduled' | 'confirmed';

/** The client or service an appointment names, as the create checks need it. */
export type PartyState = { id: string; active: boolean };

export type NewAppointment = {
  id: string;
  tenantId: string;
  clientId: string;
  serviceId: string;
  startsAt: Date;
  endsAt: Date;
  status: AppointmentStatus;
  notesCiphertext: Buffer | null;
  notesKeyVersion: number | null;
};

/** An appointment with its client and service as they are now (R14). */
export type StoredAppointment = {
  id: string;
  tenantId: string;
  client: { id: string; name: string; active: boolean };
  service: {
    id: string;
    name: string;
    durationMinutes: number;
    active: boolean;
  };
  startsAt: Date;
  endsAt: Date;
  status: string;
  notesCiphertext: Buffer | null;
  notesKeyVersion: number | null;
  createdAt: Date;
  updatedAt: Date;
};

export type AppointmentListFilter = {
  from: Date;
  to: Date;
  after: { startsAt: string; id: string } | null;
  /** Rows to fetch: the page size plus one. */
  take: number;
};

/**
 * Reads and writes `appointments`. Every query filters by `tenant_id`. A
 * failure other than the overlap violation is rethrown as
 * `AppointmentPersistenceError`.
 */
export interface AppointmentRepository {
  /** Runs `work` in one tenant-scoped transaction. */
  transaction<T>(
    tenantId: string,
    work: (tx: TenantTransaction) => Promise<T>,
  ): Promise<T>;

  /** The tenant's client, or null when unknown or of another tenant. */
  findClient(
    tx: TenantTransaction,
    tenantId: string,
    clientId: string,
  ): Promise<PartyState | null>;

  /** The tenant's service, or null when unknown or of another tenant. */
  findService(
    tx: TenantTransaction,
    tenantId: string,
    serviceId: string,
  ): Promise<PartyState | null>;

  /**
   * Inserts the row. Throws `AppointmentConflictError` on an
   * `ex_appointments_no_overlap` violation (R6). Inserts of one tenant wait
   * for each other, so simultaneous ones never deadlock.
   */
  insert(tx: TenantTransaction, appointment: NewAppointment): Promise<void>;

  find(
    tenantId: string,
    appointmentId: string,
    executor?: AppointmentExecutor,
  ): Promise<StoredAppointment | null>;

  /** The appointments overlapping the range, by `starts_at` then `id` (R12). */
  list(
    tenantId: string,
    filter: AppointmentListFilter,
  ): Promise<StoredAppointment[]>;
}
