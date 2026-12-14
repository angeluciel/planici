import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestApp, type TestContext } from '../setup/test-app.js';
import { signUpOwner } from '../utils/forms-fixtures.js';
import { captureProcessOutput } from '../utils/records-fixtures.js';
import {
  appointmentBody,
  appointmentsApi,
  readAppointment,
  seedAppointment,
  setUpAgenda,
  storedAppointmentMatching,
  type Agenda,
} from '../utils/appointments-fixtures.js';

// E-appt-privacy: logs, error bodies and storage of notes (SPEC-0014 plan, Tests)

let ctx: TestContext;
let ana: Agenda;

const asAna = () => appointmentsApi(ctx.app, ana.session);
const at10 = '2026-12-01T10:00:00-03:00';
const at1030 = '2026-12-01T10:30:00-03:00';

beforeAll(async () => {
  ctx = await createTestApp();
});

beforeEach(async () => {
  await ctx.truncate();
  ana = await setUpAgenda(ctx, await signUpOwner(ctx, 'studio-ana'));
});

afterAll(async () => {
  await ctx?.close();
});

const seedTenAm = () =>
  seedAppointment(ctx.pool, {
    tenantId: ana.session.tenantId,
    ...ana.party,
    startsAt: at10,
    endsAt: '2026-12-01T11:00:00-03:00',
  });

describe('logs and error tracking', () => {
  it('AC-0014-44 writes no client name or e-mail to any log line when a create is refused for a conflict', async () => {
    await seedTenAm();
    const output = captureProcessOutput();
    let refused: { status: number; body: unknown } | undefined;

    try {
      refused = await asAna()
        .create(appointmentBody(ana.party, at1030))
        .then((result) => result);
    } finally {
      output.restore();
    }

    expect(refused?.status).toBe(409);
    expect(refused?.body).toEqual({
      error: 'appointment.conflict',
      field: 'startsAt',
    });
    const seen = [JSON.stringify(refused?.body), ...output.lines].join('\n');
    expect(seen).not.toContain('Bia Lima');
    expect(seen).not.toContain('bia@example.com');
  });

  it('AC-0014-151 writes no notes to any log line when a create with notes is refused for a conflict', async () => {
    await seedTenAm();
    const output = captureProcessOutput();
    let refused: { status: number; body: unknown } | undefined;

    try {
      refused = await asAna()
        .create(
          appointmentBody(ana.party, at1030, { notes: 'Alergia a dipirona' }),
        )
        .then((result) => result);
    } finally {
      output.restore();
    }

    expect(refused?.status).toBe(409);
    const seen = [JSON.stringify(refused?.body), ...output.lines].join('\n');
    expect(seen).not.toContain('Alergia a dipirona');
  });
});

describe('notes at rest', () => {
  it('AC-0014-150 stores no value that holds the notes and still reads them back', async () => {
    const response = await asAna()
      .create(appointmentBody(ana.party, at10, { notes: 'Alergia a dipirona' }))
      .expect(201);
    const id = response.body.id as string;

    const stored = await storedAppointmentMatching(
      ctx.pool,
      id,
      'Alergia a dipirona',
    );

    expect(stored.rows).toBe(1);
    expect(stored.matches).toEqual([]);
    const row = await ctx.pool.query(
      'select notes_ciphertext, notes_key_version from appointments where id = $1',
      [id],
    );
    expect(row.rows[0].notes_ciphertext).not.toBeNull();
    expect(row.rows[0].notes_key_version).not.toBeNull();
    expect((await readAppointment(ctx, ana.session, id)).notes).toBe(
      'Alergia a dipirona',
    );
  });
});
