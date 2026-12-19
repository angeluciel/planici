import { describe, expect, it, vi } from 'vitest';
import { User } from '@modules/auth/domain/user.entity.js';
import type { UserRepository } from '../../ports/repositories/user.repository.js';
import { UpdatePhoneCommand } from './update-phone.command.js';
import { UpdatePhoneHandler } from './update-phone.handler.js';

// SPEC-0011 R18. Number validation is the request schema's (e2e AC-0011-107);
// storing and reading back is e2e AC-0011-105.

const base = {
  id: 'user-1',
  email: 'ana@example.com',
  slug: 'ana-souza',
  name: 'Ana',
  surname: 'Souza',
  displayName: 'Ana Souza',
  avatarUrl: null,
  passwordHash: 'hash',
  emailVerifiedAt: new Date(),
  passwordChangedAt: null,
  lastLoginAt: null,
  preferences: {},
  createdAt: new Date('2026-01-01T00:00:00Z'),
  createdCountry: null,
};

function repository(found: User | null, updated?: User) {
  return {
    findById: vi.fn().mockResolvedValue(found),
    updatePhone: vi.fn().mockResolvedValue(updated),
  } as unknown as UserRepository & { updatePhone: ReturnType<typeof vi.fn> };
}

describe('UpdatePhoneHandler', () => {
  it('AC-0011-105 writes the E.164 number and answers the Profile with it', async () => {
    const users = repository(
      User.fromProps({ ...base, status: 'active', phone: null }),
      User.fromProps({ ...base, status: 'active', phone: '+5511912345678' }),
    );

    const profile = await new UpdatePhoneHandler(users).execute(
      new UpdatePhoneCommand('user-1', '+5511912345678'),
    );

    expect(users.updatePhone).toHaveBeenCalledWith('user-1', '+5511912345678');
    expect(profile.phone).toBe('+5511912345678');
  });

  it('AC-0011-106 removes the phone', async () => {
    const users = repository(
      User.fromProps({ ...base, status: 'active', phone: '+5511912345678' }),
      User.fromProps({ ...base, status: 'active', phone: null }),
    );

    const profile = await new UpdatePhoneHandler(users).execute(
      new UpdatePhoneCommand('user-1', null),
    );

    expect(users.updatePhone).toHaveBeenCalledWith('user-1', null);
    expect(profile.phone).toBeNull();
  });

  it('R2 account.inactive, nothing written', async () => {
    const users = repository(
      User.fromProps({ ...base, status: 'suspended', phone: null }),
    );

    await expect(
      new UpdatePhoneHandler(users).execute(
        new UpdatePhoneCommand('user-1', '+5511912345678'),
      ),
    ).rejects.toMatchObject({ code: 'account.inactive' });
    expect(users.updatePhone).not.toHaveBeenCalled();
  });

  it('R2 token.invalid when the account no longer exists, nothing written', async () => {
    const users = repository(null);

    await expect(
      new UpdatePhoneHandler(users).execute(
        new UpdatePhoneCommand('user-1', null),
      ),
    ).rejects.toMatchObject({ code: 'token.invalid' });
    expect(users.updatePhone).not.toHaveBeenCalled();
  });
});
