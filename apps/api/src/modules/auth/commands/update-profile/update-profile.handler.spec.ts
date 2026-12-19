import { describe, expect, it, vi } from 'vitest';
import { User } from '@modules/auth/domain/user.entity.js';
import type { UserRepository } from '../../ports/repositories/user.repository.js';
import { UpdateProfileCommand } from './update-profile.command.js';
import { UpdateProfileHandler } from './update-profile.handler.js';

// SPEC-0011 R2-R6. What reaches the database (trim, slug.taken, own apelido)
// stays in apps/api/test/e2e/profile.e2e-spec.ts.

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
  phone: null,
  createdAt: new Date('2026-01-01T00:00:00Z'),
  createdCountry: null,
};

const payload = { name: 'Ana Maria', surname: 'Souza', slug: 'ana-souza' };

function repository(found: User | null, updated?: User) {
  return {
    findById: vi.fn().mockResolvedValue(found),
    updateProfile: vi.fn().mockResolvedValue(updated),
  } as unknown as UserRepository & {
    updateProfile: ReturnType<typeof vi.fn>;
  };
}

describe('UpdateProfileHandler', () => {
  it('AC-0011-11 writes name, surname and apelido and answers the Profile', async () => {
    const updated = User.fromProps({
      ...base,
      status: 'active',
      name: 'Ana Maria',
      displayName: 'Ana Maria Souza',
    });
    const users = repository(
      User.fromProps({ ...base, status: 'active' }),
      updated,
    );

    const profile = await new UpdateProfileHandler(users).execute(
      new UpdateProfileCommand('user-1', payload),
    );

    expect(users.updateProfile).toHaveBeenCalledWith('user-1', payload);
    expect(profile).toMatchObject({
      id: 'user-1',
      name: 'Ana Maria',
      surname: 'Souza',
      slug: 'ana-souza',
      displayName: 'Ana Maria Souza',
      email: 'ana@example.com',
    });
  });

  it('AC-0011-11 stores the apelido in its normalised form', async () => {
    const active = User.fromProps({ ...base, status: 'active' });
    const users = repository(active, active);

    await new UpdateProfileHandler(users).execute(
      new UpdateProfileCommand('user-1', { ...payload, slug: ' Ana-Souza ' }),
    );

    expect(users.updateProfile).toHaveBeenCalledWith('user-1', payload);
  });

  it('AC-0011-22 account.inactive on update, nothing written', async () => {
    const users = repository(User.fromProps({ ...base, status: 'suspended' }));

    await expect(
      new UpdateProfileHandler(users).execute(
        new UpdateProfileCommand('user-1', payload),
      ),
    ).rejects.toMatchObject({ code: 'account.inactive' });
    expect(users.updateProfile).not.toHaveBeenCalled();
  });

  it('AC-0011-21 token.invalid when the account no longer exists, nothing written', async () => {
    const users = repository(null);

    await expect(
      new UpdateProfileHandler(users).execute(
        new UpdateProfileCommand('user-1', payload),
      ),
    ).rejects.toMatchObject({ code: 'token.invalid' });
    expect(users.updateProfile).not.toHaveBeenCalled();
  });
});
