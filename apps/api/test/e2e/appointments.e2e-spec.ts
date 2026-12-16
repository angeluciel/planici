import { randomUUID } from 'node:crypto';
import { Client } from 'pg';
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { createTestApp, type TestContext } from '../setup/test-app.js';
import { signUpOwner } from '../utils/forms-fixtures.js';
import {
  clientsApi,
  createClientVia,
  defaultTemplate,
} from '../utils/clients-fixtures.js';
import {
  createServiceVia,
  defaultServiceTemplate,
  readService,
  servicesApi,
  serviceUpdateBody,
} from '../utils/services-fixtures.js';
import {
  appointmentBody,
  appointmentRow,
  appointmentsApi,
  countAppointments,
  countAppointmentsStartingBetween,
  readAppointment,
  seedAppointment,
  setUpAgenda,
  type Agenda,
} from '../utils/appointments-fixtures.js';

// E-appt: create (SPEC-0014 plan, Tests)

let ctx: TestContext;
let ana: Agenda;
let bia: Agenda;

const asAna = () => appointmentsApi(ctx.app, ana.session);
const at10 = '2026-12-01T10:00:00-03:00';
const at11 = '2026-12-01T11:00:00-03:00';

// a valid create request of "studio-ana" with `overrides` applied
const body = (
  startsAt = at10,
  options: { minutes?: number; endsAt?: string; notes?: string } = {},
  overrides: Record<string, unknown> = {},
) => appointmentBody(ana.party, startsAt, options, overrides);

// the seeded appointment of AC-0014-16 and others: 10:00 to 11:00 on 2026-12-01
const seedTenAm = () =>
  seedAppointment(ctx.pool, {
    tenantId: ana.session.tenantId,
    ...ana.party,
    startsAt: at10,
    endsAt: at11,
  });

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

describe('create', () => {
  it('AC-0014-01 creates an appointment with its client, service and UTC start and stores exactly one', async () => {
    const response = await asAna().create(body()).expect(201);

    expect(response.body).toMatchObject({
      client: { name: 'Bia Lima' },
      service: { name: 'Sessão individual' },
      startsAt: '2026-12-01T13:00:00.000Z',
    });
    expect(await countAppointments(ctx.pool, ana.session.tenantId)).toBe(1);
  });

  it('AC-0014-94 starts the appointment as scheduled', async () => {
    const response = await asAna().create(body()).expect(201);

    expect(response.body.status).toBe('scheduled');
  });

  it('AC-0014-89 accepts an appointment that crosses midnight', async () => {
    const response = await asAna()
      .create(
        body('2026-12-01T23:30:00-03:00', {
          endsAt: '2026-12-02T00:30:00-03:00',
        }),
      )
      .expect(201);

    expect(response.body.endsAt).toBe('2026-12-02T03:30:00.000Z');
  });

  it('AC-0014-146 stores the end as sent, not the service duration', async () => {
    const response = await asAna()
      .create(body(at10, { endsAt: '2026-12-01T10:45:00-03:00' }))
      .expect(201);

    expect(response.body.endsAt).toBe('2026-12-01T13:45:00.000Z');
  });

  it('AC-0014-97 accepts a start in the past', async () => {
    await asAna().create(body('2026-11-20T10:00:00-03:00')).expect(201);
  });

  it('AC-0014-88 keeps the end when the service duration changes later', async () => {
    const created = await asAna().create(body(at10)).expect(201);
    const service = await readService(ctx, ana.session, ana.service.id);

    await servicesApi(ctx.app, ana.session)
      .update(service.id, serviceUpdateBody(service, { durationMinutes: 90 }))
      .expect(200);
    const read = await readAppointment(ctx, ana.session, created.body.id);

    expect(read.endsAt).toBe('2026-12-01T14:00:00.000Z');
  });

  it('AC-0014-137 ignores a status and a source in the body and stores the appointment as scheduled', async () => {
    const response = await asAna()
      .create(body(at10, {}, { status: 'confirmed', source: 'public_link' }))
      .expect(201);

    expect(response.body).toMatchObject({
      endsAt: '2026-12-01T14:00:00.000Z',
      status: 'scheduled',
    });
    const row = await appointmentRow(ctx.pool, response.body.id);
    expect(row?.status).toBe('scheduled');
  });
});

describe('validation', () => {
  const expectInvalid = async (
    requestBody: Record<string, unknown>,
    error: string,
    field: string,
  ) => {
    const response = await asAna().create(requestBody).expect(422);

    expect(response.body).toEqual({ error, field });
    expect(await countAppointments(ctx.pool, ana.session.tenantId)).toBe(0);
  };

  it('AC-0014-03 rejects a missing clientId with appointmentClient.required', async () => {
    await expectInvalid(
      body(at10, {}, { clientId: undefined }),
      'appointmentClient.required',
      'clientId',
    );
  });

  it('AC-0014-04 rejects a clientId that is not a well-formed id with appointmentClient.invalid', async () => {
    await expectInvalid(
      body(at10, {}, { clientId: 'abc' }),
      'appointmentClient.invalid',
      'clientId',
    );
  });

  it('AC-0014-05 rejects a missing serviceId with appointmentService.required', async () => {
    await expectInvalid(
      body(at10, {}, { serviceId: undefined }),
      'appointmentService.required',
      'serviceId',
    );
  });

  it('AC-0014-06 rejects a serviceId that is not a well-formed id with appointmentService.invalid', async () => {
    await expectInvalid(
      body(at10, {}, { serviceId: 'abc' }),
      'appointmentService.invalid',
      'serviceId',
    );
  });

  it('AC-0014-07 rejects a missing startsAt with appointmentStart.required', async () => {
    await expectInvalid(
      body(at10, {}, { startsAt: undefined }),
      'appointmentStart.required',
      'startsAt',
    );
  });

  it('AC-0014-08 rejects a start without an offset with appointmentStart.invalid', async () => {
    await expectInvalid(
      body('2026-12-01T10:00:00', { endsAt: at11 }),
      'appointmentStart.invalid',
      'startsAt',
    );
  });

  it('AC-0014-09 rejects a start on a day that does not exist with appointmentStart.invalid', async () => {
    await expectInvalid(
      body('2026-02-30T10:00:00-03:00', { endsAt: at11 }),
      'appointmentStart.invalid',
      'startsAt',
    );
  });

  it('AC-0014-10 answers the first failure in contract order: the client before the start', async () => {
    await expectInvalid(
      body(at10, {}, { clientId: undefined, startsAt: undefined }),
      'appointmentClient.required',
      'clientId',
    );
  });

  it('AC-0014-98 rejects a start with seconds with appointmentStart.invalid', async () => {
    await expectInvalid(
      body('2026-12-01T10:00:30-03:00', { endsAt: at11 }),
      'appointmentStart.invalid',
      'startsAt',
    );
  });

  it('AC-0014-141 rejects a missing endsAt with appointmentEnd.required', async () => {
    await expectInvalid(
      body(at10, {}, { endsAt: undefined }),
      'appointmentEnd.required',
      'endsAt',
    );
  });

  it('AC-0014-142 rejects an end with seconds with appointmentEnd.invalid', async () => {
    await expectInvalid(
      body(at10, { endsAt: '2026-12-01T11:00:30-03:00' }),
      'appointmentEnd.invalid',
      'endsAt',
    );
  });

  it('AC-0014-143 rejects an end equal to the start with appointmentDuration.invalid', async () => {
    await expectInvalid(
      body(at10, { endsAt: at10 }),
      'appointmentDuration.invalid',
      'endsAt',
    );
  });

  it('AC-0014-144 rejects an end more than 24 hours after the start with appointmentDuration.invalid', async () => {
    await expectInvalid(
      body(at10, { endsAt: '2026-12-02T10:01:00-03:00' }),
      'appointmentDuration.invalid',
      'endsAt',
    );
  });

  it('AC-0014-145 accepts an end exactly 24 hours after the start', async () => {
    await asAna()
      .create(body(at10, { endsAt: '2026-12-02T10:00:00-03:00' }))
      .expect(201);
  });

  it('AC-0014-147 rejects notes of 2001 characters with appointmentNotes.invalid', async () => {
    await expectInvalid(
      body(at10, { notes: 'a'.repeat(2001) }),
      'appointmentNotes.invalid',
      'notes',
    );
  });
});

describe('client and service', () => {
  it('AC-0014-11 answers 404 client.not-found to a well-formed id that matches no client', async () => {
    const response = await asAna()
      .create(body(at10, {}, { clientId: randomUUID() }))
      .expect(404);

    expect(response.body).toEqual({
      error: 'client.not-found',
      field: 'clientId',
    });
    expect(await countAppointments(ctx.pool, ana.session.tenantId)).toBe(0);
  });

  it("AC-0014-12 answers 404 client.not-found to another tenant's client and stores nothing", async () => {
    const caio = await createClientVia(
      ctx,
      bia.session,
      await defaultTemplate(ctx, bia.session),
      { name: 'Caio Reis', email: 'caio@example.com' },
    );

    const response = await asAna()
      .create(body(at10, {}, { clientId: caio.id }))
      .expect(404);

    expect(response.body).toEqual({
      error: 'client.not-found',
      field: 'clientId',
    });
    expect(await countAppointments(ctx.pool, ana.session.tenantId)).toBe(0);
    expect(await countAppointments(ctx.pool, bia.session.tenantId)).toBe(0);
  });

  it("AC-0014-13 answers 404 service.not-found to another tenant's service and stores nothing", async () => {
    const massagem = await createServiceVia(
      ctx,
      bia.session,
      await defaultServiceTemplate(ctx, bia.session),
      { name: 'Massagem' },
    );

    const response = await asAna()
      .create(body(at10, {}, { serviceId: massagem.id }))
      .expect(404);

    expect(response.body).toEqual({
      error: 'service.not-found',
      field: 'serviceId',
    });
    expect(await countAppointments(ctx.pool, ana.session.tenantId)).toBe(0);
    expect(await countAppointments(ctx.pool, bia.session.tenantId)).toBe(0);
  });

  it('AC-0014-14 answers 409 client.inactive to an inactive client', async () => {
    const davi = await createClientVia(
      ctx,
      ana.session,
      await defaultTemplate(ctx, ana.session),
      { name: 'Davi Melo', email: 'davi@example.com' },
    );
    await clientsApi(ctx.app, ana.session).inactivate(davi.id).expect(200);

    const response = await asAna()
      .create(body(at10, {}, { clientId: davi.id }))
      .expect(409);

    expect(response.body).toEqual({
      error: 'client.inactive',
      field: 'clientId',
    });
    expect(await countAppointments(ctx.pool, ana.session.tenantId)).toBe(0);
  });

  it('AC-0014-15 answers 409 service.inactive to an archived service', async () => {
    const antiga = await createServiceVia(
      ctx,
      ana.session,
      await defaultServiceTemplate(ctx, ana.session),
      { name: 'Avaliação antiga' },
    );
    await servicesApi(ctx.app, ana.session).inactivate(antiga.id).expect(200);

    const response = await asAna()
      .create(body(at10, {}, { serviceId: antiga.id }))
      .expect(409);

    expect(response.body).toEqual({
      error: 'service.inactive',
      field: 'serviceId',
    });
    expect(await countAppointments(ctx.pool, ana.session.tenantId)).toBe(0);
  });

  it('AC-0014-20 answers client.inactive before appointment.conflict', async () => {
    await seedTenAm();
    const davi = await createClientVia(
      ctx,
      ana.session,
      await defaultTemplate(ctx, ana.session),
      { name: 'Davi Melo', email: 'davi@example.com' },
    );
    await clientsApi(ctx.app, ana.session).inactivate(davi.id).expect(200);

    const response = await asAna()
      .create(body(at10, {}, { clientId: davi.id }))
      .expect(409);

    expect(response.body).toEqual({
      error: 'client.inactive',
      field: 'clientId',
    });
  });
});

describe('conflicts', () => {
  it('AC-0014-16 refuses an overlapping appointment with 409 appointment.conflict and stores nothing more', async () => {
    await seedTenAm();

    const response = await asAna()
      .create(body('2026-12-01T10:30:00-03:00'))
      .expect(409);

    expect(response.body).toEqual({
      error: 'appointment.conflict',
      field: 'startsAt',
    });
    expect(await countAppointments(ctx.pool, ana.session.tenantId)).toBe(1);
  });

  it('AC-0014-17 refuses a longer appointment that starts before and covers an existing one', async () => {
    await seedTenAm();
    const longa = await createServiceVia(
      ctx,
      ana.session,
      await defaultServiceTemplate(ctx, ana.session),
      { name: 'Sessão longa', durationMinutes: 180 },
    );

    const response = await asAna()
      .create(
        body(
          '2026-12-01T09:00:00-03:00',
          { minutes: 180 },
          { serviceId: longa.id },
        ),
      )
      .expect(409);

    expect(response.body).toEqual({
      error: 'appointment.conflict',
      field: 'startsAt',
    });
  });

  it('AC-0014-18 stores exactly one of two create requests in flight at the same moment', async () => {
    // one listening server, so both requests are in flight on it together
    const server = ctx.app.getHttpServer();
    if (!server.listening) {
      await new Promise<void>((resolve) => server.listen(0, resolve));
    }

    const [first, second] = await Promise.all([
      asAna().create(body('2026-12-01T10:00:00-03:00')),
      asAna().create(body('2026-12-01T10:30:00-03:00')),
    ]);

    expect([first.status, second.status].sort()).toEqual([201, 409]);
    const refused = first.status === 409 ? first : second;
    expect(refused.body).toEqual({
      error: 'appointment.conflict',
      field: 'startsAt',
    });
    expect(
      await countAppointmentsStartingBetween(
        ctx.pool,
        ana.session.tenantId,
        '2026-12-01T00:00:00-03:00',
        '2026-12-02T00:00:00-03:00',
      ),
    ).toBe(1);
  });

  it('AC-0014-18 answers 409, not a deadlock, when both inserts reach the database at the same instant', async () => {
    const server = ctx.app.getHttpServer();
    if (!server.listening) {
      await new Promise<void>((resolve) => server.listen(0, resolve));
    }

    // a gate inside the database: inserts wait at it and are let go together.
    // Own connection, because the app's pool has only two.
    const gate = new Client({
      connectionString: ctx.pool.options.connectionString,
    });
    await gate.connect();

    try {
      await gate.query(`
        create function test_insert_gate() returns trigger language plpgsql as $$
        begin
          perform pg_advisory_xact_lock_shared(1418);
          return new;
        end $$;
        create trigger test_insert_gate before insert on appointments
          for each row execute function test_insert_gate();
      `);

      for (let day = 1; day <= 28; day++) {
        const start = `2027-02-${String(day).padStart(2, '0')}T10:00:00-03:00`;
        await gate.query('select pg_advisory_lock(1418)');
        const requests = Promise.all([
          asAna().create(body(start)),
          asAna().create(body(start)),
        ]);
        await vi.waitFor(async () => {
          const { rows } = await gate.query<{ waiting: number }>(
            `select count(*)::int as waiting from pg_locks
             where locktype = 'advisory' and not granted`,
          );
          expect(rows[0].waiting).toBe(2);
        });
        await gate.query('select pg_advisory_unlock(1418)');

        const statuses = (await requests).map(({ status }) => status);
        expect(statuses.sort(), start).toEqual([201, 409]);
      }
    } finally {
      await gate.query('select pg_advisory_unlock_all()');
      await gate.query('drop function if exists test_insert_gate() cascade');
      await gate.end();
    }
  }, 60_000);

  it("AC-0014-19 lets another tenant's appointment at the same time stand", async () => {
    await seedAppointment(ctx.pool, {
      tenantId: bia.session.tenantId,
      ...bia.party,
      startsAt: at10,
      endsAt: at11,
    });

    await asAna().create(body(at10)).expect(201);
  });

  it('AC-0014-95 accepts an appointment that starts when another ends', async () => {
    await seedTenAm();

    await asAna().create(body(at11)).expect(201);
  });

  it('AC-0014-96 accepts an appointment that ends when another starts', async () => {
    await seedTenAm();

    await asAna().create(body('2026-12-01T09:00:00-03:00')).expect(201);
  });
});
