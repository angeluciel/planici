import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestApp, type TestContext } from '../setup/test-app.js';
import { signUpOwner } from '../utils/forms-fixtures.js';
import {
  appointmentBody,
  appointmentsApi,
  countAppointments,
  createAppointmentVia,
  setUpAgenda,
  type Agenda,
} from '../utils/appointments-fixtures.js';

// E-appt-tenancy: authentication, tenant context and isolation (SPEC-0014 plan, Tests)

let ctx: TestContext;
let ana: Agenda;
let bia: Agenda;

const DAY = {
  from: '2026-12-01T00:00:00-03:00',
  to: '2026-12-02T00:00:00-03:00',
};
const at10 = '2026-12-01T10:00:00-03:00';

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

const asAna = () => appointmentsApi(ctx.app, ana.session);
const suspendAna = () =>
  ctx.pool.query("update tenants set status = 'suspended' where id = $1", [
    ana.session.tenantId,
  ]);

describe('list', () => {
  it('AC-0014-21 answers 401 to a list without an access token', async () => {
    await appointmentsApi(ctx.app, { tenantId: ana.session.tenantId })
      .list(DAY)
      .expect(401);
  });

  it('AC-0014-22 answers 400 tenant.required to a list without a tenant context', async () => {
    const response = await appointmentsApi(ctx.app, {
      token: ana.session.token,
    })
      .list(DAY)
      .expect(400);

    expect(response.body).toEqual({ error: 'tenant.required' });
  });

  it('AC-0014-24 answers 403 tenant.inactive to a list of a suspended tenant', async () => {
    await suspendAna();

    const response = await asAna().list(DAY).expect(403);

    expect(response.body).toEqual({ error: 'tenant.inactive' });
  });

  it('AC-0014-29 lists only the appointments of the caller tenant', async () => {
    const mine = await createAppointmentVia(ctx, ana.session, ana.party, at10);
    await createAppointmentVia(ctx, bia.session, bia.party, at10);

    const response = await asAna().list(DAY).expect(200);

    expect(
      response.body.appointments.map((item: { id: string }) => item.id),
    ).toEqual([mine.id]);
  });

  it('AC-0014-110 answers 404 tenant.not-found to a list by a user who is not a member', async () => {
    await createAppointmentVia(ctx, ana.session, ana.party, at10);

    const response = await appointmentsApi(ctx.app, {
      token: bia.session.token,
      tenantId: ana.session.tenantId,
    })
      .list(DAY)
      .expect(404);

    expect(response.body).toEqual({ error: 'tenant.not-found' });
  });
});

describe('create', () => {
  it('AC-0014-23 answers 404 tenant.not-found to a create by a user who is not a member and stores nothing', async () => {
    const response = await appointmentsApi(ctx.app, {
      token: bia.session.token,
      tenantId: ana.session.tenantId,
    })
      .create(appointmentBody(ana.party, at10))
      .expect(404);

    expect(response.body).toEqual({ error: 'tenant.not-found' });
    expect(await countAppointments(ctx.pool, ana.session.tenantId)).toBe(0);
  });

  it('AC-0014-106 answers 401 to a create without an access token and stores nothing', async () => {
    await appointmentsApi(ctx.app, { tenantId: ana.session.tenantId })
      .create(appointmentBody(ana.party, at10))
      .expect(401);

    expect(await countAppointments(ctx.pool, ana.session.tenantId)).toBe(0);
  });

  it('AC-0014-107 answers 403 tenant.inactive to a create in a suspended tenant and stores nothing', async () => {
    await suspendAna();

    const response = await asAna()
      .create(appointmentBody(ana.party, at10))
      .expect(403);

    expect(response.body).toEqual({ error: 'tenant.inactive' });
    expect(await countAppointments(ctx.pool, ana.session.tenantId)).toBe(0);
  });

  it('AC-0014-108 answers 400 tenant.required to a create without a tenant context and stores nothing', async () => {
    const response = await appointmentsApi(ctx.app, {
      token: ana.session.token,
    })
      .create(appointmentBody(ana.party, at10))
      .expect(400);

    expect(response.body).toEqual({ error: 'tenant.required' });
    expect(await countAppointments(ctx.pool, ana.session.tenantId)).toBe(0);
  });
});

describe('read', () => {
  it('AC-0014-105 answers 401 to a read without an access token', async () => {
    const created = await createAppointmentVia(
      ctx,
      ana.session,
      ana.party,
      at10,
    );

    await appointmentsApi(ctx.app, { tenantId: ana.session.tenantId })
      .read(created.id)
      .expect(401);
  });

  it('AC-0014-109 answers 400 tenant.required to a read without a tenant context', async () => {
    const created = await createAppointmentVia(
      ctx,
      ana.session,
      ana.party,
      at10,
    );

    const response = await appointmentsApi(ctx.app, {
      token: ana.session.token,
    })
      .read(created.id)
      .expect(400);

    expect(response.body).toEqual({ error: 'tenant.required' });
  });
});
