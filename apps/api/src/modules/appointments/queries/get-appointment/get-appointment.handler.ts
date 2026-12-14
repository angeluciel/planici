import { Inject } from '@nestjs/common';
import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import type { AppointmentResponse } from '@planici/schemas';
import { AppointmentPresenter } from '../../application/present-appointment.js';
import { AppointmentNotFoundError } from '../../domain/errors/appointment.errors.js';
import {
  APPOINTMENT_REPOSITORY,
  type AppointmentRepository,
} from '../../ports/appointment.repository.js';
import { GetAppointmentQuery } from './get-appointment.query.js';

@QueryHandler(GetAppointmentQuery)
export class GetAppointmentHandler implements IQueryHandler<GetAppointmentQuery> {
  constructor(
    @Inject(APPOINTMENT_REPOSITORY)
    private readonly appointments: AppointmentRepository,
    private readonly presenter: AppointmentPresenter,
  ) {}

  async execute(query: GetAppointmentQuery): Promise<AppointmentResponse> {
    query.membership.assertCanManage();

    const stored = await this.appointments.find(
      query.membership.tenant.id,
      query.appointmentId,
    );
    if (!stored) throw new AppointmentNotFoundError();

    return this.presenter.present(stored);
  }
}
