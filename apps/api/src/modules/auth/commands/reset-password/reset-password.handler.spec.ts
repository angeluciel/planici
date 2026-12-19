import { getRounds } from 'bcryptjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authConfig } from '@config/namespaces/auth.config.js';
import { User } from '@modules/auth/domain/user.entity.js';
import { PasswordHasher } from '@shared/crypto/password.hasher.js';
import type { EventBus } from '@nestjs/cqrs';
import type { PasswordResetRepository } from '../../ports/repositories/password-reset.repository.js';
import type { UserRepository } from '../../ports/repositories/user.repository.js';
import { ResetPasswordCommand } from './reset-password.command.js';
import { ResetPasswordHandler } from './reset-password.handler.js';

const PASSWORD = 'NovaSenha1!';

const user = User.fromProps({
  id: 'user-1',
  email: 'ana@example.com',
  slug: 'ana',
  name: 'Ana',
  surname: 'Souza',
  displayName: null,
  avatarUrl: null,
  status: 'active',
  passwordHash: 'old-hash',
  emailVerifiedAt: new Date(),
  passwordChangedAt: null,
  lastLoginAt: null,
  preferences: {},
  phone: null,
  createdAt: new Date('2026-01-01T00:00:00Z'),
  createdCountry: null,
});

describe('ResetPasswordHandler', () => {
  let redeem: ReturnType<typeof vi.fn>;
  let handler: ResetPasswordHandler;

  beforeEach(() => {
    // the production default: no BCRYPT_COST in the environment
    delete process.env.BCRYPT_COST;
    const hasher = new PasswordHasher(authConfig());

    redeem = vi.fn().mockResolvedValue(true);
    const resets = {
      findByTokenHash: vi.fn().mockResolvedValue({
        id: 'token-1',
        userId: 'user-1',
        expiresAt: new Date(Date.now() + 600_000),
        consumedAt: null,
      }),
      redeem,
    } as unknown as PasswordResetRepository;
    const users = {
      findById: vi.fn().mockResolvedValue(user),
    } as unknown as UserRepository;
    const events = { publish: vi.fn() } as unknown as EventBus;

    handler = new ResetPasswordHandler(resets, users, hasher, events);
  });

  it('AC-0012-20 stores a bcrypt hash with cost 12 or more, never the password', async () => {
    await handler.execute(new ResetPasswordCommand('token', PASSWORD));

    const { passwordHash } = redeem.mock.calls[0]?.[0] ?? {};
    expect(passwordHash).toMatch(/^\$2[aby]\$\d{2}\$/);
    expect(getRounds(passwordHash)).toBeGreaterThanOrEqual(12);
    expect(passwordHash).not.toContain(PASSWORD);
  });
});
