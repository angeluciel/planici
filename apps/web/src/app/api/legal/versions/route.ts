import { LegalVersionsResponseSchema } from "@planici/schemas";
import { NextResponse } from "next/server";
import { api, parseUpstream, route } from "../../_lib/http";

// SPEC-0013 §7: public, no session; route() marks the answer no-store.
export const GET = route(async () =>
	NextResponse.json(
		parseUpstream(
			LegalVersionsResponseSchema,
			await api("/versions", { method: "GET", resource: "legal" }),
		),
	),
);
