import { z } from "zod";
import { CursorQuerySchema, LimitQuerySchema } from "../pagination.js";

// Request schemas of SPEC-0014 §6 and §7. A create body is parsed field by
// field in §6 order (client, service, start, end, duration, notes); the list
// query in the order from, to, range, limit, after. The first issue is the
// response.

export const APPOINTMENT_NOTES_MAX_LENGTH = 2000;
// R5: an appointment is at most 24 hours long
export const APPOINTMENT_MAX_DURATION_MINUTES = 1440;
// R12: a listed range is at most 31 days
export const APPOINTMENT_RANGE_MAX_DAYS = 31;

const MINUTE_MS = 60_000;
const MAX_DURATION_MS = APPOINTMENT_MAX_DURATION_MINUTES * MINUTE_MS;
const MAX_RANGE_MS = APPOINTMENT_RANGE_MAX_DAYS * 24 * 60 * MINUTE_MS;

// a malformed id names an appointment that cannot exist: 404, not 422
export const AppointmentIdSchema = z.uuid({ error: "appointment.not-found" });

// a missing value is `required`, anything else wrong is `invalid`
const missingOr = (required: string, invalid: string) => (issue: { input?: unknown }) =>
	issue.input === undefined ? required : invalid;

// ISO-8601 date-time with an offset or `Z`, a real calendar date (R10)
const instant = (required: string, invalid: string) =>
	z.iso.datetime({ offset: true, error: missingOr(required, invalid) });

// R9: seconds and fractions of a second are zero
const isWholeMinute = (value: string) => Date.parse(value) % MINUTE_MS === 0;

export const AppointmentClientIdSchema = z.uuid({
	error: missingOr("appointmentClient.required", "appointmentClient.invalid"),
});

export const AppointmentServiceIdSchema = z.uuid({
	error: missingOr("appointmentService.required", "appointmentService.invalid"),
});

export const AppointmentStartSchema = instant("appointmentStart.required", "appointmentStart.invalid").refine(
	isWholeMinute,
	{ error: "appointmentStart.invalid" },
);

export const AppointmentEndSchema = instant("appointmentEnd.required", "appointmentEnd.invalid").refine(isWholeMinute, {
	error: "appointmentEnd.invalid",
});

// R17: counted as JavaScript string length (the web maxLength counts the same,
// and zod's own `max` counts code points); an empty text means no notes
export const AppointmentNotesSchema = z
	.string({ error: "appointmentNotes.invalid" })
	.refine((notes) => notes.length <= APPOINTMENT_NOTES_MAX_LENGTH, { error: "appointmentNotes.invalid" })
	.transform((notes) => (notes === "" ? undefined : notes))
	.optional();

// §6 step 1. The length check sits between the end and the notes, so the first
// stage carries `notes` through untouched and the second stage parses it. Unknown
// keys (`status`, `source`, ...) are stripped, not refused.
const CreateShapeSchema = z
	.object({
		clientId: AppointmentClientIdSchema,
		serviceId: AppointmentServiceIdSchema,
		startsAt: AppointmentStartSchema,
		endsAt: AppointmentEndSchema,
		notes: z.any().optional(),
	})
	.superRefine((data, ctx) => {
		const length = Date.parse(data.endsAt) - Date.parse(data.startsAt);
		if (length > 0 && length <= MAX_DURATION_MS) return;
		ctx.addIssue({ code: "custom", message: "appointmentDuration.invalid", path: ["endsAt"] });
	});

export const AppointmentCreateRequestSchema = CreateShapeSchema.pipe(
	z.object({
		clientId: z.string(),
		serviceId: z.string(),
		startsAt: z.string(),
		endsAt: z.string(),
		notes: AppointmentNotesSchema,
	}),
);

// the range check sits between `to` and `limit`, so the first stage carries
// `limit` and `after` through untouched and the second stage parses them
const ListRangeSchema = z
	.object({
		from: instant("appointmentFrom.required", "appointmentFrom.invalid"),
		to: instant("appointmentTo.required", "appointmentTo.invalid"),
		limit: z.any().optional(),
		after: z.any().optional(),
	})
	.superRefine((data, ctx) => {
		const length = Date.parse(data.to) - Date.parse(data.from);
		if (length > 0 && length <= MAX_RANGE_MS) return;
		ctx.addIssue({ code: "custom", message: "appointmentRange.invalid", path: ["to"] });
	});

// GET /appointments?from&to&limit&after. R12: exactly 31 days is accepted.
export const AppointmentListQuerySchema = ListRangeSchema.pipe(
	z.object({
		from: z.string(),
		to: z.string(),
		limit: LimitQuerySchema,
		after: CursorQuerySchema,
	}),
);

export type AppointmentCreateRequestInput = z.input<typeof AppointmentCreateRequestSchema>;
export type AppointmentCreateRequestData = z.output<typeof AppointmentCreateRequestSchema>;
export type AppointmentListQueryInput = z.input<typeof AppointmentListQuerySchema>;
export type AppointmentListQueryData = z.output<typeof AppointmentListQuerySchema>;
