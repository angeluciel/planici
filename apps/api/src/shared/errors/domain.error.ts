import { HttpStatus } from '@nestjs/common';

export abstract class DomainError extends Error {
  abstract readonly code: string;
  readonly status: HttpStatus = HttpStatus.BAD_REQUEST;
  readonly field?: string;
  /** Documented extra body fields of specific error keys (api-convention, Extra fields). */
  extra?: Readonly<Record<string, number>>;

  constructor(message?: string) {
    super(message);
    this.name = new.target.name;
  }
}
