import type { LocaleInput } from '@planici/schemas';

export class RequestPasswordResetCommand {
  constructor(
    readonly email: string,
    readonly ip: string | null,
    readonly locale: LocaleInput,
  ) {}
}
