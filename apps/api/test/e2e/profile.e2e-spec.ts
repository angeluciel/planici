import { LEGAL_VERSIONS } from '@planici/schemas';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  codeFrom,
  createTestApp,
  type TestContext,
} from '../setup/test-app.js';
import {
  createAccount,
  listen,
  readProfile,
  signedInAccount,
  webApp,
} from '../setup/profile-fixtures.js';

// SPEC-0011: reading and changing the account's own profile, preferences and
// phone, against a real database. The profile is account data, not tenant
// data (R1): no test here sends an organization unless the AC is about it.

const ANA = 'ana@example.com';
const BRUNO = 'bruno@example.com';
const CARLA = 'carla@example.com';
const VALID = { name: 'Ana Maria', surname: 'Souza', slug: 'ana-souza' };

let ctx: TestContext;
let url: string;
let app: ReturnType<typeof webApp>;

const ana = (options = {}) =>
  signedInAccount(ctx, url, ANA, { slug: 'ana-souza', ...options });
const bruno = (options = {}) =>
  signedInAccount(ctx, url, BRUNO, {
    name: 'Bruno',
    slug: 'bruno',
    ...options,
  });

const update = (token: string, body: object) =>
  app.patch('/v1/auth/me', token).send(body);
const preferences = (token: string, body: object) =>
  app.patch('/v1/auth/me/preferences', token).send(body);
const phone = (token: string, body: object) =>
  app.patch('/v1/auth/me/phone', token).send(body);

async function storedUser(email: string) {
  const { rows } = await ctx.pool.query(
    'select id, name, surname, slug, email, status, phone, preferences from users where email = $1',
    [email],
  );

  return rows[0];
}

beforeAll(async () => {
  ctx = await createTestApp();
  url = await listen(ctx);
  app = webApp(url);
});

beforeEach(async () => {
  await ctx.truncate();
});

afterAll(async () => {
  await ctx?.close();
});

describe('reading the profile', () => {
  it.each([
    { who: 'Ana', email: ANA, hasPassword: true },
    { who: 'Carla', email: CARLA, hasPassword: false },
  ])(
    'AC-0011-10 reads the own profile with hasPassword ($who)',
    async ({ email, hasPassword }) => {
      const session = await signedInAccount(ctx, url, email, { slug: 'conta' });
      await ctx.pool.query(
        'update users set password_hash = case when $2 then password_hash else null end where email = $1',
        [email, hasPassword],
      );

      const response = await app.get('/v1/auth/me', session.accessToken);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ email, hasPassword });
    },
  );

  it('AC-0011-83 createdAt and default preferences', async () => {
    const session = await ana();

    const response = await app.get('/v1/auth/me', session.accessToken);

    expect(response.status).toBe(200);
    expect(typeof response.body.createdAt).toBe('string');
    expect(Number.isNaN(Date.parse(response.body.createdAt))).toBe(false);
    expect(response.body.preferences).toEqual({
      language: null,
      theme: 'system',
      timeFormat: 'auto',
    });
  });
});

describe('updating name, surname and apelido', () => {
  it('AC-0011-11 updates name, surname and apelido', async () => {
    const session = await ana();

    const response = await update(session.accessToken, {
      name: 'Ana Clara',
      surname: 'Lima',
      slug: 'ana-clara',
    });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      name: 'Ana Clara',
      surname: 'Lima',
      slug: 'ana-clara',
      displayName: 'Ana Clara Lima',
      email: ANA,
    });
    const reread = await readProfile(url, session.accessToken);
    expect(reread.body).toMatchObject({
      name: 'Ana Clara',
      surname: 'Lima',
      slug: 'ana-clara',
      displayName: 'Ana Clara Lima',
    });
  });

  it('AC-0011-12 trims name and surname', async () => {
    const session = await ana();

    const response = await update(session.accessToken, {
      name: '  Ana  ',
      surname: ' Souza ',
      slug: 'ana-souza',
    });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ name: 'Ana', surname: 'Souza' });
  });

  it.each([
    {
      ac: 'AC-0011-13 name.required',
      body: { name: '   ', surname: 'Souza', slug: 'ana-souza' },
      error: { error: 'name.required', field: 'name' },
    },
    {
      ac: 'AC-0011-14 surname.required',
      body: { name: 'Ana', slug: 'ana-souza' },
      error: { error: 'surname.required', field: 'surname' },
    },
    {
      ac: 'AC-0011-15 slug.required',
      body: { name: 'Ana', surname: 'Souza', slug: '' },
      error: { error: 'slug.required', field: 'slug' },
    },
    {
      ac: 'AC-0011-16 slug.pattern',
      body: { name: 'Ana', surname: 'Souza', slug: 'Ana Souza' },
      error: { error: 'slug.pattern', field: 'slug' },
    },
  ])('$ac', async ({ body, error }) => {
    const session = await ana();
    const before = await storedUser(ANA);

    const response = await update(session.accessToken, body);

    expect(response.status).toBe(422);
    expect(response.body).toEqual(error);
    expect(await storedUser(ANA)).toEqual(before);
  });

  it.each([
    { field: 'name', length: 81, key: 'name.max' },
    { field: 'surname', length: 81, key: 'surname.max' },
    { field: 'slug', length: 49, key: 'slug.max' },
  ])(
    'AC-0011-17 max lengths: $field with $length characters is $key',
    async ({ field, length, key }) => {
      const session = await ana();
      const before = await storedUser(ANA);
      const long = field === 'slug' ? 'a'.repeat(length) : 'A'.repeat(length);

      const response = await update(session.accessToken, {
        name: 'Ana',
        surname: 'Souza',
        slug: 'ana-souza',
        [field]: long,
      });

      expect(response.status).toBe(422);
      expect(response.body).toEqual({ error: key, field });
      expect(await storedUser(ANA)).toEqual(before);
    },
  );

  it('AC-0011-18 slug.taken', async () => {
    const session = await ana({ name: 'Ana' });
    await createAccount(ctx, BRUNO, { name: 'Bruno', slug: 'bruno' });

    const response = await update(session.accessToken, {
      name: 'Ana Maria',
      surname: 'Souza',
      slug: 'bruno',
    });

    expect(response.status).toBe(409);
    expect(response.body).toEqual({ error: 'slug.taken', field: 'slug' });
    expect(await storedUser(ANA)).toMatchObject({
      slug: 'ana-souza',
      name: 'Ana',
    });
  });

  it('AC-0011-19 keeps the own apelido', async () => {
    const session = await ana();

    const response = await update(session.accessToken, VALID);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      name: 'Ana Maria',
      slug: 'ana-souza',
    });
  });

  it('AC-0011-20 ignores ids in the body', async () => {
    const session = await ana();
    await createAccount(ctx, BRUNO, { name: 'Bruno', slug: 'bruno' });
    const brunoBefore = await storedUser(BRUNO);

    const response = await update(session.accessToken, {
      ...VALID,
      id: brunoBefore.id,
      email: 'outra@example.com',
      status: 'suspended',
    });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      id: session.user.id,
      name: 'Ana Maria',
      email: ANA,
    });
    expect(await storedUser(ANA)).toMatchObject({
      status: 'active',
      email: ANA,
    });
    expect(await storedUser(BRUNO)).toEqual(brunoBefore);
  });

  it('AC-0011-21 token.invalid on every profile action', async () => {
    await ana();
    const before = await storedUser(ANA);

    const read = await app.get('/v1/auth/me');
    const write = await update('', VALID);

    expect(read.status).toBe(401);
    expect(read.body).toEqual({ error: 'token.invalid' });
    expect(write.status).toBe(401);
    expect(write.body).toEqual({ error: 'token.invalid' });
    expect(await storedUser(ANA)).toEqual(before);
  });

  describe('AC-0011-23 ignores an organization header', () => {
    it.each([
      { header: 'with no organization header', send: false },
      {
        header: 'with the organization header naming "studio-bruno"',
        send: true,
      },
    ])('$header', async ({ send }) => {
      const session = await ana();
      const owner = await bruno();
      const tenant = await app
        .post('/v1/tenants', owner.accessToken)
        .send({ name: 'Studio Bruno', slug: 'studio-bruno' })
        .expect(201);
      const tenantBefore = await app
        .get(`/v1/tenants/${tenant.body.id}`, owner.accessToken)
        .set('X-Tenant-Id', tenant.body.id);
      const brunoBefore = await storedUser(BRUNO);

      const request = update(session.accessToken, VALID);
      const response = await (send
        ? request.set('X-Tenant-Id', tenant.body.id)
        : request);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ name: 'Ana Maria' });
      const tenantAfter = await app
        .get(`/v1/tenants/${tenant.body.id}`, owner.accessToken)
        .set('X-Tenant-Id', tenant.body.id);
      expect(tenantAfter.body).toEqual(tenantBefore.body);
      expect(await storedUser(BRUNO)).toEqual(brunoBefore);
    });
  });
});

describe('preferences', () => {
  it('AC-0011-84 partial preferences update', async () => {
    const session = await ana();

    const response = await preferences(session.accessToken, {
      timeFormat: '24h',
    });

    const expected = { language: null, theme: 'system', timeFormat: '24h' };
    expect(response.status).toBe(200);
    expect(response.body.preferences).toEqual(expected);
    const reread = await readProfile(url, session.accessToken);
    expect(reread.body.preferences).toEqual(expected);
  });

  it.each([
    { field: 'language', value: 'fr-FR', key: 'language.invalid' },
    { field: 'theme', value: 'blue', key: 'theme.invalid' },
    { field: 'timeFormat', value: '36h', key: 'timeFormat.invalid' },
  ])(
    'AC-0011-89 preference value errors: $field "$value"',
    async ({ field, value, key }) => {
      const session = await ana();
      const before = await storedUser(ANA);

      const response = await preferences(session.accessToken, {
        [field]: value,
      });

      expect(response.status).toBe(422);
      expect(response.body).toEqual({ error: key, field });
      expect((await storedUser(ANA)).preferences).toEqual(before.preferences);
    },
  );

  it('AC-0011-90 preferences.required', async () => {
    const session = await ana();

    const response = await preferences(session.accessToken, {});

    expect(response.status).toBe(422);
    expect(response.body).toEqual({ error: 'preferences.required' });
  });

  it('AC-0011-91 preferences 401 and 403', async () => {
    const suspended = await ana({ status: 'suspended' });
    const before = await storedUser(ANA);

    const anonymous = await preferences('', { theme: 'dark' });
    const inactive = await preferences(suspended.accessToken, {
      theme: 'dark',
    });

    expect(anonymous.status).toBe(401);
    expect(anonymous.body).toEqual({ error: 'token.invalid' });
    expect(inactive.status).toBe(403);
    expect(inactive.body).toEqual({ error: 'account.inactive' });
    expect((await storedUser(ANA)).preferences).toEqual(before.preferences);
  });
});

describe('phone', () => {
  it('AC-0011-105 sets the phone in E.164', async () => {
    const session = await ana();

    const response = await phone(session.accessToken, {
      phone: '+55 11 91234-5678',
    });

    expect(response.status).toBe(200);
    expect(response.body.phone).toBe('+5511912345678');
    const reread = await readProfile(url, session.accessToken);
    expect(reread.body.phone).toBe('+5511912345678');
  });

  it.each(['+55 11 1234', '11 91234-5678', '+1 202 555 01234567890'])(
    'AC-0011-107 phone.invalid for "%s"',
    async (value) => {
      const session = await ana();
      await phone(session.accessToken, { phone: '+5511912345678' }).expect(200);

      const response = await phone(session.accessToken, { phone: value });

      expect(response.status).toBe(422);
      expect(response.body).toEqual({ error: 'phone.invalid', field: 'phone' });
      expect((await storedUser(ANA)).phone).toBe('+5511912345678');
    },
  );

  it.each([
    { phone: '+1 416 555 0123', country: 'US' },
    { phone: '+7 701 123 4567', country: 'RU' },
  ])(
    'AC-0011-107 phone.invalid for "$phone" sent as $country (R18: valid for the chosen country)',
    async (body) => {
      const session = await ana();
      await phone(session.accessToken, { phone: '+5511912345678' }).expect(200);

      const response = await phone(session.accessToken, body);

      expect(response.status).toBe(422);
      expect(response.body).toEqual({ error: 'phone.invalid', field: 'phone' });
      expect((await storedUser(ANA)).phone).toBe('+5511912345678');
    },
  );

  it('AC-0011-105 accepts a number of the chosen country that shares its dialing code', async () => {
    const session = await ana();

    const response = await phone(session.accessToken, {
      phone: '+1 416 555 0123',
      country: 'CA',
    });

    expect(response.status).toBe(200);
    expect(response.body.phone).toBe('+14165550123');
  });

  it('AC-0011-111 phone is visible only to the account', async () => {
    const owner = await ana();
    await phone(owner.accessToken, { phone: '+5511912345678' }).expect(200);
    const member = await bruno();
    const tenant = await app
      .post('/v1/tenants', owner.accessToken)
      .send({ name: 'Studio Ana', slug: 'studio-ana' })
      .expect(201);
    await ctx.pool.query(
      `insert into tenant_memberships (id, user_id, tenant_id, role)
       values (gen_random_uuid()::text, $1, $2, 'owner')`,
      [member.user.id, tenant.body.id],
    );

    const responses = [
      await app.get('/v1/auth/me', member.accessToken),
      await app.get('/v1/tenants', member.accessToken),
      await app
        .get(`/v1/tenants/${tenant.body.id}`, member.accessToken)
        .set('X-Tenant-Id', tenant.body.id),
    ];

    for (const response of responses) {
      expect(response.status).toBe(200);
      expect(JSON.stringify(response.body)).not.toContain('912345678');
    }
    const own = await readProfile(url, owner.accessToken);
    expect(own.body.phone).toBe('+5511912345678');
  });
});

describe('registration', () => {
  const consent = () => ({
    acceptedTerms: true,
    marketingOptIn: false,
    termsVersion: LEGAL_VERSIONS.terms,
    privacyVersion: LEGAL_VERSIONS.privacy,
    acceptedAt: new Date().toISOString(),
  });

  async function proof(target: ReturnType<typeof webApp>, email: string) {
    await target.post('/v1/auth/email/code').send({ email }).expect(202);
    const code = codeFrom(await ctx.mailer.waitFor(email));
    const verified = await target
      .post('/v1/auth/email/verify')
      .send({ email, code })
      .expect(200);

    return verified.body.emailVerificationToken as string;
  }

  async function register(
    target: ReturnType<typeof webApp>,
    email: string,
    overrides: object = {},
    headers: Record<string, string> = {},
  ) {
    const emailVerificationToken = await proof(target, email);
    let call = target.post('/v1/auth/register');
    for (const [name, value] of Object.entries(headers)) {
      call = call.set(name, value);
    }

    return call.send({
      provider: 'email',
      email,
      password: 'password123!',
      emailVerificationToken,
      name: 'Nova',
      surname: 'Lima',
      slug: 'nova-lima',
      consent: consent(),
      ...overrides,
    });
  }

  it('AC-0011-72 registration refuses name over 80', async () => {
    const response = await register(app, 'nova@example.com', {
      name: 'N'.repeat(81),
    });

    expect(response.status).toBe(422);
    expect(response.body).toEqual({ error: 'name.max', field: 'name' });
    const { rows } = await ctx.pool.query(
      'select 1 from users where email = $1',
      ['nova@example.com'],
    );
    expect(rows).toHaveLength(0);
  });

  const createdCountry = async (
    target: ReturnType<typeof webApp>,
    headers: Record<string, string>,
  ) => {
    const response = await register(target, 'nova@example.com', {}, headers);
    expect(response.status).toBe(201);
    const profile = await target
      .get('/v1/auth/me', response.body.accessToken)
      .expect(200);

    return profile.body.createdCountry;
  };

  it('AC-0011-117 creation country from the trusted CDN data: reported "PT" through the platform hop', async () => {
    expect(await createdCountry(app, { 'X-Client-Country': 'PT' })).toBe('PT');
  });

  it('AC-0011-117 creation country from the trusted CDN data: no CDN country', async () => {
    expect(await createdCountry(app, {})).toBeNull();
  });

  it.each(['XX', 'T1', 'pt', 'PRT', 'P', '1A', ''])(
    'AC-0011-117 creation country from the trusted CDN data: unusable value "%s" stores null',
    async (value) => {
      expect(
        await createdCountry(app, { 'X-Client-Country': value }),
      ).toBeNull();
    },
  );

  describe('from a caller that is not the web app', () => {
    let untrusted: TestContext;
    let untrustedApp: ReturnType<typeof webApp>;

    beforeAll(async () => {
      // nothing on loopback counts as the platform's hop
      untrusted = await createTestApp({ trustedCallers: '10.9.9.9' });
      untrustedApp = webApp(await listen(untrusted));
    });

    afterAll(async () => {
      await untrusted?.close();
    });

    it('AC-0011-117 creation country from the trusted CDN data: "PT" stated without the platform hop', async () => {
      // the mailer of the other app captures the code, so prove the address there
      const email = 'nova@example.com';
      await untrustedApp
        .post('/v1/auth/email/code')
        .send({ email })
        .expect(202);
      const code = codeFrom(await untrusted.mailer.waitFor(email));
      const verified = await untrustedApp
        .post('/v1/auth/email/verify')
        .send({ email, code })
        .expect(200);

      const response = await untrustedApp
        .post('/v1/auth/register')
        .set('X-Client-Country', 'PT')
        .send({
          provider: 'email',
          email,
          password: 'password123!',
          emailVerificationToken: verified.body.emailVerificationToken,
          name: 'Nova',
          surname: 'Lima',
          slug: 'nova-lima',
          consent: consent(),
        });

      expect(response.status).toBe(201);
      const profile = await untrustedApp
        .get('/v1/auth/me', response.body.accessToken)
        .expect(200);
      expect(profile.body.createdCountry).toBeNull();
      await untrusted.truncate();
    });
  });
});
