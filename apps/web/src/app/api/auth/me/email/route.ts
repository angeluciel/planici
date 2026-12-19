import { ConfirmEmailChangeSchema } from "@planici/schemas";
import { api, readBody, route } from "../../../_lib/http";
import { accessToken, profileResponse } from "../../../_lib/session";

export const POST = route(async (request) => {
	const token = accessToken(request);
	const body = await readBody(request, ConfirmEmailChangeSchema);

	return profileResponse(request, await api("/me/email", { token, body }));
});
