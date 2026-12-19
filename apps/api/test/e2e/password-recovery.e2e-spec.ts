import type { AddressInfo } from 'node:net';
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
  USER_REPOSITORY,
  type UserRepository,
} from '@modules/auth/ports/repositories/user.repository.js';
import type { MailMessage } from '@modules/mail/mail.service.js';
import { PasswordHasher } from '@shared/crypto/password.hasher.js';
import { createTestApp, type TestContext } from '../setup/test-app.js';

// SPEC-0012: password recovery through the API, against a real database and
// the real e-mail templates. The web app is a caller on loopback (SPEC-0009
// P-9), so the app listens on 127.0.0.1 and the client address travels in
// X-Forwarded-For.

const EMAIL = 'ana@example.com';
const OLD_PASSWORD = 'Senha-antiga1';
const NEW_PASSWORD = 'NovaSenha1!';
const DEVICE = '203.0.113.7';
const OTHER_DEVICE = '203.0.113.8';
const RESET_PAGE = 'http://localhost:3000';

let ctx: TestContext;
let url: string;

async function listen(context: TestContext): Promise<string> {
  await context.app.listen(0, '127.0.0.1');
  return `http://127.0.0.1:${(context.app.getHttpServer().address() as AddressInfo).port}`;
}

const asWebApp = (address?: string) => {
  const api = request(url);
  const stated = <T extends request.Test>(test: T): T =>
    address ? (test.set('X-Forwarded-For', address) as T) : test;

  return { post: (path: string) => stated(api.post(path)) };
};

const forgot = (body: object, address?: string) =>
  asWebApp(address).post('/v1/auth/password/forgot').send(body);

const reset = (body: object, address?: string) =>
  asWebApp(address).post('/v1/auth/password/reset').send(body);

const login = (email: string, password: string, address?: string) =>
  asWebApp(address)
    .post('/v1/auth/login')
    .send({ provider: 'email', email, password });

const refresh = (refreshToken: string) =>
  asWebApp().post('/v1/auth/refresh').send({ refreshToken });

const pause = (ms = 150) => new Promise((resolve) => setTimeout(resolve, ms));

type AccountOptions = {
  name?: string;
  status?: 'active' | 'suspended' | 'deleted';
  googleOnly?: boolean;
};

async function account(
  email: string,
  { name = 'Ana', status = 'active', googleOnly = false }: AccountOptions = {},
) {
  const users = ctx.app.get<UserRepository>(USER_REPOSITORY);
  const hasher = ctx.app.get(PasswordHasher);

  const user = await users.create(
    {
      email,
      slug: email.split('@')[0] ?? 'conta',
      name,
      surname: 'Souza',
      passwordHash: googleOnly ? null : await hasher.hash(OLD_PASSWORD),
      emailVerified: true,
    },
    [],
    googleOnly ? { providerAccountId: `google-${email}`, email } : undefined,
  );

  if (status !== 'active') {
    await ctx.pool.query('update users set status = $1 where id = $2', [
      status,
      user.id,
    ]);
  }

  return user;
}

function sentTo(email: string): MailMessage[] {
  return ctx.mailer.sent.filter((message) => message.to === email);
}

function hrefsOf(message: MailMessage): string[] {
  return [...message.html.matchAll(/href="([^"]*)"/g)].map((m) =>
    (m[1] ?? '').replaceAll('&amp;', '&'),
  );
}

function resetLinkOf(message: MailMessage): string {
  const link = hrefsOf(message).find((href) => href.includes('reset-password'));
  if (!link) throw new Error('No reset link in the e-mail');

  return link;
}

function tokenOf(message: MailMessage): string {
  const token = new URL(resetLinkOf(message)).searchParams.get('token');
  if (!token) throw new Error('No token in the reset link');

  return token;
}

// asks for a link and returns the token it carries
async function linkFor(
  email: string,
  body: object = {},
  address?: string,
): Promise<string> {
  await forgot({ email, ...body }, address).expect(202);

  return tokenOf(await ctx.mailer.waitFor(email));
}

async function setTokenAge(
  email: string,
  {
    createdAgoSeconds,
    expiresInSeconds,
  }: {
    createdAgoSeconds: number;
    expiresInSeconds: number;
  },
): Promise<void> {
  await ctx.pool.query(
    `update password_reset_tokens
        set created_at = now() - make_interval(secs => $2),
            expires_at = now() + make_interval(secs => $3)
      where user_id = (select id from users where email = $1)`,
    [email, createdAgoSeconds, expiresInSeconds],
  );
}

async function storedHash(email: string): Promise<string | null> {
  const { rows } = await ctx.pool.query(
    'select password_hash from users where email = $1',
    [email],
  );

  return rows[0]?.password_hash ?? null;
}

async function storedRequests(): Promise<number> {
  const { rows } = await ctx.pool.query(
    'select count(*)::int as total from password_reset_tokens',
  );

  return rows[0].total;
}

describe('password recovery', () => {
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

  describe('asking for a link', () => {
    it('AC-0012-01 mails one link to the account address', async () => {
      await account(EMAIL);

      const response = await forgot({ email: EMAIL }).expect(202);
      const message = await ctx.mailer.waitFor(EMAIL);
      await pause();

      expect(response.text).toBe('');
      expect(sentTo(EMAIL)).toHaveLength(1);
      expect(ctx.mailer.sent).toHaveLength(1);
      const link = new URL(resetLinkOf(message));
      expect(link.pathname).toMatch(/\/reset-password$/);
      expect(link.searchParams.get('token')).toBeTruthy();
    });

    it('AC-0012-02 normalizes the address', async () => {
      await account(EMAIL);

      await forgot({ email: ' ANA@Example.com ' }).expect(202);

      const message = await ctx.mailer.waitFor(EMAIL);
      expect(message.to).toBe(EMAIL);
    });

    it('AC-0012-03 answers 202 for an unknown address, mails nobody and stores nothing', async () => {
      await account(EMAIL);

      const response = await forgot({ email: 'ninguem@example.com' }).expect(
        202,
      );
      await pause();

      expect(response.text).toBe('');
      expect(ctx.mailer.sent).toHaveLength(0);
      expect(await storedRequests()).toBe(0);
    });

    it.each(['suspended', 'deleted'] as const)(
      'AC-0012-04 answers 202 for a %s account, mails nobody and stores nothing',
      async (status) => {
        await account('ines@example.com', { name: 'Ines', status });

        const response = await forgot({ email: 'ines@example.com' }).expect(
          202,
        );
        await pause();

        expect(response.text).toBe('');
        expect(ctx.mailer.sent).toHaveLength(0);
        expect(await storedRequests()).toBe(0);
      },
    );

    it('AC-0012-05 refuses a missing e-mail', async () => {
      const response = await forgot({}).expect(422);
      await pause();

      expect(response.body).toEqual({
        error: 'email.required',
        field: 'email',
      });
      expect(ctx.mailer.sent).toHaveLength(0);
    });

    it('AC-0012-06 refuses a malformed e-mail', async () => {
      const response = await forgot({ email: 'ana@' }).expect(422);

      expect(response.body).toEqual({ error: 'email.invalid', field: 'email' });
    });

    it('AC-0012-07 a newer link makes the earlier one stop working', async () => {
      await account(EMAIL);
      const first = await linkFor(EMAIL);
      await setTokenAge(EMAIL, {
        createdAgoSeconds: 120,
        expiresInSeconds: 3480,
      });
      ctx.mailer.clear();
      const second = await linkFor(EMAIL);

      const response = await reset({
        token: first,
        password: NEW_PASSWORD,
      }).expect(401);

      expect(second).not.toBe(first);
      expect(response.body).toEqual({ error: 'token.invalid' });
      await login(EMAIL, OLD_PASSWORD).expect(200);
    });

    it('AC-0012-08 stores no value equal to the token', async () => {
      const user = await account(EMAIL);
      const token = await linkFor(EMAIL);

      const { rows } = await ctx.pool.query(
        'select * from password_reset_tokens where user_id = $1',
        [user.id],
      );

      expect(rows).toHaveLength(1);
      for (const value of Object.values(rows[0])) {
        expect(String(value)).not.toBe(token);
        expect(String(value)).not.toContain(token);
      }
    });

    it('AC-0012-10 a second request within 60 seconds mails nothing and keeps the first link working', async () => {
      await account(EMAIL);
      const first = await linkFor(EMAIL, {}, DEVICE);
      await setTokenAge(EMAIL, {
        createdAgoSeconds: 30,
        expiresInSeconds: 3570,
      });

      const response = await forgot({ email: EMAIL }, OTHER_DEVICE).expect(202);
      await pause();

      expect(response.text).toBe('');
      expect(sentTo(EMAIL)).toHaveLength(1);
      await reset({ token: first, password: NEW_PASSWORD }).expect(204);
    });

    it('AC-0012-11 answers 202 when the mailer fails', async () => {
      await account(EMAIL);
      vi.spyOn(ctx.mailer, 'send').mockRejectedValue(
        new Error('provider refused the message'),
      );

      const response = await forgot({ email: EMAIL }).expect(202);
      await pause();

      expect(response.text).toBe('');
    });

    it('AC-0012-13 mails a link to a Google-only account', async () => {
      await account('gabi@example.com', { name: 'Gabi', googleOnly: true });

      const response = await forgot({ email: 'gabi@example.com' }).expect(202);
      const message = await ctx.mailer.waitFor('gabi@example.com');

      expect(response.text).toBe('');
      expect(sentTo('gabi@example.com')).toHaveLength(1);
      expect(tokenOf(message)).toBeTruthy();
    });
  });

  describe('the e-mail', () => {
    it('AC-0012-14 writes the e-mail and its link in en-US', async () => {
      await account(EMAIL);

      await forgot({ email: EMAIL, locale: 'en-US' }).expect(202);
      const message = await ctx.mailer.waitFor(EMAIL);

      expect(message.subject).toBe('Planici | Password reset');
      expect(message.html).toContain('Reset your Password');
      expect(message.html).not.toContain('Troque sua senha');
      expect(resetLinkOf(message)).toMatch(
        new RegExp(`^${RESET_PAGE}/en-US/reset-password\\?token=`),
      );
    });

    it('AC-0012-15 defaults the e-mail and its link to pt-BR', async () => {
      await account(EMAIL);

      await forgot({ email: EMAIL }).expect(202);
      const message = await ctx.mailer.waitFor(EMAIL);

      expect(message.subject).toBe('Planici | Redefinição de senha');
      expect(message.html).toContain('Troque sua senha');
      expect(message.html).not.toContain('Reset your Password');
      expect(resetLinkOf(message)).toMatch(
        new RegExp(`^${RESET_PAGE}/pt-BR/reset-password\\?token=`),
      );
    });

    it('AC-0011-116 reset e-mail uses the preferred language', async () => {
      await account(EMAIL);
      await ctx.pool.query(
        `update users set preferences = jsonb_build_object('language', 'en-US') where email = $1`,
        [EMAIL],
      );

      await forgot({ email: EMAIL, locale: 'pt-BR' }).expect(202);
      const message = await ctx.mailer.waitFor(EMAIL);

      expect(message.subject).toBe('Planici | Password reset');
      expect(message.html).toContain('Reset your Password');
      expect(message.html).not.toContain('Troque sua senha');
    });

    it('AC-0012-16 refuses an unsupported language', async () => {
      await account(EMAIL);

      const response = await forgot({ email: EMAIL, locale: 'fr-FR' }).expect(
        422,
      );
      await pause();

      expect(response.body).toEqual({
        error: 'locale.invalid',
        field: 'locale',
      });
      expect(ctx.mailer.sent).toHaveLength(0);
    });

    it('AC-0012-17 states the 60-minute lifetime', async () => {
      await account(EMAIL);

      await forgot({ email: EMAIL, locale: 'pt-BR' }).expect(202);
      const message = await ctx.mailer.waitFor(EMAIL);

      expect(message.html).toContain('expira em 60 minutos');
      expect(message.text).toContain('expira em 60 minutos');
    });

    it('AC-0012-64 has no placeholder link and names every image', async () => {
      await account(EMAIL);

      await forgot({ email: EMAIL, locale: 'en-US' }).expect(202);
      const message = await ctx.mailer.waitFor(EMAIL);

      const hrefs = hrefsOf(message);
      expect(hrefs.length).toBeGreaterThan(0);
      for (const href of hrefs) {
        expect(href).not.toMatch(/example\.com/i);
      }

      const images = [...message.html.matchAll(/<img\b[^>]*>/gi)].map(
        (m) => m[0],
      );
      expect(images.length).toBeGreaterThan(0);
      for (const image of images) {
        const alt = /\balt="([^"]*)"/.exec(image)?.[1];
        expect(alt, image).toMatch(/^(Planici|GitHub)$/);
      }
    });
  });

  describe('setting the new password', () => {
    it('AC-0012-18 sets the new password', async () => {
      await account(EMAIL);
      const token = await linkFor(EMAIL);
      await setTokenAge(EMAIL, {
        createdAgoSeconds: 600,
        expiresInSeconds: 3000,
      });

      const response = await reset({
        token,
        password: NEW_PASSWORD,
      }).expect(204);

      expect(response.text).toBe('');
      await login(EMAIL, NEW_PASSWORD).expect(200);
    });

    it('AC-0012-19 the old password stops working', async () => {
      await account(EMAIL);
      const token = await linkFor(EMAIL);
      await reset({ token, password: NEW_PASSWORD }).expect(204);

      const response = await login(EMAIL, OLD_PASSWORD).expect(401);

      expect(response.body).toEqual({
        error: 'credentials.invalid',
        field: 'password',
      });
    });

    it('AC-0012-20 stores a bcrypt hash, not the password (cost is proved by the unit spec)', async () => {
      await account(EMAIL);
      const token = await linkFor(EMAIL);
      await reset({ token, password: NEW_PASSWORD }).expect(204);

      const hash = await storedHash(EMAIL);

      expect(hash).toMatch(/^\$2[aby]\$\d{2}\$/);
      expect(hash).not.toContain(NEW_PASSWORD);
    });

    it('AC-0012-21 refuses a used link', async () => {
      await account(EMAIL);
      const token = await linkFor(EMAIL);
      await reset({ token, password: NEW_PASSWORD }).expect(204);

      const response = await reset({
        token,
        password: 'OutraSenha2@',
      }).expect(401);

      expect(response.body).toEqual({ error: 'token.invalid' });
      await login(EMAIL, NEW_PASSWORD).expect(200);
      await login(EMAIL, 'OutraSenha2@').expect(401);
    });

    // Exactly one submission of a token may win, whatever the interleaving.
    async function submitTogether(passwords: string[]): Promise<void> {
      await account(EMAIL);
      const token = await linkFor(EMAIL);

      const responses = await Promise.all(
        passwords.map((password) => reset({ token, password })),
      );

      const winners = responses.flatMap((response, index) =>
        response.status === 204 ? [passwords[index] as string] : [],
      );
      const losers = responses.filter((response) => response.status !== 204);
      expect(winners).toHaveLength(1);
      expect(losers).toHaveLength(passwords.length - 1);
      for (const loser of losers) {
        expect(loser.status).toBe(401);
        expect(loser.body).toEqual({ error: 'token.invalid' });
      }
      // one refused password is enough: five failed sign-ins lock the account
      const refused = passwords.find((password) => password !== winners[0]);
      await login(EMAIL, refused ?? '').expect(401);
      await login(EMAIL, winners[0] ?? '').expect(200);
    }

    it('AC-0012-22 two simultaneous submissions: exactly one succeeds', async () => {
      await submitTogether(['PrimeiraSenha1!', 'SegundaSenha2@']);
    });

    it('AC-0012-22 a burst of simultaneous submissions: exactly one succeeds', async () => {
      await submitTogether(
        Array.from({ length: 8 }, (_, n) => `Simultanea${n}!`),
      );
    });

    it('AC-0012-23 refuses an expired link', async () => {
      await account(EMAIL);
      const token = await linkFor(EMAIL);
      await setTokenAge(EMAIL, {
        createdAgoSeconds: 61 * 60,
        expiresInSeconds: -60,
      });

      const response = await reset({
        token,
        password: NEW_PASSWORD,
      }).expect(401);

      expect(response.body).toEqual({ error: 'token.expired' });
      await login(EMAIL, OLD_PASSWORD).expect(200);
    });

    it('AC-0012-24 refuses an unknown token', async () => {
      const response = await reset({
        token: 'nao-existe',
        password: NEW_PASSWORD,
      }).expect(401);

      expect(response.body).toEqual({ error: 'token.invalid' });
    });

    it('AC-0012-25 refuses a missing token', async () => {
      const response = await reset({ password: NEW_PASSWORD }).expect(422);

      expect(response.body).toEqual({ error: 'token.invalid', field: 'token' });
    });

    it('AC-0012-26 refuses a short password', async () => {
      await account(EMAIL);
      const token = await linkFor(EMAIL);

      const response = await reset({ token, password: 'Curta1!' }).expect(422);

      expect(response.body).toEqual({
        error: 'password.min',
        field: 'password',
      });
    });

    it('AC-0012-27 a refused password does not use up the link', async () => {
      await account(EMAIL);
      const token = await linkFor(EMAIL);
      await reset({ token, password: 'Curta1!' }).expect(422);

      await reset({ token, password: NEW_PASSWORD }).expect(204);
    });

    it('AC-0012-28 refuses a password without a number', async () => {
      await account(EMAIL);
      const token = await linkFor(EMAIL);

      const response = await reset({ token, password: 'SemNumero!' }).expect(
        422,
      );

      expect(response.body).toEqual({
        error: 'password.number',
        field: 'password',
      });
    });

    it('AC-0012-29 refuses a password without a symbol', async () => {
      await account(EMAIL);
      const token = await linkFor(EMAIL);

      const response = await reset({ token, password: 'SemSimbolo1' }).expect(
        422,
      );

      expect(response.body).toEqual({
        error: 'password.symbol',
        field: 'password',
      });
    });

    it('AC-0012-30 refuses a missing password', async () => {
      await account(EMAIL);
      const token = await linkFor(EMAIL);

      const response = await reset({ token }).expect(422);

      expect(response.body).toEqual({
        error: 'password.required',
        field: 'password',
      });
    });

    it('AC-0012-31 ends every session', async () => {
      await account(EMAIL);
      const phone = await login(EMAIL, OLD_PASSWORD).expect(200);
      const laptop = await login(EMAIL, OLD_PASSWORD).expect(200);
      const token = await linkFor(EMAIL);

      await reset({ token, password: NEW_PASSWORD }).expect(204);

      for (const session of [phone, laptop]) {
        const response = await refresh(session.body.refreshToken).expect(401);
        expect(response.body).toEqual({ error: 'token.invalid' });
      }
    });

    it('AC-0012-32 lifts a lockout', async () => {
      await account(EMAIL);
      let last: request.Response | undefined;
      for (let attempt = 0; attempt < 6; attempt++) {
        last = await login(EMAIL, 'Errada-1!');
      }
      expect(last?.status).toBe(429);
      expect(last?.body.error).toBe('account.locked');
      const token = await linkFor(EMAIL);

      await reset({ token, password: NEW_PASSWORD }).expect(204);

      await login(EMAIL, NEW_PASSWORD).expect(200);
    });

    it('AC-0012-33 leaves another account alone', async () => {
      await account(EMAIL);
      await account('bia@example.com', { name: 'Bia' });
      const anaToken = await linkFor(EMAIL);
      const biaToken = await linkFor('bia@example.com');

      await reset({ token: anaToken, password: NEW_PASSWORD }).expect(204);

      await login('bia@example.com', OLD_PASSWORD).expect(200);
      await reset({ token: biaToken, password: 'BiaNova2@' }).expect(204);
    });

    it.each(['suspended', 'deleted'] as const)(
      'AC-0012-34 refuses the link of an account that became %s',
      async (status) => {
        await account(EMAIL);
        const token = await linkFor(EMAIL);
        const before = await storedHash(EMAIL);
        await ctx.pool.query('update users set status = $1 where email = $2', [
          status,
          EMAIL,
        ]);

        const response = await reset({
          token,
          password: NEW_PASSWORD,
        }).expect(401);

        expect(response.body).toEqual({ error: 'token.invalid' });
        expect(await storedHash(EMAIL)).toBe(before);
      },
    );

    it('AC-0012-36 gives a Google-only account a password', async () => {
      await account('gabi@example.com', { name: 'Gabi', googleOnly: true });
      const token = await linkFor('gabi@example.com');

      await reset({ token, password: NEW_PASSWORD }).expect(204);

      await login('gabi@example.com', NEW_PASSWORD).expect(200);
    });
  });
});

// The e2e environment turns the rate limiter off; these tests turn it on.
describe('password recovery rate limits', () => {
  beforeAll(async () => {
    vi.stubEnv('THROTTLE_DISABLED', 'false');
    ctx = await createTestApp();
    url = await listen(ctx);
  });

  beforeEach(async () => {
    await ctx.truncate();
  });

  afterAll(async () => {
    await ctx?.close();
    vi.unstubAllEnvs();
  });

  it('AC-0012-09 answers 429 to the sixth request in a minute and mails nothing', async () => {
    await account(EMAIL);
    // other addresses: the 60-second window alone must not explain the silence
    for (let n = 1; n <= 5; n++) {
      await forgot({ email: `outra${n}@example.com` }, DEVICE).expect(202);
    }

    const response = await forgot({ email: EMAIL }, DEVICE);
    await pause();

    expect(response.status).toBe(429);
    expect(response.body).toEqual({ error: 'code.rate-limited' });
    expect(response.headers['retry-after']).toBeDefined();
    expect(sentTo(EMAIL)).toHaveLength(0);
    expect(await storedRequests()).toBe(0);
  });

  it('AC-0012-35 answers 429 to the sixth submission in a minute and changes nothing', async () => {
    await account(EMAIL);
    const token = await linkFor(EMAIL, {}, OTHER_DEVICE);
    const before = await storedHash(EMAIL);
    for (let n = 1; n <= 5; n++) {
      await reset(
        { token: `nao-existe-${n}`, password: NEW_PASSWORD },
        DEVICE,
      ).expect(401);
    }

    const response = await reset({ token, password: NEW_PASSWORD }, DEVICE);

    expect(response.status).toBe(429);
    expect(response.body).toEqual({ error: 'code.rate-limited' });
    expect(response.headers['retry-after']).toBeDefined();
    expect(await storedHash(EMAIL)).toBe(before);
    await login(EMAIL, OLD_PASSWORD, OTHER_DEVICE).expect(200);
  });
});
