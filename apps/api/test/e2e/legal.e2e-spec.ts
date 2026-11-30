import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { codeFrom, createTestApp, TestContext } from '../setup/test-app.js';

const EMAIL = 'ana@example.com';
const PASSWORD = 'password123!';
const CURRENT = { terms: '2026-12-01', privacy: '2026-12-15' };
const OUTDATED = '2026-08-26';

let ctx: TestContext;
const api = () => request(ctx.app.getHttpServer());

type Consent = Record<string, unknown>;

function consent(overrides: Consent = {}): Consent {
  return {
    acceptedTerms: true,
    marketingOptIn: false,
    termsVersion: CURRENT.terms,
    privacyVersion: CURRENT.privacy,
    acceptedAt: new Date().toISOString(),
    ...overrides,
  };
}

function without(source: Consent, key: string): Consent {
  const { [key]: _removed, ...rest } = source;
  return rest;
}

async function verifiedEmailToken(email: string): Promise<string> {
  await api().post('/v1/auth/email/code').send({ email }).expect(202);

  const code = codeFrom(await ctx.mailer.waitFor(email));
  const response = await api()
    .post('/v1/auth/email/verify')
    .send({ email, code })
    .expect(200);

  return response.body.emailVerificationToken;
}

function send(token: string, body: Consent, email = EMAIL, slug = 'ana') {
  return api().post('/v1/auth/register').send({
    provider: 'email',
    email,
    password: PASSWORD,
    emailVerificationToken: token,
    name: 'Ana',
    surname: 'Souza',
    slug,
    consent: body,
  });
}

async function userCount(email = EMAIL): Promise<number> {
  const { rows } = await ctx.pool.query(
    'select count(*)::int as n from users where email = $1',
    [email],
  );
  return rows[0].n;
}

async function consentVersions(userId: string) {
  const { rows } = await ctx.pool.query(
    'select document, version from user_consents where user_id = $1',
    [userId],
  );
  return Object.fromEntries(rows.map((r) => [r.document, r.version]));
}

beforeAll(async () => {
  ctx = await createTestApp({ legalVersions: CURRENT });
});

beforeEach(async () => {
  await ctx.truncate();
});

afterAll(async () => {
  await ctx?.close();
});

describe('legal versions on registration', () => {
  it("AC-0013-09 e-mail registration stores each document's current version on its record", async () => {
    const token = await verifiedEmailToken(EMAIL);

    const response = await send(token, consent()).expect(201);

    const versions = await consentVersions(response.body.user.id);
    expect(versions.terms_of_service).toBe(CURRENT.terms);
    expect(versions.privacy_policy).toBe(CURRENT.privacy);
  });

  it.each([
    ['the Privacy Policy is current', CURRENT.privacy],
    ['both versions are outdated', OUTDATED],
  ])(
    'AC-0013-10 refuses an outdated Terms version, also when %s',
    async (_name, privacy) => {
      const token = await verifiedEmailToken(EMAIL);

      const response = await send(
        token,
        consent({ termsVersion: OUTDATED, privacyVersion: privacy }),
      ).expect(409);

      expect(response.body).toMatchObject({
        error: 'terms.outdated',
        field: 'consent.termsVersion',
      });
      expect(await userCount()).toBe(0);
    },
  );

  it('AC-0013-11 refuses an outdated Privacy Policy version', async () => {
    const token = await verifiedEmailToken(EMAIL);

    const response = await send(
      token,
      consent({ privacyVersion: OUTDATED }),
    ).expect(409);

    expect(response.body).toMatchObject({
      error: 'privacy.outdated',
      field: 'consent.privacyVersion',
    });
    expect(await userCount()).toBe(0);
  });

  it.each([
    ['has no Privacy Policy version', without(consent(), 'privacyVersion')],
    ['has an empty Privacy Policy version', consent({ privacyVersion: '' })],
  ])(
    'AC-0013-12 refuses a missing or empty Privacy Policy version (%s)',
    async (_name, body) => {
      const token = await verifiedEmailToken(EMAIL);

      const response = await send(token, body).expect(422);

      expect(response.body).toMatchObject({
        error: 'privacyVersion.required',
        field: 'consent.privacyVersion',
      });
      expect(await userCount()).toBe(0);
    },
  );

  it.each([
    ['has an empty Terms version', consent({ termsVersion: '' })],
    ['has no Terms version', without(consent(), 'termsVersion')],
  ])(
    'AC-0013-13 refuses an empty or missing Terms version (%s)',
    async (_name, body) => {
      const token = await verifiedEmailToken(EMAIL);

      const response = await send(token, body).expect(422);

      expect(response.body).toMatchObject({
        error: 'termsVersion.required',
        field: 'consent.termsVersion',
      });
      expect(await userCount()).toBe(0);
    },
  );

  it('AC-0013-17 a registration refused as outdated succeeds when sent again with the current versions', async () => {
    const token = await verifiedEmailToken(EMAIL);

    const refused = await send(
      token,
      consent({ termsVersion: OUTDATED, privacyVersion: OUTDATED }),
    ).expect(409);
    expect(refused.body.error).toBe('terms.outdated');

    const response = await send(token, consent()).expect(201);

    const versions = await consentVersions(response.body.user.id);
    expect(versions.terms_of_service).toBe(CURRENT.terms);
    expect(versions.privacy_policy).toBe(CURRENT.privacy);
  });

  it('AC-0013-28 a consent with neither version answers termsVersion.required', async () => {
    const token = await verifiedEmailToken(EMAIL);
    const body = without(without(consent(), 'termsVersion'), 'privacyVersion');

    const response = await send(token, body).expect(422);

    expect(response.body).toMatchObject({
      error: 'termsVersion.required',
      field: 'consent.termsVersion',
    });
    expect(await userCount()).toBe(0);
  });

  it('AC-0013-29 terms.required comes before termsVersion.required', async () => {
    const token = await verifiedEmailToken(EMAIL);

    const response = await send(
      token,
      consent({ acceptedTerms: false, termsVersion: '' }),
    ).expect(422);

    expect(response.body).toMatchObject({
      error: 'terms.required',
      field: 'consent.acceptedTerms',
    });
    expect(await userCount()).toBe(0);
  });

  it('AC-0013-30 an outdated Terms version is refused before email.taken', async () => {
    // no new code can be requested once the account exists, so the proof is reused
    const proof = await verifiedEmailToken(EMAIL);
    const first = await send(proof, consent()).expect(201);
    const before = await ctx.pool.query(
      'select id, slug, password_hash from users where email = $1',
      [EMAIL],
    );

    const response = await send(
      proof,
      consent({ termsVersion: OUTDATED }),
      EMAIL,
      'ana-2',
    ).expect(409);

    expect(response.body).toMatchObject({
      error: 'terms.outdated',
      field: 'consent.termsVersion',
    });
    const after = await ctx.pool.query(
      'select id, slug, password_hash from users where email = $1',
      [EMAIL],
    );
    expect(after.rows).toEqual(before.rows);
    expect(after.rows[0].id).toBe(first.body.user.id);
  });
});

describe('GET /legal/versions', () => {
  it('AC-0013-31 GET /legal/versions answers the current versions without a session, not cached', async () => {
    const response = await api().get('/v1/legal/versions').expect(200);

    expect(response.body).toEqual({
      termsVersion: CURRENT.terms,
      privacyVersion: CURRENT.privacy,
    });
    expect(response.headers['cache-control']).toContain('no-store');
  });
});
