import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

// The list cursor of SPEC-0014 plan, API, List: `<payload>.<mac>`, both
// base64url. The payload is the JSON { r, s, i }: `r` a hash of the range
// (from, to) the cursor was issued for, `s` the exact `starts_at` text of the
// last row (microseconds included) and `i` its id. The mac is HMAC-SHA256 of
// the payload string. The key comes from `deriveCursorKey` with the context
// 'planici:appointments-cursor:v1'.

export type AppointmentCursorPosition = {
  startsAt: string;
  id: string;
};

export type AppointmentRange = { from: string; to: string };

/** Binds a cursor to the range it was issued for, by instant, not by text. */
function rangeHash(range: AppointmentRange): string {
  return createHash('sha256')
    .update(`${Date.parse(range.from)}|${Date.parse(range.to)}`)
    .digest('base64url');
}

function sign(key: Buffer, payload: string): Buffer {
  return createHmac('sha256', key).update(payload).digest();
}

export function encodeAppointmentCursor(
  key: Buffer,
  range: AppointmentRange,
  last: AppointmentCursorPosition,
): string {
  const payload = Buffer.from(
    JSON.stringify({ r: rangeHash(range), s: last.startsAt, i: last.id }),
  ).toString('base64url');

  return `${payload}.${sign(key, payload).toString('base64url')}`;
}

/**
 * The position a cursor stands for, or null when it is malformed, was not
 * signed with `key`, or was issued for another range (-> 422 `cursor.invalid`).
 */
export function decodeAppointmentCursor(
  key: Buffer,
  cursor: string,
  range: AppointmentRange,
): AppointmentCursorPosition | null {
  const parts = cursor.split('.');
  if (parts.length !== 2) return null;

  const [payload, mac] = parts as [string, string];
  if (payload === '' || mac === '') return null;

  const given = Buffer.from(mac, 'base64url');
  const expected = sign(key, payload);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return null;
  }

  let data: unknown;
  try {
    data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch {
    return null;
  }

  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return null;
  }
  const { r, s, i } = data as Record<string, unknown>;
  if (typeof r !== 'string' || typeof s !== 'string' || typeof i !== 'string') {
    return null;
  }
  if (r !== rangeHash(range)) return null;
  // a signed cursor is ours, but keep the values inert in the keyset query
  if (Number.isNaN(Date.parse(s)) || !/^[0-9a-f-]{36}$/i.test(i)) return null;

  return { startsAt: s, id: i };
}
