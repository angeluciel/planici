// @vitest-environment node
// SPEC-0012 password recovery, proxy rows: AC-0012-37 (proxy row), -47, -48,
// -55 (second half), -61 and -62. Describes src/proxy.ts after P-5:
// forgot-password still sends a signed-in browser to /{lang}/@me, reset-password
// opens for everyone and carries `Referrer-Policy: no-referrer`.
// The REAL next-intl middleware runs (same setup as legal-proxy.test.ts).
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { proxy } from "@/proxy";

const SECRET = "test-secret-for-password-recovery-proxy";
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

async function signedIn() {
	return [`token=${await signedJwt()}`, "refreshToken=refresh"];
}

function visit(path: string, cookies: string[] = []) {
	const headers: Record<string, string> = {};
	if (cookies.length) headers.cookie = cookies.join("; ");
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

describe("forgot-password", () => {
	it.each([
		"/pt-BR/forgot-password",
		"/en-US/forgot-password",
	])("AC-0012-37 lets a signed-out browser through to forgot-password (%s)", async (path) => {
		const response = await visit(path);

		expect(response.headers.get("location")).toBeNull();
		expect(response.status).toBe(200);
	});

	it("AC-0012-47 sends a signed-in browser from forgot-password to /pt-BR/orgs", async () => {
		const response = await visit("/pt-BR/forgot-password", await signedIn());

		expect(response.status).toBeGreaterThanOrEqual(300);
		expect(response.status).toBeLessThan(400);
		expect(redirectedTo(response)).toBe("/pt-BR/orgs");
	});
});

describe("reset-password", () => {
	it.each([
		"/pt-BR/reset-password?token=abc123",
		"/en-US/reset-password?token=abc123",
	])("AC-0012-48 lets a signed-out browser through to reset-password with its token (%s)", async (path) => {
		const response = await visit(path);

		expect(response.headers.get("location")).toBeNull();
		expect(response.status).toBe(200);
	});

	it.each([
		"/pt-BR/reset-password?token=abc123",
		"/en-US/reset-password?token=abc123",
		"/pt-BR/reset-password",
	])("AC-0012-61 lets a signed-in browser through to reset-password instead of the app (%s)", async (path) => {
		const response = await visit(path, await signedIn());

		expect(response.headers.get("location")).toBeNull();
		expect(response.status).toBe(200);
	});

	it("AC-0012-61 lets a browser holding only a refresh token through to reset-password", async () => {
		const response = await visit("/pt-BR/reset-password?token=abc123", [
			"refreshToken=refresh",
		]);

		expect(response.headers.get("location")).toBeNull();
		expect(response.status).toBe(200);
	});
});

describe("referrer policy", () => {
	it.each([
		"/pt-BR/reset-password?token=abc123",
		"/en-US/reset-password?token=abc123",
		"/pt-BR/reset-password",
	])("AC-0012-62 tells a signed-out browser to send no referrer (%s)", async (path) => {
		const response = await visit(path);

		expect(response.headers.get("referrer-policy")).toBe("no-referrer");
	});

	it("AC-0012-62 tells a signed-in browser to send no referrer too", async () => {
		const response = await visit(
			"/pt-BR/reset-password?token=abc123",
			await signedIn(),
		);

		expect(response.headers.get("referrer-policy")).toBe("no-referrer");
	});

	it.each([
		"/pt-BR/forgot-password",
		"/pt-BR/login",
		"/en-US/login",
		"/pt-BR/register",
		"/pt-BR/terms",
	])("AC-0012-62 leaves the referrer policy alone on other pages (%s)", async (path) => {
		const response = await visit(path);

		expect(response.headers.get("referrer-policy")).toBeNull();
	});
});

describe("session ended by a reset", () => {
	it("AC-0012-55 sends a browser without cookies from /pt-BR/orgs to sign-in", async () => {
		const response = await visit("/pt-BR/orgs");

		expect(response.status).toBeGreaterThanOrEqual(300);
		expect(response.status).toBeLessThan(400);
		expect(redirectedTo(response)).toBe("/pt-BR/login");
	});
});
