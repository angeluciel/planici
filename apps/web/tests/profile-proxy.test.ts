// @vitest-environment node
// SPEC-0011 AC-0011-02, -05, -07, -47, -114: the proxy's part of the profile.
// `/{L}/@me` is the public address; the page folder is `me` (a folder starting
// with "@" would be a parallel-route slot), so the proxy rewrites the address
// to the folder and refuses the folder's own address and the encoded `%40me`.
// The REAL next-intl middleware runs (see not-found-proxy.test.ts).
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { proxy } from "@/proxy";

const SECRET = "test-secret-for-profile-proxy";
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

async function signedIn(extra: string[] = []) {
	return {
		cookies: [`token=${await signedJwt()}`, "refreshToken=refresh", ...extra],
	};
}

function visit(path: string, options: { cookies?: string[] } = {}) {
	const headers: Record<string, string> = {};
	if (options.cookies?.length) headers.cookie = options.cookies.join("; ");
	return proxy(new NextRequest(`${ORIGIN}${path}`, { headers }));
}

function redirectUrl(response: Response): URL {
	const location = response.headers.get("location");
	if (!location) throw new Error("expected a redirect");
	return new URL(location, ORIGIN);
}

/** The path the proxy rewrote the request to, or null when it did not rewrite. */
function rewrittenTo(response: Response): string | null {
	const target = response.headers.get("x-middleware-rewrite");
	return target ? new URL(target, ORIGIN).pathname : null;
}

beforeEach(() => {
	vi.stubEnv("JWT_SECRET", SECRET);
});
afterEach(() => {
	vi.unstubAllEnvs();
});

describe("the profile address", () => {
	it.each([
		["/pt-BR/@me", "/pt-BR/me"],
		["/en-US/@me", "/en-US/me"],
		["/pt-BR/@me/account", "/pt-BR/me/account"],
		["/pt-BR/@me/preferences", "/pt-BR/me/preferences"],
		["/pt-BR/@me/preferences/appearance", "/pt-BR/me/preferences/appearance"],
		["/pt-BR/@me/preferences/time-format", "/pt-BR/me/preferences/time-format"],
	])("AC-0011-02 /@me reaches the profile page: %s is served by %s", async (address, folder) => {
		const response = await visit(address, await signedIn());

		expect(response.headers.get("location")).toBeNull();
		expect(response.status).toBe(200);
		expect(rewrittenTo(response)).toBe(folder);
	});

	it("AC-0011-07 /%40me shows the not-found page: no sign-in redirect, no profile page", async () => {
		const response = await visit("/pt-BR/%40me");

		expect(response.headers.get("location")).toBeNull();
		expect(response.status).toBe(200);
		const target = rewrittenTo(response);
		expect(target).not.toBeNull();
		expect(target).not.toBe("/pt-BR/%40me");
		expect(target).not.toMatch(/^\/pt-BR\/me(\/|$)/);
	});

	it("AC-0011-07 the page folder's own address /me shows the not-found page, signed in or not", async () => {
		for (const options of [{}, await signedIn()]) {
			const response = await visit("/pt-BR/me", options);

			expect(response.headers.get("location")).toBeNull();
			const target = rewrittenTo(response);
			expect(target).not.toBeNull();
			expect(target).not.toMatch(/^\/pt-BR\/me(\/|$)/);
		}
	});

	it("AC-0011-07 the folder's sub-pages are not addressable either", async () => {
		const response = await visit("/pt-BR/me/account", await signedIn());

		const target = rewrittenTo(response);
		expect(target).not.toBeNull();
		expect(target).not.toMatch(/^\/pt-BR\/me(\/|$)/);
	});
});

describe("signed-out visit to a profile address", () => {
	it.each([
		"/@me",
		"/@me/account",
		"/@me/preferences",
		"/@me/preferences/appearance",
		"/@me/preferences/time-format",
	])("AC-0011-05 signed-out visit to every profile address goes to sign-in with next (%s)", async (path) => {
		const response = await visit(`/pt-BR${path}`);

		const url = redirectUrl(response);
		expect(response.status).toBeGreaterThanOrEqual(300);
		expect(response.status).toBeLessThan(400);
		expect(url.pathname).toBe("/pt-BR/login");
		expect(url.searchParams.get("next")).toBe(path);
		expect(rewrittenTo(response)).toBeNull();
	});

	it("AC-0011-47 signed-out /@me goes to sign-in and returns to /@me", async () => {
		const response = await visit("/en-US/@me", {
			cookies: ["token=not-a-valid-token"],
		});

		const url = redirectUrl(response);
		expect(url.pathname).toBe("/en-US/login");
		expect(url.searchParams.get("next")).toBe("/@me");
	});
});

describe("signed-in landing", () => {
	it.each([
		{ preferred: null, address: "/pt-BR", landing: "/pt-BR/orgs" },
		{ preferred: null, address: "/pt-BR/login", landing: "/pt-BR/orgs" },
		{ preferred: null, address: "/en-US/register", landing: "/en-US/orgs" },
		{ preferred: "en-US", address: "/pt-BR/login", landing: "/en-US/orgs" },
		{ preferred: "en-US", address: "/pt-BR", landing: "/en-US/orgs" },
		{ preferred: "pt-BR", address: "/en-US/register", landing: "/pt-BR/orgs" },
	])("AC-0011-114 signed-in landing goes to /{L}/orgs (preferred $preferred, $address)", async ({
		preferred,
		address,
		landing,
	}) => {
		const response = await visit(
			address,
			await signedIn(preferred ? [`lang=${preferred}`] : []),
		);

		expect(response.status).toBeGreaterThanOrEqual(300);
		expect(response.status).toBeLessThan(400);
		expect(redirectUrl(response).pathname).toBe(landing);
	});

	it("AC-0011-114 a lang cookie that is not a supported language is ignored: the address language applies", async () => {
		const response = await visit(
			"/pt-BR/login",
			await signedIn(["lang=fr-FR"]),
		);

		expect(redirectUrl(response).pathname).toBe("/pt-BR/orgs");
	});

	it("AC-0011-114 the sign-in page stays open for a visitor with no session, whatever the lang cookie", async () => {
		const response = await visit("/pt-BR/login", { cookies: ["lang=en-US"] });

		expect(response.headers.get("location")).toBeNull();
		expect(response.status).toBe(200);
	});
});
