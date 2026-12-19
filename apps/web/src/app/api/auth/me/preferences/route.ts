import { UpdatePreferencesSchema } from "@planici/schemas";
import { api, readBody, route } from "../../../_lib/http";
import { accessToken, profileResponse } from "../../../_lib/session";

export const PATCH = route(async (request) => {
	const token = accessToken(request);
	const body = await readBody(request, UpdatePreferencesSchema);

	return profileResponse(
		request,
		await api("/me/preferences", { method: "PATCH", token, body }),
	);
});
