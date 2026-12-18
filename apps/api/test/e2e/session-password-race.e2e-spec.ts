import type { AddressInfo } from 'node:net';
import { Logger } from '@nestjs/common';
import request from 'supertest';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import {
  REFRESH_TOKEN_REPOSITORY,
  type RefreshTokenRepository,
} from '@modules/auth/ports/repositories/refresh-token.repository.js';
import {
  USER_REPOSITORY,
  type UserRepository,
} from '@modules/auth/ports/repositories/user.repository.js';
import type { MailMessage } from '@modules/mail/mail.service.js';
import { PasswordHasher } from '@shared/crypto/password.hasher.js';
import { createTestApp, type TestContext } from '../setup/test-app.js';

// SPEC-0024: a sign-in or a renewal running while the password changes must not
// leave a live session. The order of the race is forced, not hoped for: a spy
// lets the real call run and then parks it until the test opens the gate.

const EMAIL = 'ana@example.com';
const OTHER_EMAIL = 'bia@example.com';
const OLD_PASSWORD = 'SenhaAntiga1!';
const NEW_PASSWORD = 'NovaSenha1!';
const WRONG_PASSWORD = 'SenhaErrada1!';

let ctx: TestContext;
let url: string;
let nextAddress = 1;

async function listen(context: TestContext): Promise<string> {
  await context.app.listen(0, '127.0.0.1');
  return `http://127.0.0.1:${(context.app.getHttpServer().address() as AddressInfo).port}`;
}

// every call comes from its own address so the per-IP throttler never interferes
const post = (path: string) =>
  request(url)
    .post(path)
    .set('X-Forwarded-For', `203.0.113.${nextAddress++ % 250}`);

const login = (email: string, password: string) =>
  post('/v1/auth/login').send({ provider: 'email', email, password });

const refresh = (refreshToken: string) =>
  post('/v1/auth/refresh').send({ refreshToken });

async function account(email: string) {
  const users = ctx.app.get<UserRepository>(USER_REPOSITORY);
  const hasher = ctx.app.get(PasswordHasher);

  return users.create(
    {
      email,
      slug: email.split('@')[0] ?? 'conta',
      name: 'Ana',
      surname: 'Souza',
      passwordHash: await hasher.hash(OLD_PASSWORD),
      emailVerified: true,
    },
    [],
  );
}

function tokenOf(message: MailMessage): string {
  const link = [...message.html.matchAll(/href="([^"]*)"/g)]
    .map((m) => (m[1] ?? '').replaceAll('&amp;', '&'))
    .find((href) => href.includes('reset-password'));
  const token = link ? new URL(link).searchParams.get('token') : null;
  if (!token) throw new Error('No token in the reset link');

  return token;
}

async function resetPassword(email: string): Promise<void> {
  ctx.mailer.clear();
  await post('/v1/auth/password/forgot').send({ email }).expect(202);
  const token = tokenOf(await ctx.mailer.waitFor(email));

  await post('/v1/auth/password/reset')
    .send({ token, password: NEW_PASSWORD })
    .expect(204);
}

async function signedIn(email: string, password = OLD_PASSWORD) {
  const response = await login(email, password).expect(200);

  return response.body as { accessToken: string; refreshToken: string };
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function until(condition: () => boolean, what: string): Promise<void> {
  const deadline = Date.now() + 10_000;
  while (!condition()) {
    if (Date.now() > deadline) throw new Error(`Timed out waiting for ${what}`);
    await pause(10);
  }
}

type Gate = { parked: () => number; open: () => void };

/**
 * Lets the real method run, then parks the caller until `open()` when `park`
 * says so. `park` receives how many matching calls came before.
 */
function gateAfter<T extends object, K extends keyof T & string>(
  target: T,
  method: K,
  park: (args: unknown[], result: unknown, seen: number) => boolean,
): Gate {
  const original = (target[method] as (...args: unknown[]) => unknown).bind(
    target,
  );
  let released!: () => void;
  const opened = new Promise<void>((resolve) => {
    released = resolve;
  });
  let seen = 0;
  let parked = 0;

  vi.spyOn(
    target as Record<string, (...args: unknown[]) => unknown>,
    method,
  ).mockImplementation(async (...args: unknown[]) => {
    const result = await original(...args);
    if (park(args, result, seen)) {
      seen += 1;
      parked += 1;
      await opened;
    }

    return result;
  });

  return { parked: () => parked, open: released };
}

// parks a password sign-in whose check passed for the old password
const parkSignIns = (limit = Number.POSITIVE_INFINITY) =>
  gateAfter(
    ctx.app.get(PasswordHasher),
    'verify',
    (args, result, seen) =>
      args[0] === OLD_PASSWORD && result === true && seen < limit,
  );

// parks a renewal right after it revoked the presented token as rotated
const parkRenewals = () =>
  gateAfter(
    ctx.app.get<RefreshTokenRepository>(REFRESH_TOKEN_REPOSITORY),
    'revoke',
    (args, result) => args[1] === 'rotated' && result === true,
  );

describe('sessions racing a password change', () => {
  beforeAll(async () => {
    ctx = await createTestApp();
    url = await listen(ctx);
  });

  beforeEach(async () => {
    await ctx.truncate();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    await ctx?.close();
  });

  it('AC-0024-01 a sign-in checked against the replaced password is refused', async () => {
    await account(EMAIL);
    const gate = parkSignIns();

    const signIn = login(EMAIL, OLD_PASSWORD).then((response) => response);
    await until(() => gate.parked() === 1, 'the sign-in to pass its check');
    await resetPassword(EMAIL);
    gate.open();
    const response = await signIn;

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      error: 'credentials.invalid',
      field: 'password',
    });
  });

  it('AC-0024-02 the refused sign-in does not lock the new password out', async () => {
    await account(EMAIL);
    for (let i = 0; i < 4; i += 1)
      await login(EMAIL, WRONG_PASSWORD).expect(401);
    const gate = parkSignIns();

    const signIn = login(EMAIL, OLD_PASSWORD).then((response) => response);
    await until(() => gate.parked() === 1, 'the sign-in to pass its check');
    await resetPassword(EMAIL);
    gate.open();
    await signIn;

    await login(EMAIL, NEW_PASSWORD).expect(200);
  });

  it('AC-0024-03 a renewal racing the reset is refused and its old token stays dead', async () => {
    await account(EMAIL);
    const device = await signedIn(EMAIL);
    const gate = parkRenewals();

    const renewal = refresh(device.refreshToken).then((response) => response);
    await until(() => gate.parked() === 1, 'the renewal to rotate the token');
    await resetPassword(EMAIL);
    gate.open();
    const response = await renewal;

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: 'token.invalid' });
    const resent = await refresh(device.refreshToken);
    expect(resent.status).toBe(401);
    expect(resent.body).toEqual({ error: 'token.invalid' });
  });

  it('AC-0024-04 the new password signs in and renews', async () => {
    await account(EMAIL);
    await resetPassword(EMAIL);

    const session = await signedIn(EMAIL, NEW_PASSWORD);

    await refresh(session.refreshToken).expect(200);
  });

  it('AC-0024-05 an account that never changed its password renews as before', async () => {
    await account(OTHER_EMAIL);
    const session = await signedIn(OTHER_EMAIL);

    await refresh(session.refreshToken).expect(200);
  });

  it("AC-0024-06 a reset ends only its own account's sessions", async () => {
    await account(EMAIL);
    await account(OTHER_EMAIL);
    const ana = await signedIn(EMAIL);
    const bia = await signedIn(OTHER_EMAIL);

    await resetPassword(EMAIL);

    await refresh(bia.refreshToken).expect(200);
    const response = await refresh(ana.refreshToken);
    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: 'token.invalid' });
  });

  it('AC-0024-07 a burst of sign-ins racing the reset leaves no live session', async () => {
    await account(EMAIL);
    const gate = parkSignIns(4);
    const outcomes: { status: number; body: Record<string, unknown> }[] = [];

    const burst = Array.from({ length: 8 }, () =>
      login(EMAIL, OLD_PASSWORD).then((response) => {
        outcomes.push({ status: response.status, body: response.body });
      }),
    );
    // four are parked after their check; the other four finish before the reset
    await until(
      () => gate.parked() === 4 && outcomes.length === 4,
      'four sign-ins parked and four finished',
    );
    await resetPassword(EMAIL);
    gate.open();
    await Promise.all(burst);

    const stored = outcomes.filter((outcome) => outcome.status === 200);
    const refused = outcomes.filter((outcome) => outcome.status !== 200);
    expect(stored.length).toBeGreaterThan(0);
    expect(refused.length).toBeGreaterThan(0);
    for (const outcome of stored) {
      const response = await refresh(String(outcome.body.refreshToken));
      expect(response.status).toBe(401);
      expect(response.body).toEqual({ error: 'token.invalid' });
    }
    for (const outcome of refused) {
      expect(outcome.status).toBe(401);
      expect(outcome.body).toEqual({
        error: 'credentials.invalid',
        field: 'password',
      });
    }
    await login(EMAIL, NEW_PASSWORD).expect(200);
  });

  it('AC-0024-08 each refusal logs one warning with the account ID only', async () => {
    const user = await account(EMAIL);
    const device = await signedIn(EMAIL);
    const warn = vi.spyOn(Logger.prototype, 'warn');
    const signIns = parkSignIns();
    const renewals = parkRenewals();

    const signIn = login(EMAIL, OLD_PASSWORD).then((response) => response);
    const renewal = refresh(device.refreshToken).then((response) => response);
    await until(
      () => signIns.parked() === 1 && renewals.parked() === 1,
      'the sign-in and the renewal to be parked',
    );
    await resetPassword(EMAIL);
    signIns.open();
    renewals.open();
    const [signInResponse, renewalResponse] = await Promise.all([
      signIn,
      renewal,
    ]);

    // the reuse warning of other paths is not a refusal of this spec
    const refusals = warn.mock.calls
      .map(([message]) => String(message))
      .filter((message) => /refused: the password changed/.test(message));
    expect(signInResponse.status).toBe(401);
    expect(renewalResponse.status).toBe(401);
    expect(refusals).toHaveLength(2);
    expect(
      refusals.filter((m) => m.startsWith('Sign-in refused')),
    ).toHaveLength(1);
    expect(
      refusals.filter((m) => m.startsWith('Session renewal refused')),
    ).toHaveLength(1);
    for (const message of refusals) {
      expect(message).toContain(user.id);
      for (const secret of [
        EMAIL,
        OLD_PASSWORD,
        NEW_PASSWORD,
        device.refreshToken,
        device.accessToken,
      ])
        expect(message).not.toContain(secret);
    }
  });
});
