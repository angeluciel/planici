import { UpdateProfileSchema } from "@planici/schemas";
import { api, readBody, route } from "../../_lib/http";
import { accessToken, profileResponse } from "../../_lib/session";

export const GET = route(async (request) => {
	const token = accessToken(request);

	return profileResponse(request, await api("/me", { method: "GET", token }));
});

export const PATCH = route(async (request) => {
	const token = accessToken(request);
	const body = await readBody(request, UpdateProfileSchema);

	return profileResponse(
		request,
		await api("/me", { method: "PATCH", token, body }),
	);
});
