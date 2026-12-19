import { Inject } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { CommandHandler, EventBus, type ICommandHandler } from '@nestjs/cqrs';
import type { Profile } from '@planici/schemas';
import { authConfig } from '@config/namespaces/auth.config.js';
import { hashSecret, secretsMatch } from '@shared/crypto/hash.js';
import {
  ExpiredCodeError,
  InvalidCodeError,
  TooManyCodeAttemptsError,
} from '../../domain/errors/auth.errors.js';
import { EmailChangedEvent } from '../../domain/events/auth.events.js';
import { Email } from '../../domain/value-objects/email.vo.js';
import { loadActiveUser } from '../../application/load-active-user.js';
import {
  EMAIL_CHANGE_REPOSITORY,
  type EmailChangeRepository,
} from '../../ports/repositories/email-change.repository.js';
import {
  USER_REPOSITORY,
  type UserRepository,
} from '../../ports/repositories/user.repository.js';
import { ConfirmEmailChangeCommand } from './confirm-email-change.command.js';

/**
 * SPEC-0011 R11-R12, R19: the code replaces the account's e-mail. No session is
 * revoked (AC-0011-68).
 */
@CommandHandler(ConfirmEmailChangeCommand)
export class ConfirmEmailChangeHandler implements ICommandHandler<ConfirmEmailChangeCommand> {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(EMAIL_CHANGE_REPOSITORY)
    private readonly changes: EmailChangeRepository,
    @Inject(authConfig.KEY)
    private readonly config: ConfigType<typeof authConfig>,
    private readonly events: EventBus,
  ) {}

  async execute(command: ConfirmEmailChangeCommand): Promise<Profile> {
    const user = await loadActiveUser(this.users, command.userId);
    const newEmail = Email.create(command.payload.email).value;
    const max = this.config.emailCodeMaxAttempts;

    const request = await this.changes.findLatestOf(user.id, newEmail);

    // none, used or replaced by a newer request: nothing to count attempts on
    if (!request || request.consumedAt) throw new InvalidCodeError();
    if (request.expiresAt.getTime() <= Date.now()) throw new ExpiredCodeError();
    if (request.attempts >= max) throw new TooManyCodeAttemptsError();

    if (!secretsMatch(command.payload.code, request.codeHash)) {
      // the code of an earlier request that a newer one replaced (or that was
      // used): dead, not a guess, so it neither counts nor shows attempts left
      if (
        await this.changes.hasUsedCode(
          user.id,
          newEmail,
          hashSecret(command.payload.code),
        )
      )
        throw new InvalidCodeError();

      const attempts = await this.changes.incrementAttempts(request.id);
      throw attempts >= max
        ? new TooManyCodeAttemptsError()
        : new InvalidCodeError(max - attempts);
    }

    const updated = await this.users.confirmEmailChange(
      user.id,
      request.id,
      newEmail,
      user.email,
    );

    this.events.publish(
      new EmailChangedEvent(
        user.id,
        user.email,
        newEmail,
        user.preferences.language ?? 'pt-BR',
        new Date(),
      ),
    );

    return updated.toProfile();
  }
}
