import {
	type AppointmentCreateRequestInput,
	type AppointmentListItem,
	AppointmentListResponseSchema,
	type AppointmentResponse,
	AppointmentSchema,
} from "@planici/schemas";
import type { z } from "zod";
import { type ApiFailure, apiFailure, createSessionClient } from "./client";

export const appointmentsClient = createSessionClient("/api/appointments");

export type AppointmentResult =
	| { ok: true; appointment: AppointmentResponse }
	| ApiFailure;
export type AppointmentPageResult =
	| { ok: true; appointments: AppointmentListItem[]; nextCursor: string | null }
	| ApiFailure;

export type ListAppointmentsParams = {
	/** UTC instant, inclusive */
	from: string;
	/** UTC instant, exclusive */
	to: string;
	limit?: number;
	after?: string;
};

const UNEXPECTED: ApiFailure = { ok: false, error: "unexpected" };

function parsed<T>(schema: z.ZodType<T>, data: unknown): T | null {
	const result = schema.safeParse(data);
	return result.success ? result.data : null;
}

function asAppointment(data: unknown): AppointmentResult {
	const appointment = parsed(AppointmentSchema, data);
	return appointment ? { ok: true, appointment } : UNEXPECTED;
}

// one page of the appointments overlapping [from, to)
export async function listAppointments(
	options: ListAppointmentsParams,
): Promise<AppointmentPageResult> {
	try {
		const params: Record<string, string> = {
			from: options.from,
			to: options.to,
		};
		if (options.limit) params.limit = String(options.limit);
		if (options.after) params.after = options.after;

		const response = await appointmentsClient.get<unknown>("", { params });
		const list = parsed(AppointmentListResponseSchema, response.data);
		return list
			? {
					ok: true,
					appointments: list.appointments,
					nextCursor: list.nextCursor,
				}
			: UNEXPECTED;
	} catch (error) {
		return apiFailure(error);
	}
}

export async function getAppointment(id: string): Promise<AppointmentResult> {
	try {
		const response = await appointmentsClient.get<unknown>(
			`/${encodeURIComponent(id)}`,
		);
		return asAppointment(response.data);
	} catch (error) {
		return apiFailure(error);
	}
}

export async function createAppointment(
	body: AppointmentCreateRequestInput,
): Promise<AppointmentResult> {
	try {
		const response = await appointmentsClient.post<unknown>("", body);
		return asAppointment(response.data);
	} catch (error) {
		return apiFailure(error);
	}
}
