import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { EventBus } from '@nestjs/cqrs';
import { User } from '@modules/auth/domain/user.entity.js';
import { hashSecret } from '@shared/crypto/hash.js';
import type { PasswordHasher } from '@shared/crypto/password.hasher.js';
import type { TokenGenerator } from '@shared/crypto/token.generator.js';
import type { EmailChangeRepository } from '../../ports/repositories/email-change.repository.js';
import type { LoginAttemptRepository } from '../../ports/repositories/login-attempt.repository.js';
import type { UserRepository } from '../../ports/repositories/user.repository.js';
import { RequestEmailChangeCommand } from './request-email-change.command.js';
import { RequestEmailChangeHandler } from './request-email-change.handler.js';

const config = {
  emailCodeTtlMinutes: 15,
  emailCodeResendSeconds: 60,
  loginMaxFailures: 5,
  loginLockoutMinutes: 15,
} as never;

function account(
  overrides: Partial<Parameters<typeof User.fromProps>[0]> = {},
) {
  return User.fromProps({
    id: 'user-1',
    email: 'ana@example.com',
    slug: 'ana',
    name: 'Ana',
    surname: 'Souza',
    displayName: null,
    avatarUrl: null,
    status: 'active',
    passwordHash: 'hash',
    emailVerifiedAt: new Date(),
    passwordChangedAt: null,
    lastLoginAt: null,
    preferences: {},
    phone: null,
    createdAt: new Date('2026-01-01T00:00:00Z'),
    createdCountry: null,
    ...overrides,
  });
}

const body = (extra: object = {}) => ({
  email: 'nova@example.com',
  currentPassword: 'Senha#2026',
  ...extra,
});

describe('RequestEmailChangeHandler', () => {
  let users: {
    findById: ReturnType<typeof vi.fn>;
    emailExists: ReturnType<typeof vi.fn>;
  };
  let attempts: {
    find: ReturnType<typeof vi.fn>;
    registerFailure: ReturnType<typeof vi.fn>;
  };
  let changes: {
    findLatestForAddress: ReturnType<typeof vi.fn>;
    issue: ReturnType<typeof vi.fn>;
  };
  let hasher: { verify: ReturnType<typeof vi.fn> };
  let events: { publish: ReturnType<typeof vi.fn> };
  let handler: RequestEmailChangeHandler;

  const run = (payload = body()) =>
    handler.execute(
      new RequestEmailChangeCommand('user-1', payload, '203.0.113.7'),
    );

  beforeEach(() => {
    users = {
      findById: vi.fn().mockResolvedValue(account()),
      emailExists: vi.fn().mockResolvedValue(false),
    };
    attempts = {
      find: vi.fn().mockResolvedValue(null),
      registerFailure: vi
        .fn()
        .mockResolvedValue({ failures: 1, lockedUntil: null }),
    };
    changes = {
      findLatestForAddress: vi.fn().mockResolvedValue(null),
      issue: vi.fn().mockResolvedValue(undefined),
    };
    hasher = { verify: vi.fn().mockResolvedValue(true) };
    events = { publish: vi.fn() };

    handler = new RequestEmailChangeHandler(
      users as unknown as UserRepository,
      attempts as unknown as LoginAttemptRepository,
      changes as unknown as EmailChangeRepository,
      config,
      hasher as unknown as PasswordHasher,
      { emailCode: () => '482913' } as unknown as TokenGenerator,
      events as unknown as EventBus,
    );
  });

  it('stores the hashed code and publishes it with the preferred language', async () => {
    users.findById.mockResolvedValue(
      account({ preferences: { language: 'en-US' } }),
    );

    await run(body({ locale: 'pt-BR' }));

    expect(changes.issue).toHaveBeenCalledWith(
      'user-1',
      'nova@example.com',
      hashSecret('482913'),
      expect.any(Date),
      '203.0.113.7',
    );
    expect(events.publish).toHaveBeenCalledWith(
      expect.objectContaining({
        newEmail: 'nova@example.com',
        code: '482913',
        language: 'en-US',
      }),
    );
  });

  it.each([
    [{ locale: 'en-US' }, 'en-US'],
    [{}, 'pt-BR'],
  ])(
    'falls back to the page language, then pt-BR: %j',
    async (extra, language) => {
      await run(body(extra));

      expect(events.publish).toHaveBeenCalledWith(
        expect.objectContaining({ language }),
      );
    },
  );

  it('answers account.no-password on the currentPassword field before anything else', async () => {
    users.findById.mockResolvedValue(account({ passwordHash: null }));

    await expect(run()).rejects.toMatchObject({
      code: 'account.no-password',
      field: 'currentPassword',
    });
    expect(attempts.find).not.toHaveBeenCalled();
  });

  it('answers account.locked with the minutes left, rounded up, before the password check', async () => {
    attempts.find.mockResolvedValue({
      failures: 5,
      lockedUntil: new Date(Date.now() + 90_000),
    });

    await expect(run()).rejects.toMatchObject({
      code: 'account.locked',
      extra: { retryAfterMinutes: 2 },
    });
    expect(hasher.verify).not.toHaveBeenCalled();
  });

  it('keys the lockout by the stored e-mail', async () => {
    await run();

    expect(attempts.find).toHaveBeenCalledWith('ana@example.com');
  });

  it('counts a wrong password and answers currentPassword.invalid', async () => {
    hasher.verify.mockResolvedValue(false);

    await expect(run()).rejects.toMatchObject({
      code: 'currentPassword.invalid',
      field: 'currentPassword',
    });
    expect(attempts.registerFailure).toHaveBeenCalledWith(
      'ana@example.com',
      '203.0.113.7',
      5,
      15,
    );
    expect(changes.issue).not.toHaveBeenCalled();
  });

  it('answers account.locked when the wrong password is the one that locks', async () => {
    hasher.verify.mockResolvedValue(false);
    attempts.registerFailure.mockResolvedValue({
      failures: 5,
      lockedUntil: new Date(Date.now() + 15 * 60_000),
    });

    await expect(run()).rejects.toMatchObject({
      code: 'account.locked',
      extra: { retryAfterMinutes: 15 },
    });
  });

  it('checks email.unchanged against the stored address, then email.taken, then the wait', async () => {
    await expect(run(body({ email: 'ana@example.com' }))).rejects.toMatchObject(
      { code: 'email.unchanged' },
    );

    users.emailExists.mockResolvedValue(true);
    await expect(run()).rejects.toMatchObject({ code: 'email.taken' });
    expect(changes.findLatestForAddress).not.toHaveBeenCalled();

    users.emailExists.mockResolvedValue(false);
    changes.findLatestForAddress.mockResolvedValue({
      createdAt: new Date(Date.now() - 30_000),
    });
    await expect(run()).rejects.toMatchObject({ code: 'code.rate-limited' });
    expect(changes.issue).not.toHaveBeenCalled();
  });
});
