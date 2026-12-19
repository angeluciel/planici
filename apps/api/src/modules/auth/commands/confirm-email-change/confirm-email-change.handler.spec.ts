import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { EventBus } from '@nestjs/cqrs';
import { User } from '@modules/auth/domain/user.entity.js';
import { hashSecret } from '@shared/crypto/hash.js';
import type { EmailChangeRepository } from '../../ports/repositories/email-change.repository.js';
import type { UserRepository } from '../../ports/repositories/user.repository.js';
import { ConfirmEmailChangeCommand } from './confirm-email-change.command.js';
import { ConfirmEmailChangeHandler } from './confirm-email-change.handler.js';

const config = { emailCodeMaxAttempts: 5 } as never;

const user = User.fromProps({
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
});

const request = (overrides: object = {}) => ({
  id: 'req-1',
  userId: 'user-1',
  newEmail: 'nova@example.com',
  codeHash: hashSecret('482913'),
  attempts: 0,
  expiresAt: new Date(Date.now() + 600_000),
  consumedAt: null,
  createdAt: new Date(),
  ...overrides,
});

describe('ConfirmEmailChangeHandler', () => {
  let users: {
    findById: ReturnType<typeof vi.fn>;
    confirmEmailChange: ReturnType<typeof vi.fn>;
  };
  let changes: {
    findLatestOf: ReturnType<typeof vi.fn>;
    incrementAttempts: ReturnType<typeof vi.fn>;
    hasUsedCode: ReturnType<typeof vi.fn>;
  };
  let events: { publish: ReturnType<typeof vi.fn> };
  let handler: ConfirmEmailChangeHandler;

  const run = (code = '482913') =>
    handler.execute(
      new ConfirmEmailChangeCommand('user-1', {
        email: 'nova@example.com',
        code,
      }),
    );

  beforeEach(() => {
    users = {
      findById: vi.fn().mockResolvedValue(user),
      confirmEmailChange: vi.fn().mockResolvedValue(user),
    };
    changes = {
      findLatestOf: vi.fn().mockResolvedValue(request()),
      incrementAttempts: vi.fn(),
      hasUsedCode: vi.fn().mockResolvedValue(false),
    };
    events = { publish: vi.fn() };
    handler = new ConfirmEmailChangeHandler(
      users as unknown as UserRepository,
      changes as unknown as EmailChangeRepository,
      config,
      events as unknown as EventBus,
    );
  });

  it('changes the address and tells the old one', async () => {
    await run();

    expect(users.confirmEmailChange).toHaveBeenCalledWith(
      'user-1',
      'req-1',
      'nova@example.com',
      'ana@example.com',
    );
    expect(events.publish).toHaveBeenCalledWith(
      expect.objectContaining({
        oldEmail: 'ana@example.com',
        newEmail: 'nova@example.com',
        language: 'pt-BR',
      }),
    );
  });

  it.each([
    ['no request', null],
    ['a consumed or replaced request', request({ consumedAt: new Date() })],
  ])('answers code.invalid without extras for %s', async (_label, found) => {
    changes.findLatestOf.mockResolvedValue(found);

    const error = await run().catch((caught) => caught);

    expect(error).toMatchObject({ code: 'code.invalid' });
    expect(error.extra).toBeUndefined();
    expect(changes.incrementAttempts).not.toHaveBeenCalled();
  });

  it('answers code.invalid without extras, and counts nothing, for the code of a replaced request', async () => {
    changes.hasUsedCode.mockResolvedValue(true);

    const error = await run('731594').catch((caught) => caught);

    expect(error).toMatchObject({ code: 'code.invalid' });
    expect(error.extra).toBeUndefined();
    expect(changes.incrementAttempts).not.toHaveBeenCalled();
  });

  it('answers code.expired', async () => {
    changes.findLatestOf.mockResolvedValue(
      request({ expiresAt: new Date(Date.now() - 1) }),
    );

    await expect(run()).rejects.toMatchObject({ code: 'code.expired' });
  });

  it('answers code.attempts when the attempts are used up', async () => {
    changes.findLatestOf.mockResolvedValue(request({ attempts: 5 }));

    await expect(run()).rejects.toMatchObject({ code: 'code.attempts' });
  });

  it('counts a wrong code and says how many attempts are left', async () => {
    changes.incrementAttempts.mockResolvedValue(1);

    await expect(run('000000')).rejects.toMatchObject({
      code: 'code.invalid',
      extra: { remainingAttempts: 4 },
    });
    expect(users.confirmEmailChange).not.toHaveBeenCalled();
  });

  it('answers code.attempts, without remainingAttempts, on the fifth wrong code', async () => {
    changes.incrementAttempts.mockResolvedValue(5);

    const error = await run('000000').catch((caught) => caught);

    expect(error).toMatchObject({ code: 'code.attempts' });
    expect(error.extra).toBeUndefined();
  });
});
