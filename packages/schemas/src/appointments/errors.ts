// Error codes of SPEC-0014 §6, returned as { error, field? }.
// `client.inactive` and `service.inactive` are new. `client.not-found`,
// `service.not-found`, `limit.invalid` and `cursor.invalid` already exist and
// are repeated here, as in SERVICE_ERROR_CODES.
// Append only; never reorder or rename.

export const APPOINTMENT_ERROR_CODES = [
	"appointmentClient.required",
	"appointmentClient.invalid",
	"appointmentService.required",
	"appointmentService.invalid",
	"appointmentStart.required",
	"appointmentStart.invalid",
	"appointmentEnd.required",
	"appointmentEnd.invalid",
	"appointmentDuration.invalid",
	"appointmentNotes.invalid",
	"client.not-found",
	"client.inactive",
	"service.not-found",
	"service.inactive",
	"appointment.conflict",
	"appointment.not-found",
	"appointmentFrom.required",
	"appointmentFrom.invalid",
	"appointmentTo.required",
	"appointmentTo.invalid",
	"appointmentRange.invalid",
	"limit.invalid",
	"cursor.invalid",
] as const;

export type AppointmentErrorCode = (typeof APPOINTMENT_ERROR_CODES)[number];
