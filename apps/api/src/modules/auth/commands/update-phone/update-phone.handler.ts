import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import type { Profile } from '@planici/schemas';
import { loadActiveUser } from '../../application/load-active-user.js';
import {
  USER_REPOSITORY,
  type UserRepository,
} from '../../ports/repositories/user.repository.js';
import { UpdatePhoneCommand } from './update-phone.command.js';

/** SPEC-0011 R18: the optional, unverified phone of the account. */
@CommandHandler(UpdatePhoneCommand)
export class UpdatePhoneHandler implements ICommandHandler<UpdatePhoneCommand> {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
  ) {}

  async execute(command: UpdatePhoneCommand): Promise<Profile> {
    await loadActiveUser(this.users, command.userId);

    const updated = await this.users.updatePhone(command.userId, command.phone);
    return updated.toProfile();
  }
}
