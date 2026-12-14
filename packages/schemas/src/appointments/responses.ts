import { z } from "zod";

// Responses of SPEC-0014 §7. `startsAt` and `endsAt` are UTC instants.

export const APPOINTMENT_PARTY_STATUSES = ["active", "inactive"] as const;
export const APPOINTMENT_STATUSES = ["scheduled", "confirmed"] as const;

// `client.name` and `service.name` are the current names (R14)
export const AppointmentClientSchema = z.object({
	id: z.string(),
	name: z.string(),
	status: z.enum(APPOINTMENT_PARTY_STATUSES),
});

// `durationMinutes` is the service's current duration, not the appointment's length
export const AppointmentServiceSchema = z.object({
	id: z.string(),
	name: z.string(),
	durationMinutes: z.number().int(),
	status: z.enum(APPOINTMENT_PARTY_STATUSES),
});

export const AppointmentSchema = z.object({
	id: z.string(),
	client: AppointmentClientSchema,
	service: AppointmentServiceSchema,
	startsAt: z.iso.datetime(),
	endsAt: z.iso.datetime(),
	// later specs add values, so a consumer must tolerate unknown ones (§7)
	status: z.enum(APPOINTMENT_STATUSES).or(z.string()),
	// only on a read (R17)
	notes: z.string().nullable(),
	createdAt: z.iso.datetime(),
	updatedAt: z.iso.datetime(),
});

export const AppointmentListItemSchema = AppointmentSchema.omit({ notes: true });

export const AppointmentListResponseSchema = z.object({
	appointments: z.array(AppointmentListItemSchema),
	nextCursor: z.string().nullable(),
});

export type AppointmentResponse = z.infer<typeof AppointmentSchema>;
export type AppointmentListItem = z.infer<typeof AppointmentListItemSchema>;
export type AppointmentListResponse = z.infer<typeof AppointmentListResponseSchema>;
