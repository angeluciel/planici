import { ProfileSchema, SessionResponseSchema } from "@planici/schemas";
import { type NextRequest, NextResponse } from "next/server";
import { ApiError, parseUpstream } from "./http";

export const ACCESS_COOKIE = "token";
export const REFRESH_COOKIE = "refreshToken";
export const REMEMBER_COOKIE = "rememberMe";

export const TENANT_COOKIE = "tenantId";

// SPEC-0011 R20: the account's preferred language, for the proxy's landing.
// Strictly necessary, so no consent: it exists only alongside a session.
export const LANG_COOKIE = "lang";

export function cookieOptions() {
	return {
		httpOnly: true,
		secure: process.env.NODE_ENV === "production",
		sameSite: "lax" as const,
		path: "/",
	};
}

function refreshMaxAge(): number {
	const match = /^(\d+)([smhd])$/.exec(process.env.JWT_REFRESH_TTL ?? "30d");

	if (!match) throw new ApiError(500);

	const units: Record<string, number> = {
		s: 1,
		m: 60,
		h: 3600,
		d: 86400,
	};

	const seconds = Number(match[1]) * units[match[2]];

	if (!Number.isSafeInteger(seconds) || seconds <= 0) {
		throw new ApiError(500);
	}

	return seconds;
}

// Writes the `lang` cookie from a Profile's preferred language with the refresh
// cookie's lifetime, or deletes it when the language is unset (R15, R20).
export function setLangCookie(
	response: NextResponse,
	language: string | null,
	rememberMe: boolean,
): NextResponse {
	if (language) {
		response.cookies.set(LANG_COOKIE, language, {
			...cookieOptions(),
			...(rememberMe ? { maxAge: refreshMaxAge() } : {}),
		});
	} else {
		response.cookies.set(LANG_COOKIE, "", { ...cookieOptions(), maxAge: 0 });
	}
	return response;
}

export function sessionResponse(
	body: unknown,
	rememberMe = false,
	status = 200,
): NextResponse {
	const session = parseUpstream(SessionResponseSchema, body);
	const persistence = rememberMe ? { maxAge: refreshMaxAge() } : {};

	const response = NextResponse.json(
		{ ok: true, user: session.user },
		{ status },
	);

	const options = cookieOptions();

	response.cookies.set(ACCESS_COOKIE, session.accessToken, {
		...options,
		...(rememberMe ? { maxAge: session.expiresIn } : {}),
	});

	response.cookies.set(REFRESH_COOKIE, session.refreshToken, {
		...options,
		...persistence,
	});

	response.cookies.set(REMEMBER_COOKIE, rememberMe ? "1" : "0", {
		...options,
		...persistence,
	});

	return setLangCookie(response, session.user.preferences.language, rememberMe);
}

export function clearSession(response: NextResponse): NextResponse {
	for (const name of [
		ACCESS_COOKIE,
		REFRESH_COOKIE,
		REMEMBER_COOKIE,
		TENANT_COOKIE,
		LANG_COOKIE,
	]) {
		response.cookies.set(name, "", {
			...cookieOptions(),
			maxAge: 0,
		});
	}

	return response;
}

export function accessToken(request: NextRequest): string {
	const token = request.cookies.get(ACCESS_COOKIE)?.value;

	if (!token) {
		throw new ApiError(401, { error: "session.expired" });
	}
	return token;
}

// A Profile the BFF answers for: the body is the Profile and the `lang` cookie
// follows its preferred language, with the lifetime of the signed-in session.
export function profileResponse(
	request: NextRequest,
	upstream: unknown,
): NextResponse {
	const profile = parseUpstream(ProfileSchema, upstream);
	const rememberMe = request.cookies.get(REMEMBER_COOKIE)?.value === "1";

	return setLangCookie(
		NextResponse.json(profile),
		profile.preferences.language,
		rememberMe,
	);
}
