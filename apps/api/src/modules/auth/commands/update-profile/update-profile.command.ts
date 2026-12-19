import type { UpdateProfileInput } from '@planici/schemas';

export class UpdateProfileCommand {
  constructor(
    readonly userId: string,
    readonly payload: UpdateProfileInput,
  ) {}
}
