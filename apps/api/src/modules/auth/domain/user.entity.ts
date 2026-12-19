import {
  type Preferences,
  type Profile,
  toPreferences,
} from '@planici/schemas';
import {
  AccountInactiveError,
  NoPasswordSetError,
} from './errors/auth.errors.js';

export type UserStatus = 'active' | 'suspended' | 'deleted';

export type UserProps = {
  id: string;
  email: string;
  slug: string;
  name: string;
  surname: string;
  displayName: string | null;
  avatarUrl: string | null;
  status: UserStatus;
  passwordHash: string | null;
  emailVerifiedAt: Date | null;
  passwordChangedAt: Date | null;
  lastLoginAt: Date | null;
  preferences: unknown;
  phone: string | null;
  createdAt: Date;
  createdCountry: string | null;
};

/**
 * The account aggregate.
 */

export class User {
  private constructor(private readonly props: UserProps) {}

  static fromProps(props: UserProps): User {
    return new User(props);
  }

  get id(): string {
    return this.props.id;
  }

  get email(): string {
    return this.props.email;
  }

  get slug(): string {
    return this.props.slug;
  }

  get name(): string {
    return this.props.name;
  }

  get surname(): string {
    return this.props.surname;
  }

  get displayName(): string {
    return (
      this.props.displayName ??
      `${this.props.name} ${this.props.surname}`.trim()
    );
  }

  get avatarUrl(): string | null {
    return this.props.avatarUrl;
  }

  get passwordHash(): string | null {
    return this.props.passwordHash;
  }

  get emailVerified(): boolean {
    return this.props.emailVerifiedAt !== null;
  }

  get preferences(): Preferences {
    return toPreferences(this.props.preferences);
  }

  get phone(): string | null {
    return this.props.phone;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  get createdCountry(): string | null {
    return this.props.createdCountry;
  }

  get hasPassword(): boolean {
    return this.props.passwordHash !== null;
  }

  get isActive(): boolean {
    return this.props.status === 'active';
  }

  /**
   * only an active account can login
   */
  assertCanAuthenticate(): void {
    if (!this.isActive) throw new AccountInactiveError();
  }

  /** A google-only account has no hash to compare against */
  assertHasPassword(): asserts this is User & { passwordHash: string } {
    if (!this.props.passwordHash) throw new NoPasswordSetError();
  }

  /** SPEC-0011 §7: the account as the owner sees it (GET /auth/me and the session). */
  toProfile(): Profile {
    return {
      id: this.id,
      email: this.email,
      name: this.name,
      surname: this.surname,
      slug: this.slug,
      displayName: this.displayName,
      avatarUrl: this.avatarUrl,
      emailVerified: this.emailVerified,
      hasPassword: this.hasPassword,
      createdAt: this.createdAt.toISOString(),
      preferences: this.preferences,
      phone: this.phone,
      createdCountry: this.createdCountry as Profile['createdCountry'],
    };
  }
}
