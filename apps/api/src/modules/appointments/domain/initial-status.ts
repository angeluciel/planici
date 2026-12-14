import type { AppointmentStatus } from '../ports/appointment.repository.js';

/**
 * The status of an appointment the professional creates (SPEC-0014 R7). The one
 * place that picks it: a later tenant setting can choose `confirmed` here with
 * no contract change.
 */
export function initialStatus(): AppointmentStatus {
  return 'scheduled';
}
