import { beforeEach, describe, expect, it, vi } from 'vitest';
import { User } from '../../domain/user.entity.js';
import type { RefreshTokenRepository } from '../repositories/refresh-token.repository.js';
import { SessionFactory } from './session.factory.js';
import type { TokenService } from './token.service.js';

const context = { ip: '203.0.113.7', userAgent: 'vitest' };

const user = User.fromProps({
  id: 'user-1',
  email: 'pro@planici.co',
  slug: 'pro',
  name: 'Gael',
  surname: 'The Salve',
  displayName: null,
  avatarUrl: null,
  status: 'active',
  passwordHash: 'stored-hash-example',
  emailVerifiedAt: new Date(),
  passwordChangedAt: null,
  lastLoginAt: null,
  preferences: {},
  phone: null,
  createdAt: new Date('2026-01-01T00:00:00Z'),
  createdCountry: null,
});

class Refused extends Error {}

describe('SessionFactory.issueChecked', () => {
  let tokens: TokenService;
  let refreshTokens: RefreshTokenRepository;
  let factory: SessionFactory;

  beforeEach(() => {
    tokens = {
      signAccessToken: vi
        .fn()
        .mockResolvedValue({ token: 'access', expiresIn: 900 }),
      issueRefreshToken: vi.fn().mockReturnValue({
        token: 'refresh',
        familyId: 'family-1',
        expiresAt: new Date(Date.now() + 60_000),
      }),
    } as unknown as TokenService;

    refreshTokens = {
      store: vi.fn().mockResolvedValue(true),
    } as unknown as RefreshTokenRepository;

    factory = new SessionFactory(tokens, refreshTokens);
  });

  // P-4
  it("issueChecked throws the caller's error and signs no access token when the session is not stored", async () => {
    vi.mocked(refreshTokens.store).mockResolvedValue(false);
    const refusal = new Refused('refused');

    await expect(
      factory.issueChecked(user, context, () => refusal),
    ).rejects.toBe(refusal);
    expect(tokens.signAccessToken).not.toHaveBeenCalled();
  });

  it('issueChecked returns the session when the store succeeds', async () => {
    const session = await factory.issueChecked(
      user,
      context,
      () => new Refused('refused'),
      'family-1',
    );

    expect(session).toMatchObject({
      accessToken: 'access',
      refreshToken: 'refresh',
      expiresIn: 900,
    });
  });
});
