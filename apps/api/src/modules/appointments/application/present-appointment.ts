import { Inject, Injectable } from '@nestjs/common';
import type {
  AppointmentListItem,
  AppointmentResponse,
} from '@planici/schemas';
import {
  APPOINTMENT_NOTES_CIPHER,
  type AppointmentNotesCipher,
} from '../ports/appointment-notes.cipher.js';
import type { StoredAppointment } from '../ports/appointment.repository.js';

const partyStatus = (active: boolean) => (active ? 'active' : 'inactive');

/** The Appointment of SPEC-0014 section 7: UTC instants, current names (R14). */
@Injectable()
export class AppointmentPresenter {
  constructor(
    @Inject(APPOINTMENT_NOTES_CIPHER)
    private readonly cipher: AppointmentNotesCipher,
  ) {}

  /** A list item: no notes (R17). */
  presentItem(stored: StoredAppointment): AppointmentListItem {
    return {
      id: stored.id,
      client: {
        id: stored.client.id,
        name: stored.client.name,
        status: partyStatus(stored.client.active),
      },
      service: {
        id: stored.service.id,
        name: stored.service.name,
        durationMinutes: stored.service.durationMinutes,
        status: partyStatus(stored.service.active),
      },
      startsAt: stored.startsAt.toISOString(),
      endsAt: stored.endsAt.toISOString(),
      status: stored.status,
      createdAt: stored.createdAt.toISOString(),
      updatedAt: stored.updatedAt.toISOString(),
    };
  }

  /** One appointment with its decrypted notes, or `null` (R17). */
  present(stored: StoredAppointment): AppointmentResponse {
    return { ...this.presentItem(stored), notes: this.notesOf(stored) };
  }

  private notesOf(stored: StoredAppointment): string | null {
    if (stored.notesCiphertext === null || stored.notesKeyVersion === null) {
      return null;
    }

    return this.cipher.decrypt(stored.notesCiphertext, {
      keyVersion: stored.notesKeyVersion,
      tenantId: stored.tenantId,
      appointmentId: stored.id,
    });
  }
}
