import { NextResponse } from "next/server";
import { z } from "zod";
import { api, readBody, route } from "@/app/api/_lib/http";
import { clearSession } from "@/app/api/_lib/session";

// The API validates the body, so its 422 reaches the page as is (SPEC-0012 R15).
const JsonObject = z.record(z.string(), z.unknown());

export const POST = route(async (request) => {
	const body = await readBody(request, JsonObject);

	await api("/password/reset", { body });

	return clearSession(new NextResponse(null, { status: 204 }));
});
