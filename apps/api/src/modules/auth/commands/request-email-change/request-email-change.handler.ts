import { Inject } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { CommandHandler, EventBus, type ICommandHandler } from '@nestjs/cqrs';
import { authConfig } from '@config/namespaces/auth.config.js';
import { hashSecret } from '@shared/crypto/hash.js';
import { PasswordHasher } from '@shared/crypto/password.hasher.js';
import { TokenGenerator } from '@shared/crypto/token.generator.js';
import {
  AccountLockedError,
  CodeRateLimitedError,
  CurrentPasswordInvalidError,
  EmailTakenError,
  EmailUnchangedError,
  NoCurrentPasswordError,
} from '../../domain/errors/auth.errors.js';
import { EmailChangeCodeRequestedEvent } from '../../domain/events/auth.events.js';
import { Email } from '../../domain/value-objects/email.vo.js';
import { loadActiveUser } from '../../application/load-active-user.js';
import {
  EMAIL_CHANGE_REPOSITORY,
  type EmailChangeRepository,
} from '../../ports/repositories/email-change.repository.js';
import {
  LOGIN_ATTEMPT_REPOSITORY,
  type LoginAttemptRepository,
} from '../../ports/repositories/login-attempt.repository.js';
import {
  USER_REPOSITORY,
  type UserRepository,
} from '../../ports/repositories/user.repository.js';
import { RequestEmailChangeCommand } from './request-email-change.command.js';

/**
 * SPEC-0011 R7-R13: proves the password, then sends a code to the new address.
 * The order of the checks is part of the contract (plan, API section).
 */
@CommandHandler(RequestEmailChangeCommand)
export class RequestEmailChangeHandler implements ICommandHandler<RequestEmailChangeCommand> {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(LOGIN_ATTEMPT_REPOSITORY)
    private readonly attempts: LoginAttemptRepository,
    @Inject(EMAIL_CHANGE_REPOSITORY)
    private readonly changes: EmailChangeRepository,
    @Inject(authConfig.KEY)
    private readonly config: ConfigType<typeof authConfig>,
    private readonly hasher: PasswordHasher,
    private readonly generator: TokenGenerator,
    private readonly events: EventBus,
  ) {}

  async execute(command: RequestEmailChangeCommand): Promise<void> {
    const user = await loadActiveUser(this.users, command.userId);
    const newEmail = Email.create(command.payload.email).value;

    // the stored address, not the token's, keys the lockout: a change confirmed
    // after the token was issued must not move it
    if (!user.passwordHash) throw new NoCurrentPasswordError();

    const state = await this.attempts.find(user.email);
    if (state?.lockedUntil && state.lockedUntil.getTime() > Date.now())
      throw new AccountLockedError(state.lockedUntil);

    if (
      !(await this.hasher.verify(
        command.payload.currentPassword,
        user.passwordHash,
      ))
    ) {
      const failed = await this.attempts.registerFailure(
        user.email,
        command.ip,
        this.config.loginMaxFailures,
        this.config.loginLockoutMinutes,
      );
      if (failed.lockedUntil && failed.lockedUntil.getTime() > Date.now())
        throw new AccountLockedError(failed.lockedUntil);

      throw new CurrentPasswordInvalidError();
    }

    if (newEmail === user.email) throw new EmailUnchangedError();
    if (await this.users.emailExists(newEmail)) throw new EmailTakenError();

    // the wait is per address, across accounts (R8)
    const latest = await this.changes.findLatestForAddress(newEmail);
    if (
      latest &&
      Date.now() - latest.createdAt.getTime() <
        this.config.emailCodeResendSeconds * 1000
    )
      throw new CodeRateLimitedError();

    const code = this.generator.emailCode();
    await this.changes.issue(
      user.id,
      newEmail,
      hashSecret(code),
      new Date(Date.now() + this.config.emailCodeTtlMinutes * 60_000),
      command.ip,
    );

    this.events.publish(
      new EmailChangeCodeRequestedEvent(
        user.id,
        newEmail,
        code,
        this.config.emailCodeTtlMinutes,
        user.preferences.language ?? command.payload.locale ?? 'pt-BR',
      ),
    );
  }
}
