import { HttpStatus } from '@nestjs/common';
import { DomainError } from '@shared/errors/domain.error.js';

export class EmailTakenError extends DomainError {
  readonly code = 'email.taken';
  readonly status = HttpStatus.CONFLICT;
  readonly field = 'email';
}

export class SlugTakenError extends DomainError {
  readonly code = 'slug.taken';
  readonly status = HttpStatus.CONFLICT;
  readonly field = 'slug';
}

/** The registration accepted a Terms version that is not the current one (SPEC-0013 R6). */
export class TermsOutdatedError extends DomainError {
  readonly code = 'terms.outdated';
  readonly status = HttpStatus.CONFLICT;
  readonly field = 'consent.termsVersion';

  constructor() {
    super('auth error: terms.outdated');
  }
}

/** The registration accepted a Privacy Policy version that is not the current one (SPEC-0013 R6). */
export class PrivacyOutdatedError extends DomainError {
  readonly code = 'privacy.outdated';
  readonly status = HttpStatus.CONFLICT;
  readonly field = 'consent.privacyVersion';

  constructor() {
    super('auth error: privacy.outdated');
  }
}

/**
 * Any failure of an auth query other than a taken e-mail or slug on register,
 * such as a Google account already linked to another user. Drizzle's own error
 * message holds the query parameters (e-mails, names, code, token and password
 * hashes, IPs), so the repositories replace it with this one: a fixed message,
 * the Postgres error code and the constraint name, no `cause`. Not a
 * DomainError: it is a 500.
 */
export class AuthPersistenceError extends Error {
  constructor(
    readonly pgCode: string,
    readonly constraint: string,
  ) {
    super(`auth persistence error (pg ${pgCode})`);
    this.name = 'AuthPersistenceError';
  }
}

export class InvalidCredentialsError extends DomainError {
  readonly code = 'credentials.invalid';
  readonly status = HttpStatus.UNAUTHORIZED;
  readonly field = 'password';
}

export class AccountLockedError extends DomainError {
  readonly code = 'account.locked';
  readonly status = HttpStatus.TOO_MANY_REQUESTS;
  /** `lockedUntil` adds `retryAfterMinutes` (ceil of the minutes left), SPEC-0011 R10. */
  constructor(lockedUntil?: Date) {
    super();
    if (lockedUntil) {
      this.extra = {
        retryAfterMinutes: Math.max(
          1,
          Math.ceil((lockedUntil.getTime() - Date.now()) / 60_000),
        ),
      };
    }
  }
}

export class AccountInactiveError extends DomainError {
  readonly code = 'account.inactive';
  readonly status = HttpStatus.FORBIDDEN;
}

/** Google-only account trying the password form. */
export class NoPasswordSetError extends DomainError {
  readonly code = 'account.no-password';
  readonly status = HttpStatus.CONFLICT;
  readonly field = 'password';
}

export class InvalidCodeError extends DomainError {
  readonly code = 'code.invalid';
  readonly field = 'code';
  constructor(remainingAttempts?: number) {
    super();
    if (remainingAttempts !== undefined) this.extra = { remainingAttempts };
  }
}

/** The signed-in account has no password to prove with (SPEC-0011 R9). */
export class NoCurrentPasswordError extends DomainError {
  readonly code = 'account.no-password';
  readonly status = HttpStatus.CONFLICT;
  readonly field = 'currentPassword';
}

export class CurrentPasswordInvalidError extends DomainError {
  readonly code = 'currentPassword.invalid';
  readonly field = 'currentPassword';
}

export class EmailUnchangedError extends DomainError {
  readonly code = 'email.unchanged';
  readonly field = 'email';
}

export class ExpiredCodeError extends DomainError {
  readonly code = 'code.expired';
  readonly field = 'code';
}

export class TooManyCodeAttemptsError extends DomainError {
  readonly code = 'code.attempts';
  readonly status = HttpStatus.TOO_MANY_REQUESTS;
  readonly field = 'code';
}

export class CodeRateLimitedError extends DomainError {
  readonly code = 'code.rate-limited';
  readonly status = HttpStatus.TOO_MANY_REQUESTS;
}

export class InvalidTokenError extends DomainError {
  readonly code = 'token.invalid';
  readonly status = HttpStatus.UNAUTHORIZED;
}

export class ExpiredTokenError extends DomainError {
  readonly code = 'token.expired';
  readonly status = HttpStatus.UNAUTHORIZED;
}

export class GoogleUnavailableError extends DomainError {
  readonly code = 'google.unavailable';
  readonly status = HttpStatus.SERVICE_UNAVAILABLE;
}

export class GoogleInvalidTokenError extends DomainError {
  readonly code = 'google.invalid';
  readonly status = HttpStatus.UNAUTHORIZED;
}
