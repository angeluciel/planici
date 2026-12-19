import type { AddressInfo } from 'node:net';
import request from 'supertest';
import { expect } from 'vitest';
import {
  USER_REPOSITORY,
  type UserRepository,
} from '@modules/auth/ports/repositories/user.repository.js';
import type { MailMessage } from '@modules/mail/mail.service.js';
import { PasswordHasher } from '@shared/crypto/password.hasher.js';
import type { TestContext } from './test-app.js';

// SPEC-0011: shared fixtures of the profile e2e specs. The web app is a caller
// on loopback (SPEC-0009 P-9), so the app listens on 127.0.0.1 and every call
// states its own client address in X-Forwarded-For.

export const PASSWORD = 'Senha#2026';
export const WRONG_PASSWORD = 'Errada#2026';

export async function listen(context: TestContext): Promise<string> {
  await context.app.listen(0, '127.0.0.1');

  return `http://127.0.0.1:${(context.app.getHttpServer().address() as AddressInfo).port}`;
}

let nextAddress = 1;
export const freshAddress = () => `203.0.113.${(nextAddress++ % 250) + 1}`;

type Verb = 'get' | 'post' | 'patch';

export function webApp(url: string) {
  const call =
    (verb: Verb) =>
    (path: string, token?: string, address = freshAddress()) => {
      const test = request(url)[verb](path).set('X-Forwarded-For', address);

      return token ? test.set('Authorization', `Bearer ${token}`) : test;
    };

  return { get: call('get'), post: call('post'), patch: call('patch') };
}

export type AccountOptions = {
  name?: string;
  surname?: string;
  slug?: string;
  withPassword?: boolean;
  status?: 'active' | 'suspended' | 'deleted';
  googleSub?: string;
};

export async function createAccount(
  ctx: TestContext,
  email: string,
  {
    name = 'Ana',
    surname = 'Souza',
    slug = email.split('@')[0] ?? 'conta',
    withPassword = true,
    status = 'active',
    googleSub,
  }: AccountOptions = {},
) {
  const users = ctx.app.get<UserRepository>(USER_REPOSITORY);
  const hasher = ctx.app.get(PasswordHasher);

  const user = await users.create(
    {
      email,
      slug,
      name,
      surname,
      passwordHash: withPassword ? await hasher.hash(PASSWORD) : null,
      emailVerified: true,
    },
    [],
    googleSub ? { providerAccountId: googleSub, email } : undefined,
  );

  if (status !== 'active') await setStatus(ctx, email, status);

  return user;
}

export async function setStatus(
  ctx: TestContext,
  email: string,
  status: 'active' | 'suspended' | 'deleted',
): Promise<void> {
  await ctx.pool.query('update users set status = $1 where email = $2', [
    status,
    email,
  ]);
}

export type SignedIn = {
  accessToken: string;
  refreshToken: string;
  user: Record<string, unknown> & { id: string; email: string };
};

export async function signIn(
  url: string,
  email: string,
  password = PASSWORD,
): Promise<SignedIn> {
  const response = await webApp(url)
    .post('/v1/auth/login')
    .send({ provider: 'email', email, password });
  expect(response.status).toBe(200);

  return response.body as SignedIn;
}

// an active account, already signed in
export async function signedInAccount(
  ctx: TestContext,
  url: string,
  email: string,
  options: AccountOptions = {},
): Promise<SignedIn> {
  await createAccount(ctx, email, { ...options, status: 'active' });
  const session = await signIn(url, email);
  if (options.status && options.status !== 'active') {
    await setStatus(ctx, email, options.status);
  }

  return session;
}

export function sentTo(ctx: TestContext, email: string): MailMessage[] {
  return ctx.mailer.sent.filter((message) => message.to === email);
}

export const pause = (ms = 150) =>
  new Promise((resolve) => setTimeout(resolve, ms));

export async function readProfile(
  url: string,
  token: string,
): Promise<request.Response> {
  return webApp(url).get('/v1/auth/me', token).expect(200);
}
