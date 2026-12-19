import { UpdatePhoneSchema } from "@planici/schemas";
import { api, readBody, route } from "../../../_lib/http";
import { accessToken, profileResponse } from "../../../_lib/session";

export const PATCH = route(async (request) => {
	const token = accessToken(request);
	const body = await readBody(request, UpdatePhoneSchema);

	return profileResponse(
		request,
		await api("/me/phone", { method: "PATCH", token, body }),
	);
});
