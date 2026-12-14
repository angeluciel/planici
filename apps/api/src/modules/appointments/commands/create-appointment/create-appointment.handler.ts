import { randomUUID } from 'node:crypto';
import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import type { AppointmentResponse } from '@planici/schemas';
import { CURRENT_APPOINTMENT_NOTES_KEY_VERSION } from '@shared/crypto/appointment-notes.cipher.js';
import { AppointmentPresenter } from '../../application/present-appointment.js';
import {
  AppointmentClientInactiveError,
  AppointmentClientNotFoundError,
  AppointmentServiceInactiveError,
  AppointmentServiceNotFoundError,
} from '../../domain/errors/appointment.errors.js';
import { initialStatus } from '../../domain/initial-status.js';
import {
  APPOINTMENT_NOTES_CIPHER,
  type AppointmentNotesCipher,
} from '../../ports/appointment-notes.cipher.js';
import {
  APPOINTMENT_REPOSITORY,
  type AppointmentRepository,
} from '../../ports/appointment.repository.js';
import { CreateAppointmentCommand } from './create-appointment.command.js';

@CommandHandler(CreateAppointmentCommand)
export class CreateAppointmentHandler implements ICommandHandler<CreateAppointmentCommand> {
  constructor(
    @Inject(APPOINTMENT_REPOSITORY)
    private readonly appointments: AppointmentRepository,
    @Inject(APPOINTMENT_NOTES_CIPHER)
    private readonly cipher: AppointmentNotesCipher,
    private readonly presenter: AppointmentPresenter,
  ) {}

  async execute(
    command: CreateAppointmentCommand,
  ): Promise<AppointmentResponse> {
    const { membership, payload } = command;
    membership.assertCanManage();
    const tenantId = membership.tenant.id;

    // the request shape (SPEC-0014 section 6 step 1) was checked at the boundary
    return this.appointments.transaction(tenantId, async (tx) => {
      // step 2: the client, then step 3: the service
      const client = await this.appointments.findClient(
        tx,
        tenantId,
        payload.clientId,
      );
      if (!client) throw new AppointmentClientNotFoundError();
      if (!client.active) throw new AppointmentClientInactiveError();

      const service = await this.appointments.findService(
        tx,
        tenantId,
        payload.serviceId,
      );
      if (!service) throw new AppointmentServiceNotFoundError();
      if (!service.active) throw new AppointmentServiceInactiveError();

      const id = randomUUID();
      const notes = payload.notes;
      const keyVersion = CURRENT_APPOINTMENT_NOTES_KEY_VERSION;

      // step 4, last: the exclusion constraint is the only conflict check (R6)
      await this.appointments.insert(tx, {
        id,
        tenantId,
        clientId: client.id,
        serviceId: service.id,
        startsAt: new Date(payload.startsAt),
        endsAt: new Date(payload.endsAt),
        status: initialStatus(),
        notesCiphertext:
          notes === undefined
            ? null
            : this.cipher.encrypt(notes, {
                keyVersion,
                tenantId,
                appointmentId: id,
              }),
        notesKeyVersion: notes === undefined ? null : keyVersion,
      });

      const stored = await this.appointments.find(tenantId, id, tx);
      return this.presenter.present(stored!);
    });
  }
}
