import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import type {
  AppointmentResponse,
  ClientResponse,
  ServiceResponse,
} from '@planici/schemas';
import type { Pool } from 'pg';
import request from 'supertest';
import type { TestContext } from '../setup/test-app.js';
import type { Session } from './forms-fixtures.js';
import { createClientVia, defaultTemplate } from './clients-fixtures.js';
import {
  createServiceVia,
  defaultServiceTemplate,
} from './services-fixtures.js';

/**
 * Fixtures for SPEC-0014 tests (plan, Tests). They build on the clients and
 * services fixtures, which are used unchanged: clients and services go through
 * their own APIs, appointments through `POST /v1/appointments`, bulk rows
 * straight into the database, stored rows are read with the pool.
 */

// ---------------------------------------------------------------------------
// the HTTP client

/** `/v1/appointments` calls for one caller and one active tenant. */
export function appointmentsApi(
  app: INestApplication,
  session: { token?: string; tenantId?: string },
) {
  const call = (method: 'get' | 'post', path: string, body?: object) => {
    let req = request(app.getHttpServer())[method](`/v1/appointments${path}`);
    if (session.token)
      req = req.set('Authorization', `Bearer ${session.token}`);
    if (session.tenantId) req = req.set('X-Tenant-Id', session.tenantId);
    return body === undefined ? req : req.send(body);
  };

  return {
    list: (query: Record<string, string> = {}) => call('get', '').query(query),
    create: (body: object) => call('post', '', body),
    read: (id: string) => call('get', `/${id}`),
  };
}

// ---------------------------------------------------------------------------
// request payload builders

/** `startsAt` plus `minutes`, as the UTC instant a create request carries. */
export function plusMinutes(startsAt: string, minutes: number): string {
  return new Date(Date.parse(startsAt) + minutes * 60_000).toISOString();
}

/** The UTC instant of an ISO date-time, as the API returns it. */
export function utc(instant: string): string {
  return new Date(instant).toISOString();
}

export type Party = { clientId: string; serviceId: string };

/**
 * A create request "at T" (SPEC-0014 §10 preamble): that client, that service,
 * `startsAt` T, `endsAt` T plus `minutes` (60, "Sessão individual") and no
 * notes. `overrides` replace any key; a key set to `undefined` is left out.
 */
export function appointmentBody(
  party: Party,
  startsAt: string,
  options: { minutes?: number; endsAt?: string; notes?: string } = {},
  overrides: Record<string, unknown> = {},
) {
  return {
    clientId: party.clientId,
    serviceId: party.serviceId,
    startsAt,
    endsAt: options.endsAt ?? plusMinutes(startsAt, options.minutes ?? 60),
    ...(options.notes === undefined ? {} : { notes: options.notes }),
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// tenants with a client and a service

export type Agenda = {
  session: Session;
  client: ClientResponse;
  service: ServiceResponse;
  party: Party;
};

/**
 * The preamble's tenant: the active client "Bia Lima" ("bia@example.com") and
 * the active service "Sessão individual" (60 minutes), both created through
 * their APIs on the default templates.
 */
export async function setUpAgenda(
  ctx: TestContext,
  session: Session,
  names: { client?: string; email?: string; service?: string } = {},
): Promise<Agenda> {
  const client = await createClientVia(
    ctx,
    session,
    await defaultTemplate(ctx, session),
    {
      name: names.client ?? 'Bia Lima',
      email: names.email ?? 'bia@example.com',
    },
  );
  const service = await createServiceVia(
    ctx,
    session,
    await defaultServiceTemplate(ctx, session),
    { name: names.service ?? 'Sessão individual', durationMinutes: 60 },
  );
  return {
    session,
    client,
    service,
    party: { clientId: client.id, serviceId: service.id },
  };
}

// ---------------------------------------------------------------------------
// appointments through the API

/**
 * Creates an appointment through `POST /v1/appointments` and returns it; fails
 * the test on any other status.
 */
export async function createAppointmentVia(
  ctx: TestContext,
  session: Session,
  party: Party,
  startsAt: string,
  options: { minutes?: number; endsAt?: string; notes?: string } = {},
): Promise<AppointmentResponse> {
  const response = await appointmentsApi(ctx.app, session)
    .create(appointmentBody(party, startsAt, options))
    .expect(201);
  return response.body as AppointmentResponse;
}

export async function readAppointment(
  ctx: TestContext,
  session: Session,
  id: string,
): Promise<AppointmentResponse> {
  const response = await appointmentsApi(ctx.app, session).read(id).expect(200);
  return response.body as AppointmentResponse;
}

// ---------------------------------------------------------------------------
// seeding with SQL

export type SeedAppointmentInput = Party & {
  tenantId: string;
  startsAt: string;
  endsAt?: string;
  /** 60 when `endsAt` is omitted. */
  minutes?: number;
};

/** One appointment written straight to the table, status `scheduled`. */
export async function seedAppointment(
  pool: Pool,
  input: SeedAppointmentInput,
): Promise<{ id: string }> {
  const id = randomUUID();
  await pool.query(
    `insert into appointments (id, tenant_id, client_id, service_id, starts_at, ends_at)
     values ($1, $2, $3, $4, $5::timestamptz, $6::timestamptz)`,
    [
      id,
      input.tenantId,
      input.clientId,
      input.serviceId,
      input.startsAt,
      input.endsAt ?? plusMinutes(input.startsAt, input.minutes ?? 60),
    ],
  );
  return { id };
}

/**
 * `count` back-to-back-free appointments written straight to the table: the
 * first at `firstStartsAt`, each one starting `everyMinutes` after the previous
 * one and lasting `lengthMinutes`.
 */
export async function seedAppointments(
  pool: Pool,
  input: Party & {
    tenantId: string;
    firstStartsAt: string;
    everyMinutes: number;
    lengthMinutes: number;
    count: number;
  },
): Promise<void> {
  await pool.query(
    `insert into appointments (id, tenant_id, client_id, service_id, starts_at, ends_at)
     select gen_random_uuid(), $1, $2::uuid, $3::uuid,
            $4::timestamptz + (n * $5::int) * interval '1 minute',
            $4::timestamptz + (n * $5::int + $6::int) * interval '1 minute'
       from generate_series(0, $7::int - 1) as n`,
    [
      input.tenantId,
      input.clientId,
      input.serviceId,
      input.firstStartsAt,
      input.everyMinutes,
      input.lengthMinutes,
      input.count,
    ],
  );
}

// ---------------------------------------------------------------------------
// reading stored rows back

export async function countAppointments(
  pool: Pool,
  tenantId: string,
): Promise<number> {
  const { rows } = await pool.query(
    'select count(*)::int as n from appointments where tenant_id = $1',
    [tenantId],
  );
  return rows[0].n as number;
}

/** Appointments of a tenant that start within [from, to). */
export async function countAppointmentsStartingBetween(
  pool: Pool,
  tenantId: string,
  from: string,
  to: string,
): Promise<number> {
  const { rows } = await pool.query(
    `select count(*)::int as n from appointments
      where tenant_id = $1 and starts_at >= $2::timestamptz and starts_at < $3::timestamptz`,
    [tenantId, from, to],
  );
  return rows[0].n as number;
}

/** The stored row of an appointment, or null. */
export async function appointmentRow(
  pool: Pool,
  appointmentId: string,
): Promise<Record<string, unknown> | null> {
  const { rows } = await pool.query(
    'select * from appointments where id = $1',
    [appointmentId],
  );
  return (rows[0] as Record<string, unknown> | undefined) ?? null;
}

/**
 * Every column of the stored appointment whose value holds `needle` (bytes for
 * a `bytea` column, text otherwise), plus how many rows were inspected, so a
 * test can tell "nothing found" from "nothing stored".
 */
export async function storedAppointmentMatching(
  pool: Pool,
  appointmentId: string,
  needle: string,
): Promise<{ rows: number; matches: string[] }> {
  const { rows } = await pool.query(
    'select * from appointments where id = $1',
    [appointmentId],
  );
  const bytes = Buffer.from(needle, 'utf8');
  const matches: string[] = [];
  for (const row of rows as Record<string, unknown>[]) {
    for (const [column, value] of Object.entries(row)) {
      const found = Buffer.isBuffer(value)
        ? value.includes(bytes)
        : String(value).includes(needle);
      if (found) matches.push(`appointments.${column}`);
    }
  }
  return { rows: rows.length, matches };
}
