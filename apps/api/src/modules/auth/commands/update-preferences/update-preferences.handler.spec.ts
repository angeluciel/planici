import { describe, expect, it, vi } from 'vitest';
import { User } from '@modules/auth/domain/user.entity.js';
import type { UserRepository } from '../../ports/repositories/user.repository.js';
import { UpdatePreferencesCommand } from './update-preferences.command.js';
import { UpdatePreferencesHandler } from './update-preferences.handler.js';

const base = {
  id: 'user-1',
  email: 'ana@example.com',
  slug: 'ana',
  name: 'Ana',
  surname: 'Souza',
  displayName: null,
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

describe('UpdatePreferencesHandler', () => {
  it('merges only the fields sent and answers the Profile', async () => {
    const active = User.fromProps({ ...base, status: 'active' });
    const updated = User.fromProps({
      ...base,
      status: 'active',
      preferences: { theme: 'dark' },
    });
    const users = {
      findById: vi.fn().mockResolvedValue(active),
      updatePreferences: vi.fn().mockResolvedValue(updated),
    } as unknown as UserRepository;

    const profile = await new UpdatePreferencesHandler(users).execute(
      new UpdatePreferencesCommand('user-1', { theme: 'dark' }),
    );

    expect(users.updatePreferences).toHaveBeenCalledWith('user-1', {
      theme: 'dark',
    });
    expect(profile.preferences).toEqual({
      language: null,
      theme: 'dark',
      timeFormat: 'auto',
    });
  });

  it('refuses an inactive account without writing', async () => {
    const users = {
      findById: vi
        .fn()
        .mockResolvedValue(User.fromProps({ ...base, status: 'suspended' })),
      updatePreferences: vi.fn(),
    } as unknown as UserRepository;

    await expect(
      new UpdatePreferencesHandler(users).execute(
        new UpdatePreferencesCommand('user-1', { theme: 'dark' }),
      ),
    ).rejects.toMatchObject({ code: 'account.inactive' });
    expect(users.updatePreferences).not.toHaveBeenCalled();
  });
});
