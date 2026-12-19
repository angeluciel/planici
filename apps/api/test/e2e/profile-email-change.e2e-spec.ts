import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { GoogleAccount } from '@modules/auth/ports/services/google-verifier.js';
import {
  codeFrom,
  createTestApp,
  type TestContext,
} from '../setup/test-app.js';
import {
  PASSWORD,
  WRONG_PASSWORD,
  createAccount,
  listen,
  pause,
  sentTo,
  setStatus,
  signIn,
  signedInAccount,
  webApp,
  type AccountOptions,
  type SignedIn,
} from '../setup/profile-fixtures.js';

// SPEC-0011 R7-R12, R17, R19: changing the account's e-mail, through the real
// database and the real e-mail templates. Codes are read from the captured
// e-mail. The age of a request is moved in the database, never by sleeping.

const ANA = 'ana@example.com';
const BRUNO = 'bruno@example.com';
const CARLA = 'carla@example.com';
const NEW = 'ana.lima@example.com';
const GOOGLE_SUB = 'google-sub-ana';

let ctx: TestContext;
let url: string;
let app: ReturnType<typeof webApp>;

const googleAccount: GoogleAccount = {
  providerAccountId: GOOGLE_SUB,
  email: ANA,
  emailVerified: true,
  givenName: 'Ana',
  familyName: 'Souza',
  picture: null,
};

const ana = (options: AccountOptions = {}) =>
  signedInAccount(ctx, url, ANA, { slug: 'ana-souza', ...options });
const bruno = (options: AccountOptions = {}) =>
  signedInAccount(ctx, url, BRUNO, {
    name: 'Bruno',
    slug: 'bruno',
    ...options,
  });

const request = (session: SignedIn | string, body: object, address?: string) =>
  app
    .post(
      '/v1/auth/me/email/code',
      typeof session === 'string' ? session : session.accessToken,
      address,
    )
    .send(body);

const confirm = (session: SignedIn | string, body: object) =>
  app
    .post(
      '/v1/auth/me/email',
      typeof session === 'string' ? session : session.accessToken,
    )
    .send(body);

const asking = (email: string, extra: object = {}) => ({
  email,
  currentPassword: PASSWORD,
  ...extra,
});

async function until(condition: () => boolean, what: string): Promise<void> {
  const deadline = Date.now() + 2_000;
  while (!condition()) {
    if (Date.now() > deadline) throw new Error(`Timed out waiting for ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
}

// asks for the change and returns the code that reached the new address
async function codeRequested(
  session: SignedIn,
  email = NEW,
  extra: object = {},
): Promise<string> {
  const before = sentTo(ctx, email).length;
  await request(session, asking(email, extra)).expect(202);
  await until(() => sentTo(ctx, email).length > before, `a code for ${email}`);

  return codeFrom(ctx.mailer.lastTo(email));
}

// moves the age of the requests for an address: created `seconds` ago, valid for 15 minutes from then
async function ageRequests(email: string, seconds: number): Promise<void> {
  await ctx.pool.query(
    `update email_change_requests
        set created_at = now() - make_interval(secs => $2),
            expires_at = now() - make_interval(secs => $2) + interval '15 minutes'
      where new_email = $1`,
    [email, seconds],
  );
}

async function storedEmail(id: string): Promise<string> {
  const { rows } = await ctx.pool.query(
    'select email from users where id = $1',
    [id],
  );

  return rows[0].email;
}

async function wrongCodes(session: SignedIn, times: number, email = NEW) {
  const responses = [];
  for (let n = 0; n < times; n++) {
    responses.push(await confirm(session, { email, code: '000000' }));
  }

  return responses;
}

beforeAll(async () => {
  ctx = await createTestApp({
    googleVerifier: { verify: async () => googleAccount },
  });
  url = await listen(ctx);
  app = webApp(url);
});

beforeEach(async () => {
  await ctx.truncate();
});

afterAll(async () => {
  await ctx?.close();
});

describe('requesting the code', () => {
  it('AC-0011-24 request answers 202 and sends one code e-mail', async () => {
    const session = await ana();

    const response = await request(session, asking(NEW));
    expect(response.status).toBe(202);
    await until(() => sentTo(ctx, NEW).length > 0, 'the code e-mail');
    await pause();

    expect(response.text).toBe('');
    expect(sentTo(ctx, NEW)).toHaveLength(1);
    expect(ctx.mailer.sent).toHaveLength(1);
    expect(await storedEmail(session.user.id)).toBe(ANA);
    const profile = await app.get('/v1/auth/me', session.accessToken);
    expect(profile.body.email).toBe(ANA);
  });

  it('AC-0011-29 currentPassword.invalid counts toward the lockout', async () => {
    const session = await ana();

    const response = await request(
      session,
      asking(NEW, { currentPassword: WRONG_PASSWORD }),
    );
    await pause();

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: 'currentPassword.invalid',
      field: 'currentPassword',
    });
    expect(sentTo(ctx, NEW)).toHaveLength(0);
    const { rows } = await ctx.pool.query(
      'select failures from login_attempts where email = $1',
      [ANA],
    );
    expect(rows).toEqual([{ failures: 1 }]);
  });

  it('AC-0011-30 currentPassword.required', async () => {
    const session = await ana();

    const response = await request(session, { email: NEW });
    await pause();

    expect(response.status).toBe(422);
    expect(response.body).toEqual({
      error: 'currentPassword.required',
      field: 'currentPassword',
    });
    expect(sentTo(ctx, NEW)).toHaveLength(0);
  });

  it('AC-0011-31 account.no-password', async () => {
    const session = await signedInAccount(ctx, url, CARLA, { slug: 'carla' });
    await ctx.pool.query(
      'update users set password_hash = null where email = $1',
      [CARLA],
    );

    const response = await request(
      session,
      asking('carla.nova@example.com', { currentPassword: 'Qualquer#1' }),
    );
    await pause();

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      error: 'account.no-password',
      field: 'currentPassword',
    });
    expect(sentTo(ctx, 'carla.nova@example.com')).toHaveLength(0);
  });

  it('AC-0011-32 email.taken on request', async () => {
    const session = await ana();
    await createAccount(ctx, BRUNO, { name: 'Bruno', slug: 'bruno' });

    const response = await request(session, asking(' BRUNO@example.com '));
    await pause();

    expect(response.status).toBe(409);
    expect(response.body).toEqual({ error: 'email.taken', field: 'email' });
    expect(ctx.mailer.sent).toHaveLength(0);
  });

  it('AC-0011-33 email.unchanged', async () => {
    const session = await ana();

    const response = await request(session, asking('ANA@example.com'));
    await pause();

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'email.unchanged', field: 'email' });
    expect(ctx.mailer.sent).toHaveLength(0);
  });

  it('AC-0011-34 email.invalid', async () => {
    const session = await ana();

    const response = await request(session, asking('ana@'));

    expect(response.status).toBe(422);
    expect(response.body).toEqual({ error: 'email.invalid', field: 'email' });
  });

  it('AC-0011-35 code.rate-limited within the wait', async () => {
    const session = await ana();
    await codeRequested(session);
    await ageRequests(NEW, 30);

    const response = await request(session, asking(NEW));
    await pause();

    expect(response.status).toBe(429);
    expect(response.body).toEqual({ error: 'code.rate-limited' });
    expect(sentTo(ctx, NEW)).toHaveLength(1);
  });

  it('AC-0011-43 account.locked with retryAfterMinutes', async () => {
    const session = await ana();
    for (let n = 0; n < 5; n++) {
      await request(session, asking(NEW, { currentPassword: WRONG_PASSWORD }));
    }

    const response = await request(session, asking(NEW));
    await pause();

    expect(response.status).toBe(429);
    expect(response.body.error).toBe('account.locked');
    expect(Number.isInteger(response.body.retryAfterMinutes)).toBe(true);
    expect(response.body.retryAfterMinutes).toBeGreaterThanOrEqual(1);
    expect(sentTo(ctx, NEW)).toHaveLength(0);
  });

  it.each([
    {
      origin: 'from a pt-BR page, no preferred language',
      body: { locale: 'pt-BR' },
      preferred: null,
      subject: 'Confirme seu novo e-mail no Planici',
      title: 'Confirme seu novo e-mail',
      registration: 'continuar criando sua conta',
    },
    {
      origin: 'from an en-US page, no preferred language',
      body: { locale: 'en-US' },
      preferred: null,
      subject: 'Confirm your new email for Planici',
      title: 'Confirm your new email',
      registration: 'continue creating your Planici account',
    },
    {
      origin: 'with no language, no preferred language',
      body: {},
      preferred: null,
      subject: 'Confirme seu novo e-mail no Planici',
      title: 'Confirme seu novo e-mail',
      registration: 'continuar criando sua conta',
    },
    {
      origin: 'from a pt-BR page, with preferred language "en-US"',
      body: { locale: 'pt-BR' },
      preferred: 'en-US',
      subject: 'Confirm your new email for Planici',
      title: 'Confirm your new email',
      registration: 'continue creating your Planici account',
    },
  ])(
    'AC-0011-44 code e-mail language: $origin',
    async ({ body, preferred, subject, title, registration }) => {
      const session = await ana();
      if (preferred) {
        await ctx.pool.query(
          `update users set preferences = jsonb_build_object('language', $2::text) where email = $1`,
          [ANA, preferred],
        );
      }

      const code = await codeRequested(session, NEW, body);

      const message = ctx.mailer.lastTo(NEW);
      expect(message?.subject).toBe(subject);
      expect(message?.html).toContain(title);
      expect(code).toMatch(/^\d{6}$/);
      expect(message?.text).toMatch(/\b15\s+(minutos|minutes)/);
      expect(message?.html).not.toContain(registration);
      expect(message?.text).not.toContain(registration);
    },
  );

  it('AC-0011-63 wait is per address across accounts', async () => {
    const owner = await ana();
    const other = await bruno();
    await codeRequested(owner, 'nova@example.com');
    await ageRequests('nova@example.com', 30);

    const response = await request(other, asking('nova@example.com'));
    await pause();

    expect(response.status).toBe(429);
    expect(response.body).toEqual({ error: 'code.rate-limited' });
    expect(sentTo(ctx, 'nova@example.com')).toHaveLength(1);
  });

  it('AC-0011-64 new request after the wait: an e-mail change code does not hold back a registration code', async () => {
    const session = await ana();
    await codeRequested(session, 'nova@example.com');
    await ageRequests('nova@example.com', 30);

    const response = await app
      .post('/v1/auth/email/code')
      .send({ email: 'nova@example.com' });
    expect(response.status).toBe(202);
    await until(
      () => sentTo(ctx, 'nova@example.com').length > 1,
      'the registration code',
    );

    expect(sentTo(ctx, 'nova@example.com')).toHaveLength(2);
  });

  it('AC-0011-64 new request after the wait: a registration code does not hold back an e-mail change code', async () => {
    const session = await ana();
    await app
      .post('/v1/auth/email/code')
      .send({ email: 'nova@example.com' })
      .expect(202);
    await until(
      () => sentTo(ctx, 'nova@example.com').length > 0,
      'the registration code',
    );
    await ctx.pool.query(
      `update email_verifications
          set created_at = now() - interval '30 seconds'
        where email = $1`,
      ['nova@example.com'],
    );

    const response = await request(session, asking('nova@example.com'));
    expect(response.status).toBe(202);
    await until(
      () => sentTo(ctx, 'nova@example.com').length > 1,
      'the e-mail change code',
    );

    expect(ctx.mailer.lastTo('nova@example.com')?.subject).toBe(
      'Confirme seu novo e-mail no Planici',
    );
  });

  it('AC-0011-65 account.inactive on request and confirm', async () => {
    const session = await ana();
    const code = await codeRequested(session);
    await ageRequests(NEW, 120);
    await setStatus(ctx, ANA, 'suspended');
    const mailsBefore = ctx.mailer.sent.length;

    const asked = await request(session, asking('ana.souza@example.com'));
    const confirmed = await confirm(session, { email: NEW, code });
    await pause();

    expect(asked.status).toBe(403);
    expect(asked.body).toEqual({ error: 'account.inactive' });
    expect(confirmed.status).toBe(403);
    expect(confirmed.body).toEqual({ error: 'account.inactive' });
    expect(ctx.mailer.sent).toHaveLength(mailsBefore);
    expect(await storedEmail(session.user.id)).toBe(ANA);
  });

  it('AC-0011-66 stores the client address', async () => {
    const session = await ana();

    await request(session, asking(NEW), '203.0.113.7').expect(202);

    const { rows } = await ctx.pool.query(
      'select request_ip from email_change_requests where new_email = $1',
      [NEW],
    );
    expect(rows).toEqual([{ request_ip: '203.0.113.7' }]);
  });

  it('AC-0011-71 locale.invalid', async () => {
    const session = await ana();

    const response = await request(session, asking(NEW, { locale: 'fr-FR' }));
    await pause();

    expect(response.status).toBe(422);
    expect(response.body).toEqual({ error: 'locale.invalid', field: 'locale' });
    expect(sentTo(ctx, NEW)).toHaveLength(0);
  });

  it('AC-0011-42 token.invalid on request and confirm', async () => {
    const session = await ana();

    const asked = await request('', asking(NEW));
    const confirmed = await confirm('', { email: NEW, code: '482913' });
    await pause();

    expect(asked.status).toBe(401);
    expect(asked.body).toEqual({ error: 'token.invalid' });
    expect(confirmed.status).toBe(401);
    expect(confirmed.body).toEqual({ error: 'token.invalid' });
    expect(ctx.mailer.sent).toHaveLength(0);
    expect(await storedEmail(session.user.id)).toBe(ANA);
  });
});

describe('confirming the code', () => {
  it('AC-0011-25 confirm changes the e-mail', async () => {
    const session = await ana();
    await ctx.pool.query(
      'update users set email_verified_at = null where email = $1',
      [ANA],
    );
    const code = await codeRequested(session);

    const response = await confirm(session, { email: NEW, code });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ email: NEW, emailVerified: true });
    expect(await storedEmail(session.user.id)).toBe(NEW);
  });

  it('AC-0011-26 new address signs in', async () => {
    const session = await ana();
    await confirm(session, {
      email: NEW,
      code: await codeRequested(session),
    }).expect(200);

    const response = await app
      .post('/v1/auth/login')
      .send({ provider: 'email', email: NEW, password: PASSWORD });

    expect(response.status).toBe(200);
    expect(response.body.user.id).toBe(session.user.id);
  });

  it('AC-0011-27 old address no longer signs in', async () => {
    const session = await ana();
    await confirm(session, {
      email: NEW,
      code: await codeRequested(session),
    }).expect(200);

    const response = await app
      .post('/v1/auth/login')
      .send({ provider: 'email', email: ANA, password: PASSWORD });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      error: 'credentials.invalid',
      field: 'password',
    });
  });

  it('AC-0011-28 linked Google keeps signing in', async () => {
    const session = await ana({ googleSub: GOOGLE_SUB });
    await confirm(session, {
      email: NEW,
      code: await codeRequested(session),
    }).expect(200);

    const response = await app.post('/v1/auth/login').send({
      provider: 'google',
      idToken: 'google-id-token',
      rememberMe: false,
    });

    expect(response.status).toBe(200);
    expect(response.body.user.id).toBe(session.user.id);
  });

  it('AC-0011-36 code.invalid with remainingAttempts', async () => {
    const session = await ana();
    await codeRequested(session);

    const response = await confirm(session, { email: NEW, code: '000000' });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: 'code.invalid',
      field: 'code',
      remainingAttempts: 4,
    });
    expect(await storedEmail(session.user.id)).toBe(ANA);
  });

  it('AC-0011-36 code.invalid counts the attempts down from 4 to 1', async () => {
    const session = await ana();
    await codeRequested(session);

    const responses = await wrongCodes(session, 4);

    expect(responses.map((response) => response.status)).toEqual([
      400, 400, 400, 400,
    ]);
    expect(
      responses.map((response) => response.body.remainingAttempts),
    ).toEqual([4, 3, 2, 1]);
  });

  it('AC-0011-37 code.expired', async () => {
    const session = await ana();
    const code = await codeRequested(session);
    await ageRequests(NEW, 16 * 60);

    const response = await confirm(session, { email: NEW, code });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'code.expired', field: 'code' });
    expect(await storedEmail(session.user.id)).toBe(ANA);
  });

  it('AC-0011-38 code.attempts after five wrong codes', async () => {
    const session = await ana();
    const code = await codeRequested(session);
    await wrongCodes(session, 5);

    const response = await confirm(session, { email: NEW, code });

    expect(response.status).toBe(429);
    expect(response.body).toEqual({ error: 'code.attempts', field: 'code' });
    expect(await storedEmail(session.user.id)).toBe(ANA);
  });

  it('AC-0011-98 fifth wrong code has no remainingAttempts', async () => {
    const session = await ana();
    await codeRequested(session);
    await wrongCodes(session, 4);

    const response = await confirm(session, { email: NEW, code: '000000' });

    expect(response.status).toBe(429);
    expect(response.body).toEqual({ error: 'code.attempts', field: 'code' });
    expect(await storedEmail(session.user.id)).toBe(ANA);
  });

  it("AC-0011-39 another account's code is code.invalid", async () => {
    const owner = await ana();
    const other = await bruno();
    const code = await codeRequested(owner, 'nova@example.com');

    const response = await confirm(other, { email: 'nova@example.com', code });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'code.invalid', field: 'code' });
    expect(await storedEmail(other.user.id)).toBe(BRUNO);
    expect(await storedEmail(owner.user.id)).toBe(ANA);
  });

  it('AC-0011-40 replaced code is code.invalid: a request for another address replaces the open one', async () => {
    const session = await ana();
    const code = await codeRequested(session, NEW);
    await codeRequested(session, 'ana.souza@example.com');

    const response = await confirm(session, { email: NEW, code });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'code.invalid', field: 'code' });
    expect(await storedEmail(session.user.id)).toBe(ANA);
  });

  it('AC-0011-69 code dies with a newer request', async () => {
    const session = await ana();
    const first = await codeRequested(session);
    await ageRequests(NEW, 61);
    await codeRequested(session);

    const response = await confirm(session, { email: NEW, code: first });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'code.invalid', field: 'code' });
    expect(await storedEmail(session.user.id)).toBe(ANA);
  });

  it('AC-0011-70 code is single use', async () => {
    const session = await ana();
    const code = await codeRequested(session);
    await confirm(session, { email: NEW, code }).expect(200);

    const response = await confirm(session, { email: NEW, code });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'code.invalid', field: 'code' });
    expect(await storedEmail(session.user.id)).toBe(NEW);
  });

  it('AC-0011-41 email.taken on confirm', async () => {
    const session = await ana();
    const code = await codeRequested(session, 'nova@example.com');
    await createAccount(ctx, 'nova@example.com', {
      name: 'Nova',
      slug: 'nova',
    });

    const response = await confirm(session, {
      email: 'nova@example.com',
      code,
    });

    expect(response.status).toBe(409);
    expect(response.body).toEqual({ error: 'email.taken', field: 'email' });
    expect(await storedEmail(session.user.id)).toBe(ANA);
  });
});

describe('after the change', () => {
  it.each([
    { address: NEW, sent: 1 },
    { address: ANA, sent: 0 },
  ])(
    'AC-0011-67 password reset after the change: "$address" gets $sent reset e-mail',
    async ({ address, sent }) => {
      const session = await ana();
      await confirm(session, {
        email: NEW,
        code: await codeRequested(session),
      }).expect(200);
      await pause();
      ctx.mailer.clear();

      await app
        .post('/v1/auth/password/forgot')
        .send({ email: address })
        .expect(202);
      await pause();

      expect(ctx.mailer.sent).toHaveLength(sent);
      if (sent) expect(ctx.mailer.sent[0]?.to).toBe(address);
    },
  );

  it('AC-0011-68 other sessions keep renewing', async () => {
    const first = await ana();
    const second = await signIn(url, ANA);
    await confirm(first, {
      email: NEW,
      code: await codeRequested(first),
    }).expect(200);

    const response = await app
      .post('/v1/auth/refresh')
      .send({ refreshToken: second.refreshToken });

    expect(response.status).toBe(200);
    expect(response.body.user.id).toBe(first.user.id);
    expect(response.body.user.email).toBe(NEW);
  });
});

describe('the notice to the old address', () => {
  it.each([
    {
      preferred: 'unset',
      subject: 'O e-mail da sua conta Planici foi trocado',
    },
    { preferred: 'en-US', subject: 'Your Planici account email was changed' },
  ])(
    'AC-0011-112 notice to the old address in the preferred language: $preferred',
    async ({ preferred, subject }) => {
      const session = await ana();
      if (preferred !== 'unset') {
        await ctx.pool.query(
          `update users set preferences = jsonb_build_object('language', $2::text) where email = $1`,
          [ANA, preferred],
        );
      }
      const code = await codeRequested(session);

      await confirm(session, { email: NEW, code }).expect(200);
      await until(() => sentTo(ctx, ANA).length > 0, 'the notice');
      await pause();

      expect(sentTo(ctx, ANA)).toHaveLength(1);
      const notice = sentTo(ctx, ANA)[0];
      expect(notice?.subject).toBe(subject);
      expect(notice?.html).toContain('a***@example.com');
      expect(notice?.html).not.toContain(NEW);
      expect(notice?.text).toContain('a***@example.com');
      expect(notice?.text).not.toContain(NEW);
    },
  );

  it('AC-0011-113 no notice on a wrong code', async () => {
    const session = await ana();
    await codeRequested(session);

    await confirm(session, { email: NEW, code: '000000' }).expect(400);
    await pause();

    expect(sentTo(ctx, ANA)).toHaveLength(0);
  });
});
