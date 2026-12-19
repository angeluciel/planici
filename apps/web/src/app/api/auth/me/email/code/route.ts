import { RequestEmailChangeSchema } from "@planici/schemas";
import { NextResponse } from "next/server";
import { api, readBody, route } from "../../../../_lib/http";
import { accessToken } from "../../../../_lib/session";

export const POST = route(async (request) => {
	const token = accessToken(request);
	const body = await readBody(request, RequestEmailChangeSchema);

	await api("/me/email/code", { token, body });

	return new NextResponse(null, { status: 202 });
});
