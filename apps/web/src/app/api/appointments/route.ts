import {
	AppointmentListResponseSchema,
	AppointmentSchema,
} from "@planici/schemas";
import { NextResponse } from "next/server";
import { z } from "zod";
import { parseUpstream, readBody, route } from "../_lib/http";
import { appointmentsApi } from "./_lib/appointments";

// GET /api/appointments?from&to&limit&after
// the API validates the query (422 appointmentFrom.*, appointmentTo.*, appointmentRange.invalid,
// limit.invalid, cursor.invalid); nothing else is forwarded
export const GET = route(async (request) => {
	const incoming = request.nextUrl.searchParams;
	const query = new URLSearchParams();

	for (const key of ["from", "to", "limit", "after"]) {
		const value = incoming.get(key);
		if (value !== null) query.set(key, value);
	}

	const suffix = query.size > 0 ? `?${query.toString()}` : "";
	const list = await appointmentsApi(request, suffix, { method: "GET" });

	return NextResponse.json(parseUpstream(AppointmentListResponseSchema, list));
});

// POST /api/appointments
// the body is forwarded as is: the API answers 422 with the field
export const POST = route(async (request) => {
	const body = await readBody(request, z.unknown());
	const appointment = await appointmentsApi(request, "", {
		method: "POST",
		body,
	});

	return NextResponse.json(parseUpstream(AppointmentSchema, appointment), {
		status: 201,
	});
});
