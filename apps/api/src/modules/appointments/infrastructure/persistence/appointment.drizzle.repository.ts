import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, gt, gte, lt, type SQL, sql } from 'drizzle-orm';
import { DRIZZLE } from '@src/database/database.constants.js';
import type { Database } from '@src/database/database.module.js';
import { appointments, clients, services } from '@src/database/schema/index.js';
import { TenantScope } from '@modules/tenants/infrastructure/persistence/tenant-scope.js';
import type { TenantTransaction } from '@modules/tenants/infrastructure/persistence/tenant-scope.js';
import { guardQuery as guard, pgErrorOf } from '@shared/list/guard-query.js';
import {
  AppointmentConflictError,
  AppointmentPersistenceError,
} from '../../domain/errors/appointment.errors.js';
import type {
  AppointmentExecutor,
  AppointmentListFilter,
  AppointmentRepository,
  NewAppointment,
  PartyState,
  StoredAppointment,
} from '../../ports/appointment.repository.js';

const OVERLAP_CONSTRAINT = 'ex_appointments_no_overlap';
const EXCLUSION_VIOLATION = '23P01';
// R5 caps a length at 24 hours: an appointment that overlaps `from` starts at
// or after `from` minus this, which lets the index bound the scan
const MAX_LENGTH_MS = 24 * 60 * 60 * 1000;

const guardQuery = <T>(query: () => Promise<T>): Promise<T> =>
  guard(query, (code, constraint) => {
    return new AppointmentPersistenceError(code, constraint);
  });

// `inactive` of the contract is stored as `suspended` for clients and services
const isActive = (status: string) => status === 'active';

const columns = {
  id: appointments.id,
  tenantId: appointments.tenantId,
  startsAt: appointments.startsAt,
  endsAt: appointments.endsAt,
  status: appointments.status,
  notesCiphertext: appointments.notesCiphertext,
  notesKeyVersion: appointments.notesKeyVersion,
  createdAt: appointments.createdAt,
  updatedAt: appointments.updatedAt,
  clientId: clients.id,
  clientName: clients.name,
  clientStatus: clients.status,
  serviceId: services.id,
  serviceName: services.name,
  serviceDurationMinutes: services.durationMinutes,
  serviceStatus: services.status,
};

type Row = {
  id: string;
  tenantId: string;
  startsAt: Date;
  endsAt: Date;
  status: string;
  notesCiphertext: Buffer | null;
  notesKeyVersion: number | null;
  createdAt: Date;
  updatedAt: Date;
  clientId: string;
  clientName: string;
  clientStatus: string;
  serviceId: string;
  serviceName: string;
  serviceDurationMinutes: number;
  serviceStatus: string;
};

function toStored(row: Row): StoredAppointment {
  return {
    id: row.id,
    tenantId: row.tenantId,
    client: {
      id: row.clientId,
      name: row.clientName,
      active: isActive(row.clientStatus),
    },
    service: {
      id: row.serviceId,
      name: row.serviceName,
      durationMinutes: row.serviceDurationMinutes,
      active: isActive(row.serviceStatus),
    },
    startsAt: row.startsAt,
    endsAt: row.endsAt,
    status: row.status,
    notesCiphertext: row.notesCiphertext,
    notesKeyVersion: row.notesKeyVersion,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

@Injectable()
export class DrizzleAppointmentRepository implements AppointmentRepository {
  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    private readonly scope: TenantScope,
  ) {}

  transaction<T>(
    tenantId: string,
    work: (tx: TenantTransaction) => Promise<T>,
  ): Promise<T> {
    return this.scope.run(tenantId, work);
  }

  findClient(
    tx: TenantTransaction,
    tenantId: string,
    clientId: string,
  ): Promise<PartyState | null> {
    return guardQuery(async () => {
      const [row] = await tx
        .select({ id: clients.id, status: clients.status })
        .from(clients)
        .where(and(eq(clients.id, clientId), eq(clients.tenantId, tenantId)))
        .limit(1);

      return row ? { id: row.id, active: isActive(row.status) } : null;
    });
  }

  findService(
    tx: TenantTransaction,
    tenantId: string,
    serviceId: string,
  ): Promise<PartyState | null> {
    return guardQuery(async () => {
      const [row] = await tx
        .select({ id: services.id, status: services.status })
        .from(services)
        .where(and(eq(services.id, serviceId), eq(services.tenantId, tenantId)))
        .limit(1);

      return row ? { id: row.id, active: isActive(row.status) } : null;
    });
  }

  async insert(
    tx: TenantTransaction,
    appointment: NewAppointment,
  ): Promise<void> {
    // One insert at a time per tenant, until the transaction ends. Two
    // overlapping inserts at the same instant would each wait for the other in
    // the exclusion constraint, and Postgres would abort one with a deadlock
    // (40P01) instead of the overlap violation.
    await guardQuery(() =>
      tx.execute(
        sql`select pg_advisory_xact_lock(hashtext('appointments'), hashtext(${appointment.tenantId}))`,
      ),
    );

    try {
      await tx.insert(appointments).values(appointment);
    } catch (error) {
      const { code, constraint } = pgErrorOf(error);

      if (code === EXCLUSION_VIOLATION && constraint === OVERLAP_CONSTRAINT) {
        throw new AppointmentConflictError();
      }

      throw new AppointmentPersistenceError(code, constraint);
    }
  }

  find(
    tenantId: string,
    appointmentId: string,
    executor: AppointmentExecutor = this.db,
  ): Promise<StoredAppointment | null> {
    return guardQuery(async () => {
      const [row] = await executor
        .select(columns)
        .from(appointments)
        .innerJoin(
          clients,
          and(
            eq(clients.id, appointments.clientId),
            eq(clients.tenantId, appointments.tenantId),
          ),
        )
        .innerJoin(
          services,
          and(
            eq(services.id, appointments.serviceId),
            eq(services.tenantId, appointments.tenantId),
          ),
        )
        .where(
          and(
            eq(appointments.id, appointmentId),
            eq(appointments.tenantId, tenantId),
          ),
        )
        .limit(1);

      return row ? toStored(row) : null;
    });
  }

  list(
    tenantId: string,
    filter: AppointmentListFilter,
  ): Promise<StoredAppointment[]> {
    return guardQuery(async () => {
      const conditions: SQL[] = [
        eq(appointments.tenantId, tenantId),
        lt(appointments.startsAt, filter.to),
        gt(appointments.endsAt, filter.from),
        gte(
          appointments.startsAt,
          new Date(filter.from.getTime() - MAX_LENGTH_MS),
        ),
      ];

      if (filter.after) {
        conditions.push(
          sql`(${appointments.startsAt}, ${appointments.id}) > (${filter.after.startsAt}::timestamptz, ${filter.after.id}::uuid)`,
        );
      }

      const rows = await this.db
        .select(columns)
        .from(appointments)
        .innerJoin(
          clients,
          and(
            eq(clients.id, appointments.clientId),
            eq(clients.tenantId, appointments.tenantId),
          ),
        )
        .innerJoin(
          services,
          and(
            eq(services.id, appointments.serviceId),
            eq(services.tenantId, appointments.tenantId),
          ),
        )
        .where(and(...conditions))
        .orderBy(asc(appointments.startsAt), asc(appointments.id))
        .limit(filter.take);

      return rows.map(toStored);
    });
  }
}
