import type { AppointmentNotesContext } from '@shared/crypto/appointment-notes.cipher.js';

export const APPOINTMENT_NOTES_CIPHER = Symbol('APPOINTMENT_NOTES_CIPHER');

export type { AppointmentNotesContext };

/** Encrypts appointment notes (SPEC-0014 R17); see `AppointmentNotesCipher`. */
export interface AppointmentNotesCipher {
  encrypt(text: string, context: AppointmentNotesContext): Buffer;

  /** Throws when the ciphertext or any part of the context does not match. */
  decrypt(sealed: Buffer, context: AppointmentNotesContext): string;
}
