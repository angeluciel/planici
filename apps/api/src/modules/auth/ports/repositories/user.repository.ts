import type { UpdatePreferencesInput } from '@planici/schemas';
import type { User } from '../../domain/user.entity.js';

export const USER_REPOSITORY = Symbol('USER_REPOSITORY');

export type CreateUserData = {
  email: string;
  slug: string;
  name: string;
  surname: string;
  passwordHash: string | null;
  emailVerified: boolean;
  avatarUrl?: string | null;
  /** ISO 3166-1 alpha-2 reported by the CDN, when trusted (SPEC-0011 R16). */
  createdCountry?: string | null;
};

export type ConsentData = {
  document: 'terms_of_service' | 'privacy_policy' | 'marketing';
  version: string;
  granted: boolean;
  acceptedAt: Date;
  ip: string | null;
  userAgent: string | null;
};

export type GoogleIdentityData = {
  providerAccountId: string;
  email: string | null;
};

export interface UserRepository {
  findByEmail(email: string): Promise<User | null>;
  findById(id: string): Promise<User | null>;
  findByGoogleAccountId(providerAccountId: string): Promise<User | null>;

  emailExists(email: string): Promise<boolean>;
  slugExists(slug: string): Promise<boolean>;

  /**
   * Creates the account, its consent rows, its id link
   */

  create(
    data: CreateUserData,
    consents: ConsentData[],
    identity?: GoogleIdentityData,
  ): Promise<User>;

  linkGoogleIdentity(
    userId: string,
    identity: GoogleIdentityData,
  ): Promise<void>;

  updatePassword(userId: string, passwordHash: string): Promise<void>;
  markEmailVerifier(userId: string): Promise<void>;
  recordLogin(userId: string): Promise<void>;

  /** Throws `SlugTakenError` when another account has the apelido (the own one is fine). */
  updateProfile(
    userId: string,
    data: { name: string; surname: string; slug: string },
  ): Promise<User>;

  /** Merges only the fields sent into the stored preferences. */
  updatePreferences(
    userId: string,
    patch: UpdatePreferencesInput,
  ): Promise<User>;

  /** `null` removes the phone. */
  updatePhone(userId: string, phone: string | null): Promise<User>;

  /**
   * In one transaction: sets the e-mail (verified now), consumes the request and
   * clears the failed sign-ins of the old address. Throws `EmailTakenError` when
   * the address was taken meanwhile; nothing is changed then.
   */
  confirmEmailChange(
    userId: string,
    requestId: string,
    newEmail: string,
    oldEmail: string,
  ): Promise<User>;
}
