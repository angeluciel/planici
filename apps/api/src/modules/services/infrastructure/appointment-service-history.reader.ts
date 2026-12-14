import { Inject, Injectable } from '@nestjs/common';
import { and, eq, inArray } from 'drizzle-orm';
import { DRIZZLE } from '@src/database/database.constants.js';
import type { Database } from '@src/database/database.module.js';
import { appointments } from '@src/database/schema/index.js';
import type { TransactionHandle } from '@modules/forms/ports/form-repository.js';
import type { TenantTransaction } from '@modules/tenants/infrastructure/persistence/tenant-scope.js';
import type { ServiceHistoryReader } from '../ports/service-history.reader.js';

/**
 * A service has history when it has an appointment (SPEC-0014 R13, SPEC-0005
 * R7). Reads `appointments` directly, always filtered by tenant, so no module
 * imports the appointments module.
 */
@Injectable()
export class AppointmentServiceHistoryReader implements ServiceHistoryReader {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  async hasHistory(
    tenantId: string,
    serviceId: string,
    tx?: TransactionHandle,
  ): Promise<boolean> {
    const executor =
      (tx as unknown as TenantTransaction | undefined) ?? this.db;
    const [row] = await executor
      .select({ id: appointments.id })
      .from(appointments)
      .where(
        and(
          eq(appointments.tenantId, tenantId),
          eq(appointments.serviceId, serviceId),
        ),
      )
      .limit(1);

    return row !== undefined;
  }

  async withHistory(
    tenantId: string,
    serviceIds: readonly string[],
  ): Promise<Set<string>> {
    if (serviceIds.length === 0) return new Set();

    const rows = await this.db
      .selectDistinct({ serviceId: appointments.serviceId })
      .from(appointments)
      .where(
        and(
          eq(appointments.tenantId, tenantId),
          inArray(appointments.serviceId, [...serviceIds]),
        ),
      );

    return new Set(rows.map((row) => row.serviceId));
  }
}
