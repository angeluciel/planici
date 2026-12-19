import type { RequestEmailChangeInput } from '@planici/schemas';

export class RequestEmailChangeCommand {
  constructor(
    readonly userId: string,
    readonly payload: RequestEmailChangeInput,
    readonly ip: string | null,
  ) {}
}
