import { createDecipheriv, createHmac, randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  AppointmentNotesCipher,
  type AppointmentNotesContext,
} from './appointment-notes.cipher.js';

/**
 * Intended API (SPEC-0014 plan, "Notes cipher"; AC-0014-150):
 *
 *   class AppointmentNotesCipher {
 *     constructor(keyBase64: string);   // FIELD_VALUES_KEY: 32 random bytes, base64
 *     encrypt(text: string, context: AppointmentNotesContext): Buffer;
 *     decrypt(sealed: Buffer, context: AppointmentNotesContext): string;
 *   }
 *   type AppointmentNotesContext = { keyVersion: number; tenantId: string; appointmentId: string };
 *
 * AES-256-GCM with the byte layout of FieldValueCipher (`nonce (12) ||
 * ciphertext || auth tag (16)`), the context as associated data (`keyVersion|
 * tenantId|appointmentId`), and its own key: HMAC-SHA-256 of FIELD_VALUES_KEY
 * with the context `planici:appointment-notes:v1`, as `deriveCursorKey`
 * derives cursor keys. The raw FIELD_VALUES_KEY must not be the cipher key.
 */

const NOTES_KEY_CONTEXT = 'planici:appointment-notes:v1';
const KEY_VERSION = 1;

const context: AppointmentNotesContext = {
  keyVersion: KEY_VERSION,
  tenantId: 'studio-ana-4f9k2m7x1q',
  appointmentId: '0b0f7d5e-6a53-4e0a-9d52-1d8e5f3c2a11',
};

const newKey = () => randomBytes(32).toString('base64');

// AES-256-GCM opening of the shared byte layout with an explicit key; the
// plaintext is the notes text, possibly JSON-quoted as FieldValueCipher does
function openWith(
  key: Buffer,
  sealed: Buffer,
  ctx: AppointmentNotesContext,
): string | null {
  try {
    const nonce = sealed.subarray(0, 12);
    const tag = sealed.subarray(sealed.length - 16);
    const body = sealed.subarray(12, sealed.length - 16);
    const decipher = createDecipheriv('aes-256-gcm', key, nonce);
    decipher.setAAD(
      Buffer.from(
        [ctx.keyVersion, ctx.tenantId, ctx.appointmentId].join('|'),
        'utf8',
      ),
    );
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(body), decipher.final()]).toString(
      'utf8',
    );
  } catch {
    return null;
  }
}

const isNotes = (opened: string | null, text: string) =>
  opened === text || opened === JSON.stringify(text);

describe('AppointmentNotesCipher (U-notes)', () => {
  const keyBase64 = newKey();
  const cipher = new AppointmentNotesCipher(keyBase64);

  it('AC-0014-150 round-trips notes, accents and line breaks included', () => {
    for (const text of [
      'Alergia a dipirona',
      'Trazer exames anteriores.\nSegunda via do laudo — não esquecer.',
      'a'.repeat(2000),
    ]) {
      const sealed = cipher.encrypt(text, context);
      expect(cipher.decrypt(sealed, context)).toBe(text);
    }
  });

  it('AC-0014-150 does not contain the plaintext and uses a new nonce each time', () => {
    const a = cipher.encrypt('Alergia a dipirona', context);
    const b = cipher.encrypt('Alergia a dipirona', context);

    expect(a.includes(Buffer.from('Alergia a dipirona'))).toBe(false);
    expect(a.equals(b)).toBe(false);
  });

  it('AC-0014-150 fails to decrypt with another tenantId', () => {
    const sealed = cipher.encrypt('Alergia a dipirona', context);

    expect(() =>
      cipher.decrypt(sealed, { ...context, tenantId: 'studio-bia-7h3n9p2z4w' }),
    ).toThrow();
  });

  it('AC-0014-150 fails to decrypt with another appointmentId', () => {
    const sealed = cipher.encrypt('Alergia a dipirona', context);

    expect(() =>
      cipher.decrypt(sealed, {
        ...context,
        appointmentId: '7c1c2d1e-0e4a-4a1b-8b57-0a8f6d2d9b33',
      }),
    ).toThrow();
  });

  it('AC-0014-150 fails when the ciphertext was changed', () => {
    const sealed = cipher.encrypt('Alergia a dipirona', context);

    for (const index of [0, 12, sealed.length - 1]) {
      const tampered = Buffer.from(sealed);
      tampered[index] = (tampered[index] ?? 0) ^ 0x01;
      expect(() => cipher.decrypt(tampered, context)).toThrow();
    }
  });

  it('AC-0014-150 fails to decrypt with another FIELD_VALUES_KEY', () => {
    const sealed = cipher.encrypt('Alergia a dipirona', context);

    expect(() =>
      new AppointmentNotesCipher(newKey()).decrypt(sealed, context),
    ).toThrow();
  });

  it('AC-0014-150 rejects a key that is not 32 bytes', () => {
    expect(
      () => new AppointmentNotesCipher(randomBytes(16).toString('base64')),
    ).toThrow();
  });

  it('AC-0014-150 encrypts with a key derived from FIELD_VALUES_KEY by HMAC-SHA-256 and the notes context', () => {
    const sealed = cipher.encrypt('Alergia a dipirona', context);

    // as deriveCursorKey(secret, context) does; the secret is the key text or its bytes
    const fromText = createHmac('sha256', keyBase64)
      .update(NOTES_KEY_CONTEXT)
      .digest();
    const fromBytes = createHmac('sha256', Buffer.from(keyBase64, 'base64'))
      .update(NOTES_KEY_CONTEXT)
      .digest();

    const opened = [fromText, fromBytes].map((key) =>
      openWith(key, sealed, context),
    );
    expect(opened.some((text) => isNotes(text, 'Alergia a dipirona'))).toBe(
      true,
    );
  });

  it('AC-0014-150 does not encrypt with the raw FIELD_VALUES_KEY', () => {
    const sealed = cipher.encrypt('Alergia a dipirona', context);
    const raw = Buffer.from(keyBase64, 'base64');

    expect(openWith(raw, sealed, context)).toBeNull();
  });
});
