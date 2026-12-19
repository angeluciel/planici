// @vitest-environment node
// SPEC-0015 AC-0015-01 to AC-0015-08, AC-0015-11, AC-0015-13, AC-0015-15: the
// proxy's answers for unknown addresses. An unknown address under a language
// passes through (the catch-all page answers 404), an address without a
// language goes to the visitor's language first, then the sign-in rule runs.
// The REAL next-intl middleware runs (see legal-proxy.test.ts).
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { proxy } from "@/proxy";

const SECRET = "test-secret-for-not-found-proxy";
const ORIGIN = "http://localhost:3000";

function base64Url(bytes: Uint8Array | string): string {
	const raw =
		typeof bytes === "string"
			? bytes
			: String.fromCharCode(...Array.from(bytes));
	return btoa(raw).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function signedJwt(): Promise<string> {
	const header = base64Url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
	const payload = base64Url(
		JSON.stringify({
			sub: "0b6f1c1e-6a4e-4b8e-9a51-1f2d3c4b5a69",
			iat: Math.floor(Date.now() / 1000),
			exp: Math.floor(Date.now() / 1000) + 900,
		}),
	);
	const key = await crypto.subtle.importKey(
		"raw",
		new TextEncoder().encode(SECRET),
		{ name: "HMAC", hash: "SHA-256" },
		false,
		["sign"],
	);
	const signature = await crypto.subtle.sign(
		"HMAC",
		key,
		new TextEncoder().encode(`${header}.${payload}`),
	);
	return `${header}.${payload}.${base64Url(new Uint8Array(signature))}`;
}

function visit(
	path: string,
	options: { acceptLanguage?: string; cookies?: string[] } = {},
) {
	const headers: Record<string, string> = {};
	if (options.acceptLanguage)
		headers["accept-language"] = options.acceptLanguage;
	if (options.cookies?.length) headers.cookie = options.cookies.join("; ");
	return proxy(new NextRequest(`${ORIGIN}${path}`, { headers }));
}

function redirectedTo(response: Response): string | null {
	const location = response.headers.get("location");
	return location ? new URL(location, ORIGIN).pathname : null;
}

function redirectUrl(response: Response): URL {
	const location = response.headers.get("location");
	if (!location) throw new Error("expected a redirect");
	return new URL(location, ORIGIN);
}

async function signedIn() {
	return { cookies: [`token=${await signedJwt()}`, "refreshToken=refresh"] };
}

beforeEach(() => {
	vi.stubEnv("JWT_SECRET", SECRET);
});
afterEach(() => {
	vi.unstubAllEnvs();
});

describe("unknown address under a language", () => {
	it.each([
		"/pt-BR/pagina-que-nao-existe",
		"/en-US/no-such-page",
		"/en-US/a/b/c",
		"/pt-BR/login/extra",
		"/en-US/fr-FR/inicio",
		"/pt-BR/report.pdf",
	])("AC-0015-01 AC-0015-02 AC-0015-03 lets an unknown address under a language through without a redirect (%s)", async (path) => {
		const response = await visit(path);

		expect(response.headers.get("location")).toBeNull();
		expect(response.status).toBe(200);
	});

	it("AC-0015-06 does not redirect a signed-in user away from an unknown address", async () => {
		const response = await visit(
			"/pt-BR/pagina-que-nao-existe",
			await signedIn(),
		);

		expect(response.headers.get("location")).toBeNull();
		expect(response.status).toBe(200);
	});

	it("AC-0015-13 does not redirect an address in pt-BR when the saved language is en-US", async () => {
		const response = await visit("/pt-BR/pagina-que-nao-existe", {
			cookies: ["NEXT_LOCALE=en-US"],
		});

		expect(response.headers.get("location")).toBeNull();
		expect(response.status).toBe(200);
	});
});

describe("address without a language", () => {
	it.each([
		{ saved: "none", browser: "en-US", destination: "/en-US/no-such-page" },
		{ saved: "pt-BR", browser: "en-US", destination: "/pt-BR/no-such-page" },
		{ saved: "none", browser: "fr-FR", destination: "/pt-BR/no-such-page" },
	])("AC-0015-04 redirects /no-such-page by saved language, then browser, then pt-BR (saved $saved, browser $browser)", async ({
		saved,
		browser,
		destination,
	}) => {
		const response = await visit("/no-such-page", {
			acceptLanguage: browser,
			cookies: saved === "none" ? [] : [`NEXT_LOCALE=${saved}`],
		});

		expect(response.status).toBeGreaterThanOrEqual(300);
		expect(response.status).toBeLessThan(400);
		expect(redirectedTo(response)).toBe(destination);
	});

	it("AC-0015-05 keeps an unsupported language in the address and adds the visitor's language", async () => {
		const response = await visit("/fr-FR/inicio", { acceptLanguage: "en-US" });

		expect(response.status).toBeGreaterThanOrEqual(300);
		expect(response.status).toBeLessThan(400);
		expect(redirectedTo(response)).toBe("/en-US/fr-FR/inicio");
	});
});

describe("unknown address below an area that requires sign-in", () => {
	it("AC-0015-07 sends a visitor without a session to sign-in with next from an unknown address below an organization", async () => {
		const response = await visit(
			"/pt-BR/orgs/studio-ana-4f9k2m7x1q/nao-existe",
		);

		const url = redirectUrl(response);
		expect(response.status).toBeGreaterThanOrEqual(300);
		expect(response.status).toBeLessThan(400);
		expect(url.pathname).toBe("/pt-BR/login");
		expect(url.searchParams.get("next")).toBe(
			"/orgs/studio-ana-4f9k2m7x1q/nao-existe",
		);
	});

	it.each([
		"studio-ana-4f9k2m7x1q",
		"studio-bia-7h2k9m4x3p",
		"studio-zzz-0000000000",
	])("AC-0015-08 lets a signed-in user through to an unknown address below any organization (%s)", async (organization) => {
		const response = await visit(
			`/en-US/orgs/${organization}/no-such-page`,
			await signedIn(),
		);

		expect(response.headers.get("location")).toBeNull();
		expect(response.status).toBe(200);
	});

	it.each([
		"/pt-BR/@me/nao-existe",
		"/en-US/create-tenant/extra",
	])("AC-0015-11 lets a signed-in user through to an unknown address below /@me and /create-tenant (%s)", async (path) => {
		const response = await visit(path, await signedIn());

		expect(response.headers.get("location")).toBeNull();
		expect(response.status).toBe(200);
	});

	// SPEC-0011 §11: /@me is rewritten to the page folder `me`, and an unknown
	// sub-address is rewritten with it, so no page matches and the catch-all
	// answers 404 (AC-0015-11 still holds).
	it("AC-0015-11 AC-0011-07 an unknown address below /@me is rewritten to the same address under the profile folder, which no page matches", async () => {
		const response = await visit("/pt-BR/@me/nao-existe", await signedIn());

		const target = response.headers.get("x-middleware-rewrite");
		expect(target).not.toBeNull();
		expect(new URL(target ?? "", ORIGIN).pathname).toBe("/pt-BR/me/nao-existe");
	});

	it("AC-0015-15 sends an address without a language below an organization to the visitor's language, then to sign-in in that language with next", async () => {
		const options = { acceptLanguage: "en-US" };

		const first = await visit(
			"/orgs/studio-ana-4f9k2m7x1q/no-such-page",
			options,
		);
		expect(first.status).toBeGreaterThanOrEqual(300);
		expect(first.status).toBeLessThan(400);
		expect(redirectedTo(first)).toBe(
			"/en-US/orgs/studio-ana-4f9k2m7x1q/no-such-page",
		);

		const firstUrl = redirectUrl(first);
		const second = await visit(
			`${firstUrl.pathname}${firstUrl.search}`,
			options,
		);
		const url = redirectUrl(second);
		expect(second.status).toBeGreaterThanOrEqual(300);
		expect(second.status).toBeLessThan(400);
		expect(url.pathname).toBe("/en-US/login");
		expect(url.searchParams.get("next")).toBe(
			"/orgs/studio-ana-4f9k2m7x1q/no-such-page",
		);
	});
});
