import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
} from 'node:crypto';

/** The MVP has one key. Rotation (a second key, re-encrypting rows) is post-MVP. */
export const CURRENT_APPOINTMENT_NOTES_KEY_VERSION = 1;

const NONCE_BYTES = 12;
const TAG_BYTES = 16;
const KEY_BYTES = 32;
const KEY_CONTEXT = 'planici:appointment-notes:v1';

/**
 * Ids that bind a ciphertext to its place. They are the GCM associated data, so
 * notes copied to another appointment or tenant fail authentication.
 */
export type AppointmentNotesContext = {
  keyVersion: number;
  tenantId: string;
  appointmentId: string;
};

/**
 * AES-256-GCM for appointment notes (SPEC-0014 R17). Same byte layout as
 * `FieldValueCipher`: `nonce (12) || ciphertext || auth tag (16)`, a new random
 * nonce each time. The plaintext is the notes text as UTF-8.
 *
 * The key is not `FIELD_VALUES_KEY` itself: it is HMAC-SHA-256 of that key with
 * the context `planici:appointment-notes:v1`, as `deriveCursorKey` derives
 * cursor keys, so no new secret is provisioned.
 *
 * ROTATION: rotating `FIELD_VALUES_KEY` (post-MVP) changes this derived key
 * too, so the rotation must re-encrypt the appointment notes as well as the
 * custom-field values.
 */
export class AppointmentNotesCipher {
  private readonly key: Buffer;

  /** @param keyBase64 `FIELD_VALUES_KEY`: 32 random bytes, base64. */
  constructor(keyBase64: string) {
    const master = Buffer.from(keyBase64, 'base64');
    if (master.length !== KEY_BYTES) {
      throw new Error(`field value key must be ${KEY_BYTES} bytes`);
    }
    this.key = createHmac('sha256', master).update(KEY_CONTEXT).digest();
  }

  encrypt(text: string, context: AppointmentNotesContext): Buffer {
    this.assertKeyVersion(context.keyVersion);
    const nonce = randomBytes(NONCE_BYTES);
    const cipher = createCipheriv('aes-256-gcm', this.key, nonce);
    cipher.setAAD(associatedData(context));
    const body = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
    return Buffer.concat([nonce, body, cipher.getAuthTag()]);
  }

  /** Throws when the ciphertext or any part of the context does not match. */
  decrypt(sealed: Buffer, context: AppointmentNotesContext): string {
    this.assertKeyVersion(context.keyVersion);
    if (sealed.length < NONCE_BYTES + TAG_BYTES) {
      throw new Error('appointment notes ciphertext is too short');
    }
    const nonce = sealed.subarray(0, NONCE_BYTES);
    const tag = sealed.subarray(sealed.length - TAG_BYTES);
    const body = sealed.subarray(NONCE_BYTES, sealed.length - TAG_BYTES);
    const decipher = createDecipheriv('aes-256-gcm', this.key, nonce);
    decipher.setAAD(associatedData(context));
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(body), decipher.final()]).toString(
      'utf8',
    );
  }

  private assertKeyVersion(keyVersion: number): void {
    if (keyVersion !== CURRENT_APPOINTMENT_NOTES_KEY_VERSION) {
      throw new Error(`unknown appointment notes key version: ${keyVersion}`);
    }
  }
}

/** Fixed format: `<key_version>|<tenant_id>|<appointment_id>`. */
function associatedData(context: AppointmentNotesContext): Buffer {
  return Buffer.from(
    [context.keyVersion, context.tenantId, context.appointmentId].join('|'),
    'utf8',
  );
}
