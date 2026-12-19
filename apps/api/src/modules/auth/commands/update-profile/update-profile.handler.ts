import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import type { Profile } from '@planici/schemas';
import { Slug } from '@modules/auth/domain/value-objects/slug.vo.js';
import { loadActiveUser } from '../../application/load-active-user.js';
import {
  USER_REPOSITORY,
  type UserRepository,
} from '../../ports/repositories/user.repository.js';
import { UpdateProfileCommand } from './update-profile.command.js';

/** SPEC-0011 R3-R6: name, surname and apelido of the signed-in account. */
@CommandHandler(UpdateProfileCommand)
export class UpdateProfileHandler implements ICommandHandler<UpdateProfileCommand> {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
  ) {}

  async execute(command: UpdateProfileCommand): Promise<Profile> {
    await loadActiveUser(this.users, command.userId);

    const { name, surname, slug } = command.payload;
    const updated = await this.users.updateProfile(command.userId, {
      name,
      surname,
      slug: Slug.create(slug).value,
    });

    return updated.toProfile();
  }
}
