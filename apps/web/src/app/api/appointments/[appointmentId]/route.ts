import { AppointmentSchema } from "@planici/schemas";
import { NextResponse } from "next/server";
import { parseUpstream, route } from "../../_lib/http";
import { appointmentIdParam, appointmentsApi } from "../_lib/appointments";

type Context = { params: Promise<{ appointmentId: string }> };

// GET /api/appointments/:appointmentId
export const GET = route<Context>(async (request, { params }) => {
	const appointmentId = appointmentIdParam((await params).appointmentId);
	const appointment = await appointmentsApi(request, `/${appointmentId}`, {
		method: "GET",
	});

	return NextResponse.json(parseUpstream(AppointmentSchema, appointment));
});
