// @vitest-environment node
// SPEC-0013 AC-0013-01, AC-0013-02, AC-0013-03: the document pages are public,
// stay open to a signed-in user, and an address without a language follows the
// platform's language rule (saved language, then browser, then pt-BR).
// The REAL next-intl middleware runs (src/proxy.ts is not given a fake one).
// Loading it under vitest needs `test.server.deps.inline: ["next-intl"]` in
// vitest.config.mts: next-intl imports "next/server" without an extension.
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { proxy } from "@/proxy";

const SECRET = "test-secret-for-legal-proxy";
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

beforeEach(() => {
	vi.stubEnv("JWT_SECRET", SECRET);
});
afterEach(() => {
	vi.unstubAllEnvs();
});

describe("document pages, access", () => {
	it.each([
		"/pt-BR/terms",
		"/en-US/terms",
		"/pt-BR/privacy",
		"/en-US/privacy",
	])("AC-0013-01 lets a visitor without a session open both document pages (%s)", async (path) => {
		const response = await visit(path);

		expect(response.headers.get("location")).toBeNull();
		expect(response.status).toBe(200);
	});

	it.each([
		"/pt-BR/terms",
		"/en-US/privacy",
	])("AC-0013-02 does not redirect a signed-in user away from the document pages (%s)", async (path) => {
		const response = await visit(path, {
			cookies: [`token=${await signedJwt()}`, "refreshToken=refresh"],
		});

		expect(response.headers.get("location")).toBeNull();
		expect(response.status).toBe(200);
	});
});

describe("address without a language", () => {
	it.each([
		{
			saved: "none",
			browser: "en-US",
			address: "/terms",
			destination: "/en-US/terms",
		},
		{
			saved: "none",
			browser: "fr-FR",
			address: "/terms",
			destination: "/pt-BR/terms",
		},
		{
			saved: "en-US",
			browser: "pt-BR",
			address: "/privacy",
			destination: "/en-US/privacy",
		},
		{
			saved: "none",
			browser: "pt-BR",
			address: "/privacy",
			destination: "/pt-BR/privacy",
		},
	])("AC-0013-03 redirects an address without a language by saved language, then browser, then pt-BR (saved $saved, browser $browser, $address)", async ({
		saved,
		browser,
		address,
		destination,
	}) => {
		const response = await visit(address, {
			acceptLanguage: browser,
			cookies: saved === "none" ? [] : [`NEXT_LOCALE=${saved}`],
		});

		expect(response.status).toBeGreaterThanOrEqual(300);
		expect(response.status).toBeLessThan(400);
		expect(redirectedTo(response)).toBe(destination);
	});
});
