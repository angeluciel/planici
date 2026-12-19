import type { UpdatePreferencesInput } from '@planici/schemas';

export class UpdatePreferencesCommand {
  constructor(
    readonly userId: string,
    readonly payload: UpdatePreferencesInput,
  ) {}
}
