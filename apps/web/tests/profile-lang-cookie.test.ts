// @vitest-environment node
// SPEC-0011 R20, AC-0011-114, -115: the `lang` cookie holds the account's
// preferred language so the proxy can land a signed-in visit in it. It is
// written only alongside a session (httpOnly, SameSite=Lax, the refresh
// cookie's lifetime) and left out when the language is unset. Sign-in,
// registration and renewal write it from the session user (the Profile).
// Only the upstream call `api` is faked; WEB_APP_URL is set with vi.stubEnv.
import type { Profile, SessionResponse } from "@planici/schemas";
import { NextRequest, type NextResponse } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/app/api/_lib/http";
import * as refresh from "@/app/api/auth/refresh/route";
import * as register from "@/app/api/auth/register/route";
import * as session from "@/app/api/auth/session/route";

vi.mock("@/app/api/_lib/http", async (importOriginal) => ({
	...(await importOriginal<typeof import("@/app/api/_lib/http")>()),
	api: vi.fn(),
}));

const WEB_ORIGIN = "http://localhost:3000";

const ANA: Profile = {
	id: "0b6f1c1e-6a4e-4b8e-9a51-1f2d3c4b5a69",
	email: "ana@example.com",
	name: "Ana",
	surname: "Souza",
	slug: "ana-souza",
	displayName: "Ana Souza",
	avatarUrl: null,
	emailVerified: true,
	hasPassword: true,
	createdAt: "2026-12-16T11:00:00.000Z",
	preferences: { language: null, theme: "system", timeFormat: "auto" },
	phone: null,
	createdCountry: null,
};
const ANA_EN: Profile = {
	...ANA,
	preferences: { ...ANA.preferences, language: "en-US" },
};

function sessionOf(user: Profile): SessionResponse {
	return {
		accessToken: "new-access-token",
		refreshToken: "new-refresh-token",
		expiresIn: 900,
		user,
	};
}

function bff(
	method: string,
	path: string,
	options: { body?: unknown; cookies?: string[] } = {},
) {
	const { body, cookies = [] } = options;
	return new NextRequest(`${WEB_ORIGIN}/api${path}`, {
		method,
		headers: {
			origin: WEB_ORIGIN,
			...(body === undefined ? {} : { "content-type": "application/json" }),
			cookie: cookies.join("; "),
		},
		body: body === undefined ? undefined : JSON.stringify(body),
	});
}

const lang = (response: NextResponse) => response.cookies.get("lang");

beforeEach(() => {
	vi.stubEnv("WEB_APP_URL", WEB_ORIGIN);
});
afterEach(() => {
	vi.unstubAllEnvs();
	vi.mocked(api).mockReset();
});

describe("the lang cookie follows the session", () => {
	it("AC-0011-115 sign-in writes it from the preferred language of the session user", async () => {
		vi.mocked(api).mockResolvedValue(sessionOf(ANA_EN));

		const response = await session.POST(
			bff("POST", "/auth/session", {
				cookies: [],
				body: { provider: "email", email: "ana@example.com", password: "x" },
			}),
			undefined,
		);

		expect(lang(response)).toMatchObject({
			value: "en-US",
			httpOnly: true,
			sameSite: "lax",
			path: "/",
		});
	});

	it("AC-0011-114 sign-in with no preferred language leaves no lang cookie value", async () => {
		vi.mocked(api).mockResolvedValue(sessionOf(ANA));

		const response = await session.POST(
			bff("POST", "/auth/session", {
				cookies: ["lang=en-US"],
				body: { provider: "email", email: "ana@example.com", password: "x" },
			}),
			undefined,
		);

		expect(lang(response)).toMatchObject({ value: "", maxAge: 0 });
	});

	it("AC-0011-114 the lang cookie lasts as long as the refresh cookie", async () => {
		vi.mocked(api).mockResolvedValue(sessionOf(ANA_EN));

		const response = await session.POST(
			bff("POST", "/auth/session", {
				cookies: [],
				body: {
					provider: "email",
					email: "ana@example.com",
					password: "x",
					rememberMe: true,
				},
			}),
			undefined,
		);

		expect(lang(response)?.maxAge).toBe(
			response.cookies.get("refreshToken")?.maxAge,
		);
	});

	it("AC-0011-114 registration writes it from the session user", async () => {
		vi.mocked(api).mockResolvedValue(sessionOf(ANA_EN));

		const response = await register.POST(
			bff("POST", "/auth/register", {
				cookies: [],
				body: {
					email: "ana@example.com",
					name: "Ana",
					surname: "Souza",
					slug: "ana-souza",
					consent: {
						acceptedTerms: true,
						marketingOptIn: false,
						termsVersion: "2026-09",
						privacyVersion: "2026-10",
						acceptedAt: "2026-11-01T12:00:00.000Z",
					},
					provider: "email",
					password: "s3nha-forte!",
					emailVerificationToken: "email-proof-token",
				},
			}),
			undefined,
		);

		expect(lang(response)?.value).toBe("en-US");
	});

	it("AC-0011-114 renewing the session writes it from the session user", async () => {
		vi.mocked(api).mockResolvedValue(sessionOf(ANA_EN));

		const response = await refresh.POST(
			bff("POST", "/auth/refresh", { cookies: ["refreshToken=old-refresh"] }),
			undefined,
		);

		expect(lang(response)?.value).toBe("en-US");
	});
});

describe("sign-out", () => {
	it("AC-0011-114 deletes the lang cookie together with the session (see auth-session-route.test.ts)", async () => {
		const response = await session.DELETE(
			bff("DELETE", "/auth/session", {
				cookies: ["token=t", "refreshToken=r", "lang=en-US"],
			}),
			undefined,
		);

		expect(lang(response)).toMatchObject({ value: "", maxAge: 0 });
	});
});
