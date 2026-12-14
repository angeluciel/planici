import type { Membership } from '@modules/tenants/domain/tenant.entity.js';

export class GetAppointmentQuery {
  constructor(
    readonly membership: Membership,
    readonly appointmentId: string,
  ) {}
}
