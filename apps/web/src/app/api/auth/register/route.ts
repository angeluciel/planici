import { RegisterRequestSchema } from "@planici/schemas";
import { resolveClientCountry } from "../../_lib/client-address";
import { api, readBody, route } from "../../_lib/http";
import { sessionResponse } from "../../_lib/session";

export const POST = route(async (request) => {
	const body = await readBody(request, RegisterRequestSchema);
	const session = await api("/register", {
		body,
		country: resolveClientCountry(request.headers),
	});

	return sessionResponse(session, false, 201);
});
