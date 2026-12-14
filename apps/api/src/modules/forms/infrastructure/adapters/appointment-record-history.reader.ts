import { Inject, Injectable } from '@nestjs/common';
import { and, count, eq, exists, or } from 'drizzle-orm';
import { DRIZZLE } from '@src/database/database.constants.js';
import type { Database } from '@src/database/database.module.js';
import {
  appointments,
  clients,
  formRecords,
  services,
} from '@src/database/schema/index.js';
import type { TenantTransaction } from '@modules/tenants/infrastructure/persistence/tenant-scope.js';
import type { TransactionHandle } from '../../ports/form-repository.js';
import type { RecordHistoryReader } from '../../ports/record-history.reader.js';

/**
 * A record has history when its client or its service has an appointment
 * (SPEC-0014 R13, SPEC-0001 R8). Reads the tables directly, always filtered by
 * tenant, so no module imports the appointments module.
 */
@Injectable()
export class AppointmentRecordHistoryReader implements RecordHistoryReader {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  async countRecordsWithHistory(
    tenantId: string,
    formId: string,
    tx?: TransactionHandle,
  ): Promise<number> {
    const executor =
      (tx as unknown as TenantTransaction | undefined) ?? this.db;

    const clientBooked = executor
      .select({ one: appointments.id })
      .from(clients)
      .innerJoin(
        appointments,
        and(
          eq(appointments.clientId, clients.id),
          eq(appointments.tenantId, clients.tenantId),
        ),
      )
      .where(
        and(
          eq(clients.formRecordId, formRecords.id),
          eq(clients.tenantId, tenantId),
        ),
      );

    const serviceBooked = executor
      .select({ one: appointments.id })
      .from(services)
      .innerJoin(
        appointments,
        and(
          eq(appointments.serviceId, services.id),
          eq(appointments.tenantId, services.tenantId),
        ),
      )
      .where(
        and(
          eq(services.formRecordId, formRecords.id),
          eq(services.tenantId, tenantId),
        ),
      );

    const [row] = await executor
      .select({ total: count() })
      .from(formRecords)
      .where(
        and(
          eq(formRecords.tenantId, tenantId),
          eq(formRecords.formId, formId),
          or(exists(clientBooked), exists(serviceBooked)),
        ),
      );

    return row?.total ?? 0;
  }
}
