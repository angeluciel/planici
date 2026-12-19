import { type NextRequest, NextResponse, type ProxyConfig } from "next/server";
import createMiddleware from "next-intl/middleware";

import { routing } from "./i18n/routing";

interface JwtPayload {
	sub: string;
	iat: number;
	exp?: number;
}

const RESET_PASSWORD = "/reset-password";

const publicRoutes = [
	{ path: "/login", whenAuthenticated: "redirect" },
	{ path: "/register", whenAuthenticated: "redirect" },
	{ path: "/forgot-password", whenAuthenticated: "redirect" },
	// SPEC-0012 Q11: a link from the e-mail opens for a signed-in person too
	{ path: RESET_PASSWORD, whenAuthenticated: "allow" },
	{ path: "/terms", whenAuthenticated: "allow" },
	{ path: "/privacy", whenAuthenticated: "allow" },
] as const;

const PROTECTED_PREFIXES = ["/@me", "/orgs", "/create-tenant"] as const;

const REDIRECT_WHEN_NOT_AUTHENTICATED = "/login";
// SPEC-0011 R20: a signed-in visit lands on the organizations, in the account's language
const REDIRECT_WHEN_AUTHENTICATED = "/orgs";
const LANG_COOKIE = "lang";

// SPEC-0011 §11: the public address of the profile is /@me; the page folder is `me`
// (a folder starting with "@" would be a parallel-route slot). The folder's own
// address and the encoded %40me are refused: they are rewritten to an address no
// page matches, so the catch-all answers the not-found page (AC-0011-07).
const PROFILE_ADDRESS = "/@me";
const PROFILE_FOLDER = "/me";
const NO_PAGE = "/no-such-page";

function isUnder(rest: string, prefix: string): boolean {
	return rest === prefix || rest.startsWith(`${prefix}/`);
}

function preferredLocale(request: NextRequest, fallback: string): string {
	const value = request.cookies.get(LANG_COOKIE)?.value;
	return routing.locales.find((l) => l === value) ?? fallback;
}

function fromBase64Url(value: string): Uint8Array<ArrayBuffer> {
	const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
	const padded = base64.padEnd(
		base64.length + ((4 - (base64.length % 4)) % 4),
		"=",
	);
	return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
}

async function verifyJwt(token: string): Promise<JwtPayload | null> {
	try {
		const [headerB64, payloadB64, signatureB64] = token.split(".");
		if (!headerB64 || !payloadB64 || !signatureB64) return null;

		const secret = process.env.JWT_SECRET;
		if (!secret) throw new Error("JWT_SECRET is not set.");

		const cryptoKey = await crypto.subtle.importKey(
			"raw",
			new TextEncoder().encode(secret),
			{ name: "HMAC", hash: "SHA-256" },
			false,
			["verify"],
		);

		const valid = await crypto.subtle.verify(
			"HMAC",
			cryptoKey,
			fromBase64Url(signatureB64),
			new TextEncoder().encode(`${headerB64}.${payloadB64}`),
		);
		if (!valid) return null;

		const rawPayload: unknown = JSON.parse(
			new TextDecoder().decode(fromBase64Url(payloadB64)),
		);
		const payload = rawPayload as JwtPayload;

		if (payload.exp && Date.now() > payload.exp * 1000) return null;

		return payload;
	} catch {
		return null;
	}
}

// W3C Trace Context Helpers (T-017 / AL-08)

function generateTraceId(): string {
	const bytes = new Uint8Array(16);
	crypto.getRandomValues(bytes);
	return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function getOrCreateTraceId(request: NextRequest): string {
	const traceparent = request.headers.get("traceparent");
	if (!traceparent) return generateTraceId();

	const parts = traceparent.split("-");
	if (parts.length !== 4) return generateTraceId();
	if (parts[1]?.length !== 32) return generateTraceId();

	return parts[1];
}

function splitLocale(pathname: string): {
	locale: string | null;
	rest: string;
} {
	for (const locale of routing.locales) {
		if (pathname === `/${locale}`) return { locale, rest: "/" };
		if (pathname.startsWith(`/${locale}/`)) {
			return { locale, rest: pathname.slice(locale.length + 1) };
		}
	}
	return { locale: null, rest: pathname };
}

function withLocale(locale: string, path: string): string {
	return path === "/" ? `/${locale}` : `/${locale}${path}`;
}

const intlMiddleware = createMiddleware(routing);

// The intl middleware's answer (locale headers, cookies, Link) served from `path`.
function rewriteTo(request: NextRequest, path: string) {
	const url = request.nextUrl.clone();
	url.pathname = path;

	const intl = intlMiddleware(request);
	const response = NextResponse.rewrite(url);
	intl.headers.forEach((value, name) => {
		if (name !== "x-middleware-next" && name !== "x-middleware-rewrite") {
			response.headers.append(name, value);
		}
	});
	return response;
}

export async function proxy(request: NextRequest) {
	const { pathname } = request.nextUrl;

	const traceId = getOrCreateTraceId(request);
	const withTrace = (res: NextResponse): NextResponse => {
		res.headers.set("x-trace-id", traceId);
		return res;
	};

	const { locale, rest } = splitLocale(pathname);

	if (!locale) {
		return withTrace(intlMiddleware(request));
	}

	if (isUnder(rest, PROFILE_FOLDER) || isUnder(rest, "/%40me")) {
		return withTrace(rewriteTo(request, withLocale(locale, NO_PAGE)));
	}

	const publicRoute = publicRoutes.find((r) => r.path === rest);

	const isProtected =
		!publicRoute &&
		PROTECTED_PREFIXES.some(
			(prefix) => rest === prefix || rest.startsWith(`${prefix}/`),
		);

	const token = request.cookies.get("token")?.value;
	const session = token ? await verifyJwt(token) : null;

	const hasRefreshToken = Boolean(request.cookies.get("refreshToken")?.value);

	const canAttemptSession = Boolean(session) || hasRefreshToken;

	// routing logic
	if (rest === "/") {
		const dest = canAttemptSession
			? REDIRECT_WHEN_AUTHENTICATED
			: REDIRECT_WHEN_NOT_AUTHENTICATED;
		return withTrace(
			NextResponse.redirect(
				new URL(
					withLocale(
						canAttemptSession ? preferredLocale(request, locale) : locale,
						dest,
					),
					request.url,
				),
			),
		);
	}

	if (isProtected && !canAttemptSession) {
		const url = new URL(
			withLocale(locale, REDIRECT_WHEN_NOT_AUTHENTICATED),
			request.url,
		);
		const next = `${rest}${request.nextUrl.search}`;
		url.searchParams.set("next", next);
		return withTrace(NextResponse.redirect(url));
	}

	if (publicRoute?.whenAuthenticated === "redirect" && session) {
		const next = request.nextUrl.searchParams.get("next");

		const destination =
			next?.startsWith("/") && !next.startsWith("//")
				? next
				: REDIRECT_WHEN_AUTHENTICATED;

		return withTrace(
			NextResponse.redirect(
				new URL(
					withLocale(preferredLocale(request, locale), destination),
					request.url,
				),
			),
		);
	}

	if (isUnder(rest, PROFILE_ADDRESS)) {
		const folder = PROFILE_FOLDER + rest.slice(PROFILE_ADDRESS.length);
		return withTrace(rewriteTo(request, withLocale(locale, folder)));
	}

	const response = withTrace(intlMiddleware(request));
	// SPEC-0012 R12: the address holds the token, so no other site may see it
	if (rest === RESET_PASSWORD) {
		response.headers.set("Referrer-Policy", "no-referrer");
	}
	return response;
}

export const config: ProxyConfig = {
	matcher: [
		"/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico)$).*)",
	],
};
