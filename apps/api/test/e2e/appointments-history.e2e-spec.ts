import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { ServiceSummary } from '@planici/schemas';
import { createTestApp, type TestContext } from '../setup/test-app.js';
import { formsApi, signUpOwner } from '../utils/forms-fixtures.js';
import { createTemplate } from '../utils/records-fixtures.js';
import {
  clientRow,
  clientsApi,
  createClientVia,
  readClient,
} from '../utils/clients-fixtures.js';
import {
  createServiceVia,
  defaultServiceTemplate,
  readService,
  serviceRow,
  servicesApi,
} from '../utils/services-fixtures.js';
import {
  createAppointmentVia,
  setUpAgenda,
  type Agenda,
} from '../utils/appointments-fixtures.js';

// E-appt-history: history made real by appointments created through
// POST /v1/appointments (SPEC-0014 §2, "Dependencies and amendments"). No
// history fake is passed to the test app: the real adapters run.

let ctx: TestContext;
let ana: Agenda;
let bia: Agenda;

const at10 = '2026-12-01T10:00:00-03:00';

const asAnaClients = () => clientsApi(ctx.app, ana.session);
const asAnaServices = () => servicesApi(ctx.app, ana.session);
const asAnaForms = () => formsApi(ctx.app, ana.session);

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

const book = (startsAt = at10) =>
  createAppointmentVia(ctx, ana.session, ana.party, startsAt);

const serviceByName = (
  list: { body: { services: ServiceSummary[] } },
  name: string,
) => {
  const found = list.body.services.find((service) => service.name === name);
  if (!found) throw new Error(`the list has no service "${name}"`);
  return found;
};

// a client template "Ficha" with `names` as its clients' records
async function fichaWithClients(names: string[]) {
  const ficha = await createTemplate(ctx, ana.session, 'client', 'Ficha');
  const clients = [];
  for (const name of names) {
    clients.push(
      await createClientVia(ctx, ana.session, ficha, {
        name,
        email: `${name.toLowerCase().replace(/\s+/g, '.')}@example.com`,
      }),
    );
  }
  return { ficha, clients };
}

describe('client history', () => {
  it('AC-0014-40 refuses the delete of a client with an appointment with client.has-history and keeps the client', async () => {
    await book();

    const response = await asAnaClients()
      .remove(ana.client.id, { confirmName: 'Bia Lima' })
      .expect(409);

    expect(response.body).toEqual({ error: 'client.has-history' });
    expect(await clientRow(ctx.pool, ana.client.id)).not.toBeNull();
  });

  it('AC-0014-42 reads hasHistory true for a client with an appointment and false before it', async () => {
    expect((await readClient(ctx, ana.session, ana.client.id)).hasHistory).toBe(
      false,
    );

    await book();

    expect((await readClient(ctx, ana.session, ana.client.id)).hasHistory).toBe(
      true,
    );
  });

  it('AC-0014-123 offers inactivation of a client whose only history is an appointment (view page, API side)', async () => {
    await book();

    const read = await readClient(ctx, ana.session, ana.client.id);
    const inactivated = await asAnaClients()
      .inactivate(ana.client.id)
      .expect(200);

    expect(read.hasHistory).toBe(true);
    expect(inactivated.body.status).toBe('inactive');
  });

  it('AC-0014-124 refuses the delete with client.has-history once an appointment was created after the page was read (API side)', async () => {
    expect((await readClient(ctx, ana.session, ana.client.id)).hasHistory).toBe(
      false,
    );
    await book();

    const response = await asAnaClients()
      .remove(ana.client.id, { confirmName: 'Bia Lima' })
      .expect(409);

    expect(response.body).toEqual({ error: 'client.has-history' });
    expect((await readClient(ctx, ana.session, ana.client.id)).hasHistory).toBe(
      true,
    );
  });
});

describe('service history', () => {
  it('AC-0014-41 refuses the delete of a service with an appointment with service.has-history and keeps the service', async () => {
    await book();

    const response = await asAnaServices()
      .remove(ana.service.id, { confirmName: 'Sessão individual' })
      .expect(409);

    expect(response.body).toEqual({ error: 'service.has-history' });
    expect(await serviceRow(ctx.pool, ana.service.id)).not.toBeNull();
  });

  it('AC-0014-126 reads hasHistory true for a service with an appointment and false for one without', async () => {
    const avaliacao = await createServiceVia(
      ctx,
      ana.session,
      await defaultServiceTemplate(ctx, ana.session),
      { name: 'Avaliação' },
    );
    await book();

    expect(
      (await readService(ctx, ana.session, ana.service.id)).hasHistory,
    ).toBe(true);
    expect((await readService(ctx, ana.session, avaliacao.id)).hasHistory).toBe(
      false,
    );
  });

  it('AC-0014-130 lists hasHistory true for a service with an appointment and false for one without', async () => {
    const template = await defaultServiceTemplate(ctx, ana.session);
    const peeling = await createServiceVia(ctx, ana.session, template, {
      name: 'Peeling',
    });
    await createServiceVia(ctx, ana.session, template, { name: 'Facial' });
    await createAppointmentVia(
      ctx,
      ana.session,
      { clientId: ana.client.id, serviceId: peeling.id },
      at10,
    );

    const list = await asAnaServices().list().expect(200);

    expect(serviceByName(list, 'Peeling').hasHistory).toBe(true);
    expect(serviceByName(list, 'Facial').hasHistory).toBe(false);
  });

  it('AC-0014-125 offers archiving of a service whose only history is an appointment (view page, API side)', async () => {
    await book();

    const read = await readService(ctx, ana.session, ana.service.id);
    const archived = await asAnaServices()
      .inactivate(ana.service.id)
      .expect(200);

    expect(read.hasHistory).toBe(true);
    expect(archived.body.status).toBe('inactive');
  });

  it('AC-0014-127 refuses the delete with service.has-history once an appointment was created after the page was read (API side)', async () => {
    expect(
      (await readService(ctx, ana.session, ana.service.id)).hasHistory,
    ).toBe(false);
    await book();

    const response = await asAnaServices()
      .remove(ana.service.id, { confirmName: 'Sessão individual' })
      .expect(409);

    expect(response.body).toEqual({ error: 'service.has-history' });
    expect(
      (await readService(ctx, ana.session, ana.service.id)).hasHistory,
    ).toBe(true);
  });

  it('AC-0014-128 lists an active service with an appointment as hasHistory true (narrow row, API side)', async () => {
    const peeling = await createServiceVia(
      ctx,
      ana.session,
      await defaultServiceTemplate(ctx, ana.session),
      { name: 'Peeling' },
    );
    await createAppointmentVia(
      ctx,
      ana.session,
      { clientId: ana.client.id, serviceId: peeling.id },
      at10,
    );

    const list = await asAnaServices().list({ status: 'active' }).expect(200);

    expect(serviceByName(list, 'Peeling')).toMatchObject({
      status: 'active',
      hasHistory: true,
    });
  });

  it('AC-0014-129 answers 409 service.has-history to the delete of a service booked after the list was read (narrow dialog, API side)', async () => {
    const facial = await createServiceVia(
      ctx,
      ana.session,
      await defaultServiceTemplate(ctx, ana.session),
      { name: 'Facial' },
    );
    const before = await asAnaServices().list().expect(200);
    expect(serviceByName(before, 'Facial').hasHistory).toBe(false);
    await createAppointmentVia(
      ctx,
      ana.session,
      { clientId: ana.client.id, serviceId: facial.id },
      at10,
    );

    const response = await asAnaServices()
      .remove(facial.id, { confirmName: 'Facial' })
      .expect(409);

    expect(response.body).toEqual({ error: 'service.has-history' });
  });

  it('AC-0014-131 lists an archived service with an appointment as hasHistory true and refuses its delete (narrow row, API side)', async () => {
    const laser = await createServiceVia(
      ctx,
      ana.session,
      await defaultServiceTemplate(ctx, ana.session),
      { name: 'Laser antigo' },
    );
    await createAppointmentVia(
      ctx,
      ana.session,
      { clientId: ana.client.id, serviceId: laser.id },
      at10,
    );
    await asAnaServices().inactivate(laser.id).expect(200);

    const list = await asAnaServices().list({ status: 'inactive' }).expect(200);
    const response = await asAnaServices()
      .remove(laser.id, { confirmName: 'Laser antigo' })
      .expect(409);

    expect(serviceByName(list, 'Laser antigo')).toMatchObject({
      status: 'inactive',
      hasHistory: true,
    });
    expect(response.body).toEqual({ error: 'service.has-history' });
  });

  it('AC-0014-139 reads hasHistory true for a service whose only history is an appointment (details-page menu, API side)', async () => {
    await book();

    const read = await readService(ctx, ana.session, ana.service.id);

    expect(read.hasHistory).toBe(true);
  });
});

describe('client template history', () => {
  it('AC-0014-132 answers 409 form.records-have-history to the delete of a template whose client has an appointment and deletes nothing', async () => {
    const { ficha, clients } = await fichaWithClients(['Eva Nunes']);
    await createAppointmentVia(
      ctx,
      ana.session,
      { clientId: clients[0]!.id, serviceId: ana.service.id },
      at10,
    );

    const response = await asAnaForms()
      .remove(ficha.id, { deleteRecords: true, confirmName: 'Ficha' })
      .expect(409);

    expect(response.body).toEqual({ error: 'form.records-have-history' });
    await asAnaForms().read(ficha.id).expect(200);
    expect(await clientRow(ctx.pool, clients[0]!.id)).not.toBeNull();
  });

  it('AC-0014-133 reports recordsWithHistory 1 on the read of a template whose client has an appointment (delete dialog, API side)', async () => {
    const { ficha, clients } = await fichaWithClients(['Eva Nunes']);
    await createAppointmentVia(
      ctx,
      ana.session,
      { clientId: clients[0]!.id, serviceId: ana.service.id },
      at10,
    );

    const response = await asAnaForms().read(ficha.id).expect(200);

    expect(response.body.recordsWithHistory).toBe(1);
  });

  it('AC-0014-134 reports recordCount 3 and recordsWithHistory 1 on the read and the list of a template with 3 clients, one with an appointment', async () => {
    const { ficha, clients } = await fichaWithClients([
      'Eva Nunes',
      'Gil Prado',
      'Hana Reis',
    ]);
    await createAppointmentVia(
      ctx,
      ana.session,
      { clientId: clients[0]!.id, serviceId: ana.service.id },
      at10,
    );

    const read = await asAnaForms().read(ficha.id).expect(200);
    const list = await asAnaForms().list({ type: 'client' }).expect(200);

    expect(read.body).toMatchObject({ recordCount: 3, recordsWithHistory: 1 });
    expect(
      list.body.forms.find((item: { id: string }) => item.id === ficha.id),
    ).toMatchObject({ recordCount: 3, recordsWithHistory: 1 });
  });
});

describe('tenant isolation (RN-02)', () => {
  it('AC-0014-42 (RN-02) an appointment of "studio-bia" sets no hasHistory or recordsWithHistory in "studio-ana"', async () => {
    const { ficha } = await fichaWithClients(['Eva Nunes']);
    // the appointment is real, so the readers have something to wrongly count
    await createAppointmentVia(ctx, bia.session, bia.party, at10);

    const client = await readClient(ctx, ana.session, ana.client.id);
    const service = await readService(ctx, ana.session, ana.service.id);
    const template = await asAnaForms().read(ficha.id).expect(200);
    const services = await asAnaServices().list().expect(200);

    expect(client.hasHistory).toBe(false);
    expect(service.hasHistory).toBe(false);
    expect(serviceByName(services, 'Sessão individual').hasHistory).toBe(false);
    expect(template.body).toMatchObject({
      recordCount: 1,
      recordsWithHistory: 0,
    });
    await asAnaClients()
      .remove(ana.client.id, { confirmName: 'Bia Lima' })
      .expect(204);
    await asAnaServices()
      .remove(ana.service.id, { confirmName: 'Sessão individual' })
      .expect(204);
  });
});
