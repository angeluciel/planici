// @vitest-environment node
// SPEC-0011 §11 "BFF routes": GET/PATCH /api/auth/me, PATCH /api/auth/me/preferences,
// PATCH /api/auth/me/phone, POST /api/auth/me/email/code, POST /api/auth/me/email,
// and the `lang` cookie (R20) that every Profile they return refreshes. Only the upstream call `api` is faked; WEB_APP_URL is set with
// vi.stubEnv. The browser-facing contracts are the shared schemas.
import type { Profile } from "@planici/schemas";
import { NextRequest, type NextResponse } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, api } from "@/app/api/_lib/http";
import * as requestCode from "@/app/api/auth/me/email/code/route";
import * as confirm from "@/app/api/auth/me/email/route";
import * as phone from "@/app/api/auth/me/phone/route";
import * as preferences from "@/app/api/auth/me/preferences/route";
import * as me from "@/app/api/auth/me/route";

vi.mock("@/app/api/_lib/http", async (importOriginal) => ({
	...(await importOriginal<typeof import("@/app/api/_lib/http")>()),
	api: vi.fn(),
}));

const WEB_ORIGIN = "http://localhost:3000";
const TOKEN = "access-token-of-ana";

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

function bff(
	method: string,
	path: string,
	options: { body?: unknown; cookies?: string[]; origin?: string | null } = {},
) {
	const { body, cookies = [`token=${TOKEN}`], origin = WEB_ORIGIN } = options;
	return new NextRequest(`${WEB_ORIGIN}/api${path}`, {
		method,
		headers: {
			...(origin === null ? {} : { origin }),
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

describe("GET /api/auth/me", () => {
	const read = (cookies?: string[]) =>
		me.GET(bff("GET", "/auth/me", { cookies }), undefined);

	it("AC-0011-10 answers the Profile the API returned", async () => {
		vi.mocked(api).mockResolvedValue(ANA);

		const response = await read();

		expect(api).toHaveBeenCalledWith("/me", { method: "GET", token: TOKEN });
		await expect(response.json()).resolves.toEqual(ANA);
	});

	it("AC-0011-85 writes the lang cookie from the preferred language: httpOnly, SameSite=Lax", async () => {
		vi.mocked(api).mockResolvedValue(ANA_EN);

		const response = await read();

		expect(lang(response)).toMatchObject({
			value: "en-US",
			httpOnly: true,
			sameSite: "lax",
			path: "/",
		});
	});

	it("AC-0011-114 deletes the lang cookie when the language is unset", async () => {
		vi.mocked(api).mockResolvedValue(ANA);

		const response = await read([`token=${TOKEN}`, "lang=en-US"]);

		expect(lang(response)).toMatchObject({ value: "", maxAge: 0 });
	});

	it("AC-0011-21 answers 401 and never calls the API without a token cookie", async () => {
		const response = await read([]);

		expect(response.status).toBe(401);
		expect(api).not.toHaveBeenCalled();
		expect(lang(response)?.value ?? "").toBe("");
	});

	it("AC-0011-46 passes a 403 account.inactive through and sets no lang cookie", async () => {
		vi.mocked(api).mockRejectedValue(
			new ApiError(403, { error: "account.inactive" }),
		);

		const response = await read();

		expect(response.status).toBe(403);
		await expect(response.json()).resolves.toEqual({
			error: "account.inactive",
		});
		expect(lang(response)).toBeUndefined();
	});
});

describe("PATCH /api/auth/me", () => {
	const update = (body: unknown, options = {}) =>
		me.PATCH(bff("PATCH", "/auth/me", { body, ...options }), undefined);

	it("AC-0011-11 sends name, surname and apelido to the API and answers the updated Profile", async () => {
		const updated = {
			...ANA,
			name: "Ana Clara",
			surname: "Lima",
			slug: "ana-clara",
			displayName: "Ana Clara Lima",
		};
		vi.mocked(api).mockResolvedValue(updated);

		const response = await update({
			name: "Ana Clara",
			surname: "Lima",
			slug: "ana-clara",
		});

		expect(api).toHaveBeenCalledWith("/me", {
			method: "PATCH",
			token: TOKEN,
			body: { name: "Ana Clara", surname: "Lima", slug: "ana-clara" },
		});
		expect(response.status).toBe(200);
		await expect(response.json()).resolves.toEqual(updated);
	});

	it("AC-0011-20 sends only the three fields: an id in the body never reaches the API", async () => {
		vi.mocked(api).mockResolvedValue(ANA);

		await update({
			id: "00000000-0000-4000-8000-000000000001",
			name: "Ana",
			surname: "Souza",
			slug: "ana-souza",
		});

		expect(api).toHaveBeenCalledWith("/me", {
			method: "PATCH",
			token: TOKEN,
			body: { name: "Ana", surname: "Souza", slug: "ana-souza" },
		});
	});

	it("AC-0011-13 refuses an empty name with name.required and never calls the API", async () => {
		const response = await update({
			name: "   ",
			surname: "Souza",
			slug: "ana-souza",
		});

		expect(response.status).toBe(400);
		await expect(response.json()).resolves.toEqual({
			error: "name.required",
			field: "name",
		});
		expect(api).not.toHaveBeenCalled();
	});

	it("AC-0011-18 passes 409 slug.taken through", async () => {
		vi.mocked(api).mockRejectedValue(
			new ApiError(409, { error: "slug.taken", field: "slug" }),
		);

		const response = await update({
			name: "Ana",
			surname: "Souza",
			slug: "bruno",
		});

		expect(response.status).toBe(409);
		await expect(response.json()).resolves.toEqual({
			error: "slug.taken",
			field: "slug",
		});
	});

	it("AC-0011-21 answers 401 without a token cookie and never calls the API", async () => {
		const response = await update(
			{ name: "Ana", surname: "Souza", slug: "ana-souza" },
			{ cookies: [] },
		);

		expect(response.status).toBe(401);
		expect(api).not.toHaveBeenCalled();
	});

	it("AC-0011-85 refreshes the lang cookie from the Profile it answers", async () => {
		vi.mocked(api).mockResolvedValue(ANA_EN);

		const response = await update({
			name: "Ana",
			surname: "Souza",
			slug: "ana-souza",
		});

		expect(lang(response)?.value).toBe("en-US");
	});

	it("refuses a cross-site write with 403", async () => {
		const response = await update(
			{ name: "Ana", surname: "Souza", slug: "ana-souza" },
			{ origin: "https://evil.example" },
		);

		expect(response.status).toBe(403);
		expect(api).not.toHaveBeenCalled();
	});
});

describe("PATCH /api/auth/me/preferences", () => {
	const update = (body: unknown, options = {}) =>
		preferences.PATCH(
			bff("PATCH", "/auth/me/preferences", { body, ...options }),
			undefined,
		);

	it("AC-0011-84 sends the field chosen and answers the updated Profile", async () => {
		const updated = {
			...ANA,
			preferences: { ...ANA.preferences, timeFormat: "24h" as const },
		};
		vi.mocked(api).mockResolvedValue(updated);

		const response = await update({ timeFormat: "24h" });

		expect(api).toHaveBeenCalledWith("/me/preferences", {
			method: "PATCH",
			token: TOKEN,
			body: { timeFormat: "24h" },
		});
		await expect(response.json()).resolves.toEqual(updated);
	});

	it("AC-0011-85 choosing a language writes the lang cookie of the Profile answered", async () => {
		vi.mocked(api).mockResolvedValue(ANA_EN);

		const response = await update({ language: "en-US" });

		expect(lang(response)).toMatchObject({ value: "en-US", httpOnly: true });
	});

	it("AC-0011-90 refuses a request with no choice with preferences.required", async () => {
		const response = await update({});

		expect(response.status).toBe(400);
		await expect(response.json()).resolves.toMatchObject({
			error: "preferences.required",
		});
		expect(api).not.toHaveBeenCalled();
	});

	it.each([
		["language", "fr-FR", "language.invalid"],
		["theme", "blue", "theme.invalid"],
		["timeFormat", "36h", "timeFormat.invalid"],
	])("AC-0011-89 refuses %s %s with %s", async (field, value, key) => {
		const response = await update({ [field]: value });

		expect(response.status).toBe(400);
		await expect(response.json()).resolves.toMatchObject({ error: key });
		expect(api).not.toHaveBeenCalled();
	});

	it("AC-0011-91 answers 401 without a token cookie", async () => {
		const response = await update({ theme: "dark" }, { cookies: [] });

		expect(response.status).toBe(401);
		expect(api).not.toHaveBeenCalled();
	});

	it("AC-0011-101 passes a 500 through and leaves the lang cookie alone", async () => {
		vi.mocked(api).mockRejectedValue(new ApiError(500));

		const response = await update({ theme: "dark" });

		expect(response.status).toBe(500);
		expect(lang(response)).toBeUndefined();
	});
});

describe("PATCH /api/auth/me/phone", () => {
	const update = (body: unknown, options = {}) =>
		phone.PATCH(
			bff("PATCH", "/auth/me/phone", { body, ...options }),
			undefined,
		);

	it("AC-0011-105 sends the typed number to the API and answers the Profile with the phone", async () => {
		const updated = { ...ANA, phone: "+5511912345678" };
		vi.mocked(api).mockResolvedValue(updated);

		const response = await update({ phone: "+55 11 91234-5678" });

		expect(api).toHaveBeenCalledTimes(1);
		const [path, options] = vi.mocked(api).mock.calls[0] ?? [];
		expect(path).toBe("/me/phone");
		expect(options).toMatchObject({ method: "PATCH", token: TOKEN });
		const sent = (options?.body as { phone: string }).phone;
		expect(sent.replace(/\D/g, "")).toBe("5511912345678");
		await expect(response.json()).resolves.toEqual(updated);
	});

	it("AC-0011-106 sends null to remove the phone", async () => {
		vi.mocked(api).mockResolvedValue(ANA);

		await update({ phone: null });

		expect(api).toHaveBeenCalledWith("/me/phone", {
			method: "PATCH",
			token: TOKEN,
			body: { phone: null },
		});
	});

	it("AC-0011-107 refuses a number that is not valid for its country with phone.invalid", async () => {
		const response = await update({ phone: "+55 11 1234" });

		expect(response.status).toBe(400);
		await expect(response.json()).resolves.toEqual({
			error: "phone.invalid",
			field: "phone",
		});
		expect(api).not.toHaveBeenCalled();
	});

	it("AC-0011-21 answers 401 without a token cookie", async () => {
		const response = await update({ phone: null }, { cookies: [] });

		expect(response.status).toBe(401);
		expect(api).not.toHaveBeenCalled();
	});
});

describe("POST /api/auth/me/email/code", () => {
	const ask = (body: unknown, options = {}) =>
		requestCode.POST(
			bff("POST", "/auth/me/email/code", { body, ...options }),
			undefined,
		);

	it("AC-0011-24 asks the API for a code with the page language and answers 202 with no body", async () => {
		vi.mocked(api).mockResolvedValue(null);

		const response = await ask({
			email: " Ana.Lima@Example.com ",
			currentPassword: "Senha#2026",
			locale: "en-US",
		});

		expect(api).toHaveBeenCalledWith("/me/email/code", {
			token: TOKEN,
			body: {
				email: "ana.lima@example.com",
				currentPassword: "Senha#2026",
				locale: "en-US",
			},
		});
		expect(response.status).toBe(202);
		expect(await response.text()).toBe("");
	});

	it("AC-0011-30 refuses a missing current password with currentPassword.required", async () => {
		const response = await ask({ email: "ana.lima@example.com" });

		expect(response.status).toBe(400);
		await expect(response.json()).resolves.toEqual({
			error: "currentPassword.required",
			field: "currentPassword",
		});
		expect(api).not.toHaveBeenCalled();
	});

	it("AC-0011-34 refuses a malformed e-mail with email.invalid", async () => {
		const response = await ask({
			email: "ana.lima",
			currentPassword: "Senha#2026",
		});

		expect(response.status).toBe(400);
		await expect(response.json()).resolves.toMatchObject({
			error: "email.invalid",
			field: "email",
		});
		expect(api).not.toHaveBeenCalled();
	});

	it("AC-0011-29 passes currentPassword.invalid through", async () => {
		vi.mocked(api).mockRejectedValue(
			new ApiError(400, {
				error: "currentPassword.invalid",
				field: "currentPassword",
			}),
		);

		const response = await ask({
			email: "ana.lima@example.com",
			currentPassword: "Errada#2026",
		});

		expect(response.status).toBe(400);
		await expect(response.json()).resolves.toEqual({
			error: "currentPassword.invalid",
			field: "currentPassword",
		});
	});

	it("AC-0011-43 passes a 429 account.locked through with retryAfterMinutes", async () => {
		vi.mocked(api).mockRejectedValue(
			new ApiError(429, { error: "account.locked", retryAfterMinutes: 15 }),
		);

		const response = await ask({
			email: "ana.lima@example.com",
			currentPassword: "Senha#2026",
		});

		expect(response.status).toBe(429);
		await expect(response.json()).resolves.toEqual({
			error: "account.locked",
			retryAfterMinutes: 15,
		});
	});

	it("AC-0011-35 passes a 429 code.rate-limited through", async () => {
		vi.mocked(api).mockRejectedValue(
			new ApiError(429, { error: "code.rate-limited" }),
		);

		const response = await ask({
			email: "ana.lima@example.com",
			currentPassword: "Senha#2026",
		});

		expect(response.status).toBe(429);
		await expect(response.json()).resolves.toEqual({
			error: "code.rate-limited",
		});
	});

	it("AC-0011-42 answers 401 without a token cookie", async () => {
		const response = await ask(
			{ email: "ana.lima@example.com", currentPassword: "Senha#2026" },
			{ cookies: [] },
		);

		expect(response.status).toBe(401);
		expect(api).not.toHaveBeenCalled();
	});
});

describe("POST /api/auth/me/email", () => {
	const send = (body: unknown, options = {}) =>
		confirm.POST(
			bff("POST", "/auth/me/email", { body, ...options }),
			undefined,
		);

	it("AC-0011-25 confirms the code and answers the Profile with the new e-mail", async () => {
		const updated = { ...ANA, email: "ana.lima@example.com" };
		vi.mocked(api).mockResolvedValue(updated);

		const response = await send({
			email: "ana.lima@example.com",
			code: "482913",
		});

		expect(api).toHaveBeenCalledWith("/me/email", {
			token: TOKEN,
			body: { email: "ana.lima@example.com", code: "482913" },
		});
		expect(response.status).toBe(200);
		await expect(response.json()).resolves.toEqual(updated);
	});

	it("AC-0011-36 passes a wrong code through with remainingAttempts", async () => {
		vi.mocked(api).mockRejectedValue(
			new ApiError(400, {
				error: "code.invalid",
				field: "code",
				remainingAttempts: 4,
			}),
		);

		const response = await send({
			email: "ana.lima@example.com",
			code: "000000",
		});

		expect(response.status).toBe(400);
		await expect(response.json()).resolves.toEqual({
			error: "code.invalid",
			field: "code",
			remainingAttempts: 4,
		});
	});

	it("AC-0011-98 passes the fifth wrong code through as 429 code.attempts without remainingAttempts", async () => {
		vi.mocked(api).mockRejectedValue(
			new ApiError(429, { error: "code.attempts", field: "code" }),
		);

		const response = await send({
			email: "ana.lima@example.com",
			code: "000000",
		});

		expect(response.status).toBe(429);
		await expect(response.json()).resolves.toEqual({
			error: "code.attempts",
			field: "code",
		});
	});

	it("AC-0011-103 refuses a code that is not 6 digits with code.length", async () => {
		const response = await send({ email: "ana.lima@example.com", code: "482" });

		expect(response.status).toBe(400);
		await expect(response.json()).resolves.toMatchObject({
			error: "code.length",
			field: "code",
		});
		expect(api).not.toHaveBeenCalled();
	});

	it("AC-0011-42 answers 401 without a token cookie", async () => {
		const response = await send(
			{ email: "ana.lima@example.com", code: "482913" },
			{ cookies: [] },
		);

		expect(response.status).toBe(401);
		expect(api).not.toHaveBeenCalled();
	});
});
