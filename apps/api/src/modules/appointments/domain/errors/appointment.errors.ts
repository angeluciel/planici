import { HttpStatus } from '@nestjs/common';
import { DomainError } from '@shared/errors/domain.error.js';

// Error keys and statuses of SPEC-0014 section 6. Every message is fixed and
// code-only (R15): no client data, notes or time in a message, no `cause`.

export class AppointmentClientNotFoundError extends DomainError {
  readonly code = 'client.not-found';
  readonly status = HttpStatus.NOT_FOUND;
  readonly field = 'clientId';

  constructor() {
    super('appointment error: client.not-found');
  }
}

export class AppointmentClientInactiveError extends DomainError {
  readonly code = 'client.inactive';
  readonly status = HttpStatus.CONFLICT;
  readonly field = 'clientId';

  constructor() {
    super('appointment error: client.inactive');
  }
}

export class AppointmentServiceNotFoundError extends DomainError {
  readonly code = 'service.not-found';
  readonly status = HttpStatus.NOT_FOUND;
  readonly field = 'serviceId';

  constructor() {
    super('appointment error: service.not-found');
  }
}

export class AppointmentServiceInactiveError extends DomainError {
  readonly code = 'service.inactive';
  readonly status = HttpStatus.CONFLICT;
  readonly field = 'serviceId';

  constructor() {
    super('appointment error: service.inactive');
  }
}

export class AppointmentConflictError extends DomainError {
  readonly code = 'appointment.conflict';
  readonly status = HttpStatus.CONFLICT;
  readonly field = 'startsAt';

  constructor() {
    super('appointment error: appointment.conflict');
  }
}

export class AppointmentNotFoundError extends DomainError {
  readonly code = 'appointment.not-found';
  readonly status = HttpStatus.NOT_FOUND;

  constructor() {
    super('appointment error: appointment.not-found');
  }
}

export class AppointmentCursorInvalidError extends DomainError {
  readonly code = 'cursor.invalid';
  readonly status = HttpStatus.UNPROCESSABLE_ENTITY;
  readonly field = 'after';

  constructor() {
    super('appointment error: cursor.invalid');
  }
}

/**
 * Any failure of an appointments query other than the ones mapped above.
 * Drizzle's own message holds the query parameters (client ids, times), so the
 * repository replaces it: a fixed message, the Postgres code and the
 * constraint name, no `cause`.
 */
export class AppointmentPersistenceError extends Error {
  constructor(
    readonly pgCode: string,
    readonly constraint: string,
  ) {
    super(`appointment persistence error (pg ${pgCode})`);
    this.name = 'AppointmentPersistenceError';
  }
}
