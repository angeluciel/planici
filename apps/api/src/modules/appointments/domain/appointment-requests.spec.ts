import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  APPOINTMENT_ERROR_CODES,
  APPOINTMENT_MAX_DURATION_MINUTES,
  APPOINTMENT_NOTES_MAX_LENGTH,
  APPOINTMENT_RANGE_MAX_DAYS,
  AppointmentCreateRequestSchema,
  AppointmentIdSchema,
  AppointmentListQuerySchema,
  AppointmentListItemSchema,
  AppointmentSchema,
} from '@planici/schemas';
import type { ZodType } from 'zod';
import { ValidationError, ZodBody } from '@shared/http/zod-validation.pipe.js';

// U-areq: the appointment schemas of packages/schemas through ZodBody, the pipe
// the controllers use (SPEC-0014 §6, §7 and plan, Contracts).

type First = { status: number; code: string; field: string | undefined };

// what the pipe throws for the first issue; fails when the body is accepted
function reject(schema: ZodType, body: unknown): First {
  try {
    new ZodBody(schema).transform(body);
  } catch (error) {
    if (error instanceof ValidationError) {
      return { status: error.status, code: error.code, field: error.field };
    }
    throw error;
  }
  throw new Error('the body was accepted');
}

const parse = <T extends ZodType>(schema: T, body: unknown): T['_output'] =>
  new ZodBody(schema).transform(body);

const expected = (code: string, field: string): First => ({
  status: 422,
  code,
  field,
});

const valid = {
  clientId: randomUUID(),
  serviceId: randomUUID(),
  startsAt: '2026-12-01T10:00:00-03:00',
  endsAt: '2026-12-01T11:00:00-03:00',
};

const without = (key: keyof typeof valid) => {
  const { [key]: _omitted, ...rest } = valid;
  return rest;
};

describe('constants and error codes', () => {
  it('lists the appointment error codes of §6, each once', () => {
    expect(APPOINTMENT_ERROR_CODES).toEqual([
      'appointmentClient.required',
      'appointmentClient.invalid',
      'appointmentService.required',
      'appointmentService.invalid',
      'appointmentStart.required',
      'appointmentStart.invalid',
      'appointmentEnd.required',
      'appointmentEnd.invalid',
      'appointmentDuration.invalid',
      'appointmentNotes.invalid',
      'client.not-found',
      'client.inactive',
      'service.not-found',
      'service.inactive',
      'appointment.conflict',
      'appointment.not-found',
      'appointmentFrom.required',
      'appointmentFrom.invalid',
      'appointmentTo.required',
      'appointmentTo.invalid',
      'appointmentRange.invalid',
      'limit.invalid',
      'cursor.invalid',
    ]);
    expect(new Set(APPOINTMENT_ERROR_CODES).size).toBe(
      APPOINTMENT_ERROR_CODES.length,
    );
  });

  it('R5, R12, R17 fixes the limits', () => {
    expect(APPOINTMENT_NOTES_MAX_LENGTH).toBe(2000);
    expect(APPOINTMENT_MAX_DURATION_MINUTES).toBe(1440);
    expect(APPOINTMENT_RANGE_MAX_DAYS).toBe(31);
  });
});

describe('appointment id', () => {
  it('accepts a uuid', () => {
    const id = randomUUID();
    expect(AppointmentIdSchema.parse(id)).toBe(id);
  });

  it('AC-0014-37 rejects a malformed id with appointment.not-found', () => {
    const result = AppointmentIdSchema.safeParse('abc');
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe('appointment.not-found');
  });
});

describe('create request', () => {
  it('accepts a valid body and returns it without notes', () => {
    expect(parse(AppointmentCreateRequestSchema, valid)).toEqual(valid);
  });

  it('AC-0014-03 rejects a missing clientId', () => {
    expect(reject(AppointmentCreateRequestSchema, without('clientId'))).toEqual(
      expected('appointmentClient.required', 'clientId'),
    );
  });

  it('AC-0014-04 rejects a malformed clientId', () => {
    expect(
      reject(AppointmentCreateRequestSchema, { ...valid, clientId: 'abc' }),
    ).toEqual(expected('appointmentClient.invalid', 'clientId'));
    expect(
      reject(AppointmentCreateRequestSchema, { ...valid, clientId: 7 }),
    ).toEqual(expected('appointmentClient.invalid', 'clientId'));
  });

  it('AC-0014-05 rejects a missing serviceId', () => {
    expect(
      reject(AppointmentCreateRequestSchema, without('serviceId')),
    ).toEqual(expected('appointmentService.required', 'serviceId'));
  });

  it('AC-0014-06 rejects a malformed serviceId', () => {
    expect(
      reject(AppointmentCreateRequestSchema, { ...valid, serviceId: 'abc' }),
    ).toEqual(expected('appointmentService.invalid', 'serviceId'));
  });

  it('AC-0014-07 rejects a missing startsAt', () => {
    expect(reject(AppointmentCreateRequestSchema, without('startsAt'))).toEqual(
      expected('appointmentStart.required', 'startsAt'),
    );
  });

  it('AC-0014-08 rejects a start with no offset', () => {
    expect(
      reject(AppointmentCreateRequestSchema, {
        ...valid,
        startsAt: '2026-12-01T10:00:00',
      }),
    ).toEqual(expected('appointmentStart.invalid', 'startsAt'));
  });

  it('AC-0014-08 accepts Z and a numeric offset', () => {
    expect(
      parse(AppointmentCreateRequestSchema, {
        ...valid,
        startsAt: '2026-12-01T13:00:00Z',
        endsAt: '2026-12-01T14:00:00+00:00',
      }),
    ).toMatchObject({ startsAt: '2026-12-01T13:00:00Z' });
  });

  it('AC-0014-08 rejects text that is not a date-time', () => {
    for (const startsAt of ['tomorrow', '', null, 20261201, '2026-12-01']) {
      expect(
        reject(AppointmentCreateRequestSchema, { ...valid, startsAt }),
      ).toEqual(expected('appointmentStart.invalid', 'startsAt'));
    }
  });

  it('AC-0014-09 rejects a date that is not on the calendar', () => {
    expect(
      reject(AppointmentCreateRequestSchema, {
        ...valid,
        startsAt: '2026-02-30T10:00:00-03:00',
      }),
    ).toEqual(expected('appointmentStart.invalid', 'startsAt'));
  });

  it('AC-0014-09 accepts 29 February of a leap year only', () => {
    expect(
      parse(AppointmentCreateRequestSchema, {
        ...valid,
        startsAt: '2028-02-29T10:00:00-03:00',
        endsAt: '2028-02-29T11:00:00-03:00',
      }),
    ).toBeDefined();
    expect(
      reject(AppointmentCreateRequestSchema, {
        ...valid,
        startsAt: '2027-02-29T10:00:00-03:00',
      }),
    ).toEqual(expected('appointmentStart.invalid', 'startsAt'));
  });

  it('AC-0014-10 reports the client first when client and start are both missing', () => {
    expect(
      reject(AppointmentCreateRequestSchema, {
        serviceId: valid.serviceId,
        endsAt: valid.endsAt,
      }),
    ).toEqual(expected('appointmentClient.required', 'clientId'));
    expect(reject(AppointmentCreateRequestSchema, {})).toEqual(
      expected('appointmentClient.required', 'clientId'),
    );
  });

  it('AC-0014-10 follows the order client, service, start, end, duration, notes', () => {
    const bad = {
      clientId: 'x',
      serviceId: 'x',
      startsAt: 'x',
      endsAt: 'x',
      notes: 1,
    };
    expect(reject(AppointmentCreateRequestSchema, bad)).toEqual(
      expected('appointmentClient.invalid', 'clientId'),
    );
    expect(
      reject(AppointmentCreateRequestSchema, {
        ...bad,
        clientId: valid.clientId,
      }),
    ).toEqual(expected('appointmentService.invalid', 'serviceId'));
    expect(
      reject(AppointmentCreateRequestSchema, {
        ...bad,
        clientId: valid.clientId,
        serviceId: valid.serviceId,
      }),
    ).toEqual(expected('appointmentStart.invalid', 'startsAt'));
    expect(
      reject(AppointmentCreateRequestSchema, {
        ...valid,
        endsAt: 'x',
        notes: 1,
      }),
    ).toEqual(expected('appointmentEnd.invalid', 'endsAt'));
    expect(
      reject(AppointmentCreateRequestSchema, {
        ...valid,
        endsAt: valid.startsAt,
        notes: 1,
      }),
    ).toEqual(expected('appointmentDuration.invalid', 'endsAt'));
    expect(
      reject(AppointmentCreateRequestSchema, { ...valid, notes: 1 }),
    ).toEqual(expected('appointmentNotes.invalid', 'notes'));
  });

  it('AC-0014-98 rejects a start with seconds', () => {
    expect(
      reject(AppointmentCreateRequestSchema, {
        ...valid,
        startsAt: '2026-12-01T10:00:30-03:00',
      }),
    ).toEqual(expected('appointmentStart.invalid', 'startsAt'));
  });

  it('AC-0014-98 rejects a start with a fraction of a second, and accepts a zero fraction', () => {
    expect(
      reject(AppointmentCreateRequestSchema, {
        ...valid,
        startsAt: '2026-12-01T10:00:00.500-03:00',
      }),
    ).toEqual(expected('appointmentStart.invalid', 'startsAt'));
    expect(
      parse(AppointmentCreateRequestSchema, {
        ...valid,
        startsAt: '2026-12-01T10:00:00.000-03:00',
      }),
    ).toBeDefined();
  });

  it('AC-0014-141 rejects a missing endsAt', () => {
    expect(reject(AppointmentCreateRequestSchema, without('endsAt'))).toEqual(
      expected('appointmentEnd.required', 'endsAt'),
    );
  });

  it('AC-0014-142 rejects an end with seconds', () => {
    expect(
      reject(AppointmentCreateRequestSchema, {
        ...valid,
        startsAt: '2026-12-01T10:00:00-03:00',
        endsAt: '2026-12-01T11:00:30-03:00',
      }),
    ).toEqual(expected('appointmentEnd.invalid', 'endsAt'));
  });

  it('AC-0014-142 rejects an end with no offset', () => {
    expect(
      reject(AppointmentCreateRequestSchema, {
        ...valid,
        endsAt: '2026-12-01T11:00:00',
      }),
    ).toEqual(expected('appointmentEnd.invalid', 'endsAt'));
  });

  it('AC-0014-143 rejects an end equal to the start', () => {
    expect(
      reject(AppointmentCreateRequestSchema, {
        ...valid,
        endsAt: valid.startsAt,
      }),
    ).toEqual(expected('appointmentDuration.invalid', 'endsAt'));
  });

  it('AC-0014-143 rejects an end before the start', () => {
    expect(
      reject(AppointmentCreateRequestSchema, {
        ...valid,
        endsAt: '2026-12-01T09:59:00-03:00',
      }),
    ).toEqual(expected('appointmentDuration.invalid', 'endsAt'));
  });

  it('AC-0014-143 compares instants, not text, across offsets', () => {
    expect(
      reject(AppointmentCreateRequestSchema, {
        ...valid,
        startsAt: '2026-12-01T10:00:00-03:00',
        endsAt: '2026-12-01T12:00:00Z',
      }),
    ).toEqual(expected('appointmentDuration.invalid', 'endsAt'));
  });

  it('AC-0014-144 rejects a length of 24 hours and one minute', () => {
    expect(
      reject(AppointmentCreateRequestSchema, {
        ...valid,
        endsAt: '2026-12-02T10:01:00-03:00',
      }),
    ).toEqual(expected('appointmentDuration.invalid', 'endsAt'));
  });

  it('AC-0014-145 accepts a length of exactly 24 hours', () => {
    expect(
      parse(AppointmentCreateRequestSchema, {
        ...valid,
        endsAt: '2026-12-02T10:00:00-03:00',
      }),
    ).toBeDefined();
  });

  it('AC-0014-146 accepts an end that differs from the service duration', () => {
    expect(
      parse(AppointmentCreateRequestSchema, {
        ...valid,
        endsAt: '2026-12-01T10:45:00-03:00',
      }),
    ).toMatchObject({ endsAt: '2026-12-01T10:45:00-03:00' });
  });

  it('AC-0014-147 accepts 2000 characters and rejects 2001', () => {
    const ok = parse(AppointmentCreateRequestSchema, {
      ...valid,
      notes: 'a'.repeat(2000),
    });
    expect(ok.notes).toHaveLength(2000);
    expect(
      reject(AppointmentCreateRequestSchema, {
        ...valid,
        notes: 'a'.repeat(2001),
      }),
    ).toEqual(expected('appointmentNotes.invalid', 'notes'));
  });

  it('AC-0014-147 counts JavaScript string length, not code points', () => {
    expect(
      reject(AppointmentCreateRequestSchema, {
        ...valid,
        notes: '😀'.repeat(1001),
      }),
    ).toEqual(expected('appointmentNotes.invalid', 'notes'));
  });

  it('AC-0014-147 rejects notes that are not a text', () => {
    for (const notes of [7, null, {}, ['a']]) {
      expect(
        reject(AppointmentCreateRequestSchema, { ...valid, notes }),
      ).toEqual(expected('appointmentNotes.invalid', 'notes'));
    }
  });

  it('AC-0014-177 normalises empty notes to absent and keeps typed text as typed', () => {
    expect(
      parse(AppointmentCreateRequestSchema, { ...valid, notes: '' }).notes,
    ).toBeUndefined();
    expect(
      parse(AppointmentCreateRequestSchema, { ...valid, notes: '  oi \n' })
        .notes,
    ).toBe('  oi \n');
  });

  it('AC-0014-03 strips status, source and other unknown keys', () => {
    expect(
      parse(AppointmentCreateRequestSchema, {
        ...valid,
        status: 'confirmed',
        source: 'public',
        extra: 1,
      }),
    ).toEqual(valid);
  });
});

describe('list query', () => {
  const query = {
    from: '2026-12-01T00:00:00-03:00',
    to: '2026-12-02T00:00:00-03:00',
  };

  it('accepts a range and defaults the limit', () => {
    expect(parse(AppointmentListQuerySchema, query)).toEqual({
      ...query,
      limit: 50,
      after: undefined,
    });
  });

  it('AC-0014-174 accepts exactly 31 days and rejects 31 days and a minute', () => {
    expect(
      parse(AppointmentListQuerySchema, {
        from: '2026-12-01T00:00:00-03:00',
        to: '2027-01-01T00:00:00-03:00',
      }),
    ).toBeDefined();
    expect(
      reject(AppointmentListQuerySchema, {
        from: '2026-12-01T00:00:00-03:00',
        to: '2027-01-01T00:01:00-03:00',
      }),
    ).toEqual(expected('appointmentRange.invalid', 'to'));
  });

  it('reports a missing or malformed from and to', () => {
    expect(reject(AppointmentListQuerySchema, { to: query.to })).toEqual(
      expected('appointmentFrom.required', 'from'),
    );
    expect(
      reject(AppointmentListQuerySchema, { ...query, from: '2026-12-01' }),
    ).toEqual(expected('appointmentFrom.invalid', 'from'));
    expect(reject(AppointmentListQuerySchema, { from: query.from })).toEqual(
      expected('appointmentTo.required', 'to'),
    );
    expect(
      reject(AppointmentListQuerySchema, {
        ...query,
        to: '2026-12-02T00:00:00',
      }),
    ).toEqual(expected('appointmentTo.invalid', 'to'));
  });

  it('rejects an end that is not after the start', () => {
    expect(
      reject(AppointmentListQuerySchema, { ...query, to: query.from }),
    ).toEqual(expected('appointmentRange.invalid', 'to'));
    expect(
      reject(AppointmentListQuerySchema, {
        from: query.to,
        to: query.from,
      }),
    ).toEqual(expected('appointmentRange.invalid', 'to'));
  });

  it('checks from, to, range, limit, then after', () => {
    expect(
      reject(AppointmentListQuerySchema, {
        from: query.to,
        to: query.from,
        limit: '0',
        after: '',
      }),
    ).toEqual(expected('appointmentRange.invalid', 'to'));
    expect(
      reject(AppointmentListQuerySchema, { ...query, limit: '0', after: '' }),
    ).toEqual(expected('limit.invalid', 'limit'));
    expect(reject(AppointmentListQuerySchema, { ...query, after: '' })).toEqual(
      expected('cursor.invalid', 'after'),
    );
  });

  it('accepts limit and after', () => {
    expect(
      parse(AppointmentListQuerySchema, {
        ...query,
        limit: '10',
        after: 'abc',
      }),
    ).toEqual({ ...query, limit: 10, after: 'abc' });
  });
});

describe('response shapes', () => {
  const item = {
    id: randomUUID(),
    client: { id: randomUUID(), name: 'Bia Lima', status: 'active' },
    service: {
      id: randomUUID(),
      name: 'Sessão individual',
      durationMinutes: 60,
      status: 'inactive',
    },
    startsAt: '2026-12-01T13:00:00.000Z',
    endsAt: '2026-12-01T14:00:00.000Z',
    status: 'scheduled',
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedAt: '2026-12-01T09:00:00.000Z',
  };

  it('§7 tolerates a status it does not know', () => {
    expect(
      AppointmentSchema.parse({ ...item, status: 'cancelled', notes: null })
        .status,
    ).toBe('cancelled');
  });

  it('R17 leaves notes out of a list item', () => {
    expect(
      AppointmentListItemSchema.parse({ ...item, notes: 'secret' }),
    ).not.toHaveProperty('notes');
  });
});
