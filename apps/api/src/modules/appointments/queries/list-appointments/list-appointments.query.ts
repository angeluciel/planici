import type { AppointmentListQueryData } from '@planici/schemas';
import type { Membership } from '@modules/tenants/domain/tenant.entity.js';

export class ListAppointmentsQuery {
  constructor(
    readonly membership: Membership,
    readonly filter: AppointmentListQueryData,
  ) {}
}
