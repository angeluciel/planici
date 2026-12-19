import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import type { Profile, UpdatePreferencesInput } from '@planici/schemas';
import { loadActiveUser } from '../../application/load-active-user.js';
import {
  USER_REPOSITORY,
  type UserRepository,
} from '../../ports/repositories/user.repository.js';
import { UpdatePreferencesCommand } from './update-preferences.command.js';

/** SPEC-0011 R15: merges the preferences sent into the stored ones. */
@CommandHandler(UpdatePreferencesCommand)
export class UpdatePreferencesHandler implements ICommandHandler<UpdatePreferencesCommand> {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
  ) {}

  async execute(command: UpdatePreferencesCommand): Promise<Profile> {
    await loadActiveUser(this.users, command.userId);

    // only the three known keys, whatever else the body carried
    const { language, theme, timeFormat } = command.payload;
    const patch: UpdatePreferencesInput = {
      ...(language !== undefined && { language }),
      ...(theme !== undefined && { theme }),
      ...(timeFormat !== undefined && { timeFormat }),
    };

    const updated = await this.users.updatePreferences(command.userId, patch);
    return updated.toProfile();
  }
}
