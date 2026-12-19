import type { LocaleInput } from '@planici/schemas';
import { DomainEvent } from '@shared/domain-events.js';

/** Raised before the account exists */
export class EmailCodeRequestedEvent extends DomainEvent {
  constructor(
    readonly email: string,
    readonly code: string,
    readonly expiresInMinutes: number,
  ) {
    super();
  }
}

export class UserRegisteredEvent extends DomainEvent {
  constructor(
    readonly userId: string,
    readonly email: string,
    readonly name: string,
  ) {
    super();
  }
}

export class PasswordResetRequestedEvent extends DomainEvent {
  constructor(
    readonly userId: string,
    readonly email: string,
    readonly name: string,
    readonly token: string,
    readonly expiresInMinutes: number,
    readonly locale: LocaleInput,
  ) {
    super();
  }
}

export class PasswordChangedEvent extends DomainEvent {
  constructor(
    readonly userId: string,
    readonly email: string,
  ) {
    super();
  }
}

/** The code of an e-mail change, sent to the new address (SPEC-0011 R7). */
export class EmailChangeCodeRequestedEvent extends DomainEvent {
  constructor(
    readonly userId: string,
    readonly newEmail: string,
    readonly code: string,
    readonly expiresInMinutes: number,
    readonly language: LocaleInput,
  ) {
    super();
  }
}

/** The account's e-mail changed; the old address is told (SPEC-0011 R19). */
export class EmailChangedEvent extends DomainEvent {
  constructor(
    readonly userId: string,
    readonly oldEmail: string,
    readonly newEmail: string,
    readonly language: LocaleInput,
    readonly changedAt: Date,
  ) {
    super();
  }
}
