import type { ConfirmEmailChangeInput } from '@planici/schemas';

export class ConfirmEmailChangeCommand {
  constructor(
    readonly userId: string,
    readonly payload: ConfirmEmailChangeInput,
  ) {}
}
