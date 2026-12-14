import { Inject } from '@nestjs/common';
import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import type { AppointmentListResponse } from '@planici/schemas';
import { AppointmentPresenter } from '../../application/present-appointment.js';
import {
  decodeAppointmentCursor,
  encodeAppointmentCursor,
  type AppointmentCursorPosition,
} from '../../domain/appointment-cursor.js';
import { AppointmentCursorInvalidError } from '../../domain/errors/appointment.errors.js';
import { APPOINTMENT_CURSOR_KEY } from '../../ports/appointment-cursor-key.js';
import {
  APPOINTMENT_REPOSITORY,
  type AppointmentRepository,
} from '../../ports/appointment.repository.js';
import { ListAppointmentsQuery } from './list-appointments.query.js';

@QueryHandler(ListAppointmentsQuery)
export class ListAppointmentsHandler implements IQueryHandler<ListAppointmentsQuery> {
  constructor(
    @Inject(APPOINTMENT_REPOSITORY)
    private readonly appointments: AppointmentRepository,
    @Inject(APPOINTMENT_CURSOR_KEY) private readonly cursorKey: Buffer,
    private readonly presenter: AppointmentPresenter,
  ) {}

  async execute(
    query: ListAppointmentsQuery,
  ): Promise<AppointmentListResponse> {
    query.membership.assertCanManage();
    const tenantId = query.membership.tenant.id;
    const { from, to, limit, after } = query.filter;

    // the cursor is bound to the range it was issued for (AC-0014-36)
    let position: AppointmentCursorPosition | null = null;
    if (after !== undefined) {
      position = decodeAppointmentCursor(this.cursorKey, after, { from, to });
      if (!position) throw new AppointmentCursorInvalidError();
    }

    const rows = await this.appointments.list(tenantId, {
      from: new Date(from),
      to: new Date(to),
      after: position,
      take: limit + 1,
    });

    const page = rows.slice(0, limit);
    const last = page[page.length - 1];

    return {
      appointments: page.map((row) => this.presenter.presentItem(row)),
      nextCursor:
        rows.length > limit && last
          ? encodeAppointmentCursor(
              this.cursorKey,
              { from, to },
              { startsAt: last.startsAt.toISOString(), id: last.id },
            )
          : null,
    };
  }
}
