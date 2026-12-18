import { Inject } from '@nestjs/common';
import { CommandHandler, EventBus, type ICommandHandler } from '@nestjs/cqrs';
import { hashSecret } from '@shared/crypto/hash.js';
import { PasswordHasher } from '@shared/crypto/password.hasher.js';
import {
  ExpiredTokenError,
  InvalidTokenError,
} from '../../domain/errors/auth.errors.js';
import { PasswordChangedEvent } from '../../domain/events/auth.events.js';
import { Password } from '../../domain/value-objects/password.vo.js';
import {
  PASSWORD_RESET_REPOSITORY,
  type PasswordResetRepository,
} from '../../ports/repositories/password-reset.repository.js';
import {
  USER_REPOSITORY,
  type UserRepository,
} from '../../ports/repositories/user.repository.js';
import { ResetPasswordCommand } from './reset-password.command.js';

@CommandHandler(ResetPasswordCommand)
export class ResetPasswordHandler implements ICommandHandler<ResetPasswordCommand> {
  constructor(
    @Inject(PASSWORD_RESET_REPOSITORY)
    private readonly resets: PasswordResetRepository,
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly events: EventBus,
  ) {}

  async execute(command: ResetPasswordCommand): Promise<void> {
    const stored = await this.resets.findByTokenHash(hashSecret(command.token));

    if (!stored || stored.consumedAt) throw new InvalidTokenError();

    // a gone or inactive account answers before the lifetime does (SPEC-0012 §4.3)
    const user = await this.users.findById(stored.userId);
    if (!user?.isActive) throw new InvalidTokenError();
    if (stored.expiresAt.getTime() <= Date.now()) throw new ExpiredTokenError();

    // um reset de senha nn pode pular a politica de senha segura
    const password = Password.create(command.password);

    const redeemed = await this.resets.redeem({
      tokenId: stored.id,
      userId: user.id,
      email: user.email,
      // bcrypt is slow, so it runs before the transaction
      passwordHash: await this.hasher.hash(password.expose()),
    });
    // another submission of the same link won
    if (!redeemed) throw new InvalidTokenError();

    this.events.publish(new PasswordChangedEvent(user.id, user.email));
  }
}
