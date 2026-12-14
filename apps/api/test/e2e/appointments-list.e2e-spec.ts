import { randomUUID } from 'node:crypto';
import type { AppointmentListItem } from '@planici/schemas';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestApp, type TestContext } from '../setup/test-app.js';
import { signUpOwner } from '../utils/forms-fixtures.js';
import { clientsApi } from '../utils/clients-fixtures.js';
import {
  appointmentBody,
  appointmentsApi,
  createAppointmentVia,
  readAppointment,
  seedAppointment,
  seedAppointments,
  setUpAgenda,
  utc,
  type Agenda,
} from '../utils/appointments-fixtures.js';

// E-appt-list: list and read (SPEC-0014 plan, Tests)

let ctx: TestContext;
let ana: Agenda;
let bia: Agenda;

const asAna = () => appointmentsApi(ctx.app, ana.session);

const DAY = {
  from: '2026-12-01T00:00:00-03:00',
  to: '2026-12-02T00:00:00-03:00',
};

const seedAna = (startsAt: string, endsAt?: string) =>
  seedAppointment(ctx.pool, {
    tenantId: ana.session.tenantId,
    ...ana.party,
    startsAt,
    endsAt,
  });

const listDay = () => asAna().list(DAY).expect(200);
const startsOf = (list: { body: { appointments: AppointmentListItem[] } }) =>
  list.body.appointments.map((appointment) => appointment.startsAt);

beforeAll(async () => {
  ctx = await createTestApp();
});

beforeEach(async () => {
  await ctx.truncate();
  ana = await setUpAgenda(ctx, await signUpOwner(ctx, 'studio-ana'));
  bia = await setUpAgenda(ctx, await signUpOwner(ctx, 'studio-bia'));
});

afterAll(async () => {
  await ctx?.close();
});

describe('list: the range', () => {
  it('AC-0014-02 lists an appointment just created through the API', async () => {
    const created = await createAppointmentVia(
      ctx,
      ana.session,
      ana.party,
      '2026-12-01T10:00:00-03:00',
    );

    const response = await listDay();

    expect(
      response.body.appointments.map((item: { id: string }) => item.id),
    ).toEqual([created.id]);
  });

  it('AC-0014-25 lists the appointments of the day sorted by start time', async () => {
    await seedAna('2026-12-01T15:00:00-03:00');
    await seedAna('2026-12-01T09:00:00-03:00');
    await seedAna('2026-12-01T11:00:00-03:00');
    await seedAna('2026-12-02T09:00:00-03:00');

    const response = await listDay();

    expect(startsOf(response)).toEqual([
      utc('2026-12-01T09:00:00-03:00'),
      utc('2026-12-01T11:00:00-03:00'),
      utc('2026-12-01T15:00:00-03:00'),
    ]);
  });

  it('AC-0014-26 leaves out an appointment that ends exactly when the range starts', async () => {
    await seedAna('2026-11-30T23:00:00-03:00', '2026-12-01T00:00:00-03:00');

    const response = await listDay();

    expect(response.body.appointments).toEqual([]);
  });

  it('AC-0014-27 leaves out an appointment that starts exactly when the range ends', async () => {
    await seedAna('2026-12-02T00:00:00-03:00', '2026-12-02T01:00:00-03:00');

    const response = await listDay();

    expect(response.body.appointments).toEqual([]);
  });

  it('AC-0014-28 lists an appointment that starts before the range and ends inside it', async () => {
    const { id } = await seedAna(
      '2026-11-30T23:30:00-03:00',
      '2026-12-01T00:30:00-03:00',
    );

    const response = await listDay();

    expect(
      response.body.appointments.map((item: { id: string }) => item.id),
    ).toEqual([id]);
  });

  it('AC-0014-43 lists an appointment of an inactivated client with client.status inactive', async () => {
    const { id } = await seedAna('2026-12-01T10:00:00-03:00');
    await clientsApi(ctx.app, ana.session)
      .inactivate(ana.client.id)
      .expect(200);

    const response = await listDay();

    expect(response.body.appointments).toHaveLength(1);
    expect(response.body.appointments[0]).toMatchObject({
      id,
      client: { id: ana.client.id, status: 'inactive' },
    });
  });
});

describe('list: validation', () => {
  it('AC-0014-30 rejects a missing from with appointmentFrom.required', async () => {
    const response = await asAna().list({ to: DAY.to }).expect(422);

    expect(response.body).toEqual({
      error: 'appointmentFrom.required',
      field: 'from',
    });
  });

  it('AC-0014-31 rejects a from that is not a date-time with appointmentFrom.invalid', async () => {
    const response = await asAna()
      .list({ from: 'ontem', to: DAY.to })
      .expect(422);

    expect(response.body).toEqual({
      error: 'appointmentFrom.invalid',
      field: 'from',
    });
  });

  it('AC-0014-32 rejects a missing to with appointmentTo.required', async () => {
    const response = await asAna().list({ from: DAY.from }).expect(422);

    expect(response.body).toEqual({
      error: 'appointmentTo.required',
      field: 'to',
    });
  });

  it('AC-0014-140 rejects a to that is not a date-time with appointmentTo.invalid', async () => {
    const response = await asAna()
      .list({ from: DAY.from, to: 'amanhã' })
      .expect(422);

    expect(response.body).toEqual({
      error: 'appointmentTo.invalid',
      field: 'to',
    });
  });

  it('AC-0014-33 rejects a range that is empty with appointmentRange.invalid', async () => {
    const response = await asAna()
      .list({ from: DAY.from, to: DAY.from })
      .expect(422);

    expect(response.body).toEqual({
      error: 'appointmentRange.invalid',
      field: 'to',
    });
  });

  it('AC-0014-100 rejects a range of more than 31 days with appointmentRange.invalid', async () => {
    const response = await asAna()
      .list({ from: DAY.from, to: '2027-01-02T00:00:00-03:00' })
      .expect(422);

    expect(response.body).toEqual({
      error: 'appointmentRange.invalid',
      field: 'to',
    });
  });

  it('AC-0014-174 accepts a range of exactly 31 days', async () => {
    await asAna()
      .list({ from: DAY.from, to: '2027-01-01T00:00:00-03:00' })
      .expect(200);
  });

  it('AC-0014-35 rejects limit 0 with limit.invalid', async () => {
    const response = await asAna()
      .list({ ...DAY, limit: '0' })
      .expect(422);

    expect(response.body).toEqual({ error: 'limit.invalid', field: 'limit' });
  });
});

describe('list: pagination', () => {
  const WEEK = {
    from: '2026-12-01T00:00:00-03:00',
    to: '2026-12-08T00:00:00-03:00',
  };

  it('AC-0014-34 pages 60 appointments as 50 then 10, once each, in start-time order', async () => {
    // every 2 hours from 2026-12-01 00:00 -03:00: 60 appointments inside the range
    await seedAppointments(ctx.pool, {
      tenantId: ana.session.tenantId,
      ...ana.party,
      firstStartsAt: '2026-12-01T00:00:00-03:00',
      everyMinutes: 120,
      lengthMinutes: 60,
      count: 60,
    });

    const first = await asAna().list(WEEK).expect(200);
    expect(first.body.appointments).toHaveLength(50);
    expect(first.body.nextCursor).toEqual(expect.any(String));
    const second = await asAna()
      .list({ ...WEEK, after: first.body.nextCursor })
      .expect(200);

    expect(second.body.appointments).toHaveLength(10);
    expect(second.body.nextCursor).toBeNull();
    const all = [
      ...first.body.appointments,
      ...second.body.appointments,
    ] as AppointmentListItem[];
    expect(new Set(all.map((item) => item.id)).size).toBe(60);
    const starts = all.map((item) => item.startsAt);
    expect(starts).toEqual([...starts].sort());
  });

  it('AC-0014-36 rejects a cursor issued for another range with cursor.invalid', async () => {
    await seedAna('2026-12-02T10:00:00-03:00');
    await seedAna('2026-12-03T10:00:00-03:00');
    await seedAna('2026-12-04T10:00:00-03:00');
    const page = await asAna()
      .list({ ...WEEK, limit: '1' })
      .expect(200);
    expect(page.body.nextCursor).toEqual(expect.any(String));

    const response = await asAna()
      .list({
        from: '2026-12-02T00:00:00-03:00',
        to: '2026-12-09T00:00:00-03:00',
        after: page.body.nextCursor,
      })
      .expect(422);

    expect(response.body).toEqual({ error: 'cursor.invalid', field: 'after' });
  });
});

describe('read', () => {
  it('AC-0014-37 reads an appointment with its client, service and UTC times', async () => {
    const created = await createAppointmentVia(
      ctx,
      ana.session,
      ana.party,
      '2026-12-01T10:00:00-03:00',
    );

    const response = await asAna().read(created.id).expect(200);

    expect(response.body).toMatchObject({
      id: created.id,
      client: { name: 'Bia Lima', status: 'active' },
      service: {
        name: 'Sessão individual',
        durationMinutes: 60,
        status: 'active',
      },
      startsAt: '2026-12-01T13:00:00.000Z',
      endsAt: '2026-12-01T14:00:00.000Z',
    });
  });

  it("AC-0014-38 answers 404 appointment.not-found to another tenant's appointment", async () => {
    const theirs = await seedAppointment(ctx.pool, {
      tenantId: bia.session.tenantId,
      ...bia.party,
      startsAt: '2026-12-01T10:00:00-03:00',
    });

    const response = await asAna().read(theirs.id).expect(404);

    expect(response.body).toEqual({ error: 'appointment.not-found' });
  });

  it('AC-0014-39 answers 404 appointment.not-found to a malformed id', async () => {
    const response = await asAna().read('abc').expect(404);

    expect(response.body).toEqual({ error: 'appointment.not-found' });
  });

  it('AC-0014-39 answers 404 appointment.not-found to a well-formed id that matches nothing', async () => {
    const response = await asAna().read(randomUUID()).expect(404);

    expect(response.body).toEqual({ error: 'appointment.not-found' });
  });
});

describe('notes', () => {
  it('AC-0014-148 returns the notes on a read and leaves them out of the list', async () => {
    const created = await createAppointmentVia(
      ctx,
      ana.session,
      ana.party,
      '2026-12-01T10:00:00-03:00',
      { notes: 'Trazer exames anteriores.' },
    );

    const read = await readAppointment(ctx, ana.session, created.id);
    const list = await listDay();

    expect(read.notes).toBe('Trazer exames anteriores.');
    expect(list.body.appointments).toHaveLength(1);
    expect(list.body.appointments[0]).not.toHaveProperty('notes');
  });

  it('AC-0014-149 reads notes null when none were sent', async () => {
    const created = await createAppointmentVia(
      ctx,
      ana.session,
      ana.party,
      '2026-12-01T10:00:00-03:00',
    );

    const read = await readAppointment(ctx, ana.session, created.id);

    expect(read.notes).toBeNull();
  });

  it('AC-0014-177 reads notes null when the notes sent were empty', async () => {
    const response = await asAna()
      .create(
        appointmentBody(ana.party, '2026-12-01T10:00:00-03:00', { notes: '' }),
      )
      .expect(201);

    const read = await readAppointment(ctx, ana.session, response.body.id);

    expect(read.notes).toBeNull();
  });
});
