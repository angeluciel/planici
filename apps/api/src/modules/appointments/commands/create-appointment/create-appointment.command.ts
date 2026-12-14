import type { AppointmentCreateRequestData } from '@planici/schemas';
import type { Membership } from '@modules/tenants/domain/tenant.entity.js';

export class CreateAppointmentCommand {
  constructor(
    readonly membership: Membership,
    readonly payload: AppointmentCreateRequestData,
  ) {}
}
