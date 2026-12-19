// @vitest-environment node
// SPEC-0009 P-3: how the web app decides the client address of a browser
// request (src/app/api/_lib/client-address.ts). The peer header carries the
// process secret and the socket address the capture wrote (peer-address.ts);
// the entry point is recognized by ENTRY_PROXY_RANGES.
import axios, { type AxiosResponse } from "axios";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	resolveClientAddress,
	resolveClientCountry,
} from "@/app/api/_lib/client-address";
import { POST as registerPost } from "@/app/api/auth/register/route";

const SECRET_KEY = Symbol.for("planici.peer-secret");
const SECRET = "test-secret-0123456789abcdefghijklmnopqrstu";
const ENTRY_RANGES = "10.0.0.0/24,10.0.1.0/24";
const LOAD_BALANCER = "10.0.0.15";
const CLOUDFLARE_EDGE = "173.245.48.10";

type Chain = {
	peer?: string;
	forwardedFor?: string;
	connectingIp?: string;
	country?: string;
	realIp?: string;
	secret?: string;
};

function requestHeaders({
	peer,
	forwardedFor,
	connectingIp,
	country,
	realIp,
	secret = SECRET,
}: Chain): Headers {
	const headers = new Headers();
	if (peer !== undefined) headers.set("x-planici-peer", `${secret} ${peer}`);
	if (forwardedFor !== undefined) headers.set("x-forwarded-for", forwardedFor);
	if (connectingIp !== undefined) headers.set("cf-connecting-ip", connectingIp);
	if (country !== undefined) headers.set("cf-ipcountry", country);
	if (realIp !== undefined) headers.set("x-real-ip", realIp);
	return headers;
}

// a request through Cloudflare and the load balancer, which appends the
// address that connected to it to X-Forwarded-For
function throughCloudflare(
	device: string,
	extra: Chain = {},
	edge = CLOUDFLARE_EDGE,
): Headers {
	return requestHeaders({
		peer: LOAD_BALANCER,
		forwardedFor: `${device}, ${edge}`,
		connectingIp: device,
		...extra,
	});
}

function setSecret(value: string | undefined) {
	(globalThis as Record<symbol, unknown>)[SECRET_KEY] = value;
}

beforeEach(() => {
	setSecret(SECRET);
	vi.stubEnv("ENTRY_PROXY_RANGES", ENTRY_RANGES);
});
afterEach(() => {
	setSecret(undefined);
	vi.unstubAllEnvs();
});

describe("resolveClientAddress through the entry point", () => {
	it("AC-0009-01 through Cloudflare and the load balancer, takes the address Cloudflare stated", () => {
		expect(resolveClientAddress(throughCloudflare("203.0.113.7"))).toBe(
			"203.0.113.7",
		);
	});

	it("AC-0009-07 ignores X-Forwarded-For and X-Real-IP entries the browser added", () => {
		const headers = requestHeaders({
			peer: LOAD_BALANCER,
			forwardedFor: `198.51.100.66, 203.0.113.7, ${CLOUDFLARE_EDGE}`,
			connectingIp: "203.0.113.7",
			realIp: "198.51.100.66",
		});

		expect(resolveClientAddress(headers)).toBe("203.0.113.7");
	});

	it("AC-0009-08 when the load balancer was reached from outside Cloudflare, takes that address and ignores CF-Connecting-IP", () => {
		const headers = requestHeaders({
			peer: LOAD_BALANCER,
			forwardedFor: "203.0.113.98, 198.51.100.20",
			connectingIp: "203.0.113.99",
		});

		expect(resolveClientAddress(headers)).toBe("198.51.100.20");
	});

	it("AC-0009-10 rotating browser X-Forwarded-For values resolve to one address", () => {
		const resolved = new Set<string | null>();

		for (let i = 1; i <= 21; i++) {
			resolved.add(
				resolveClientAddress(
					requestHeaders({
						peer: LOAD_BALANCER,
						forwardedFor: `198.51.100.${i}, 203.0.113.7, ${CLOUDFLARE_EDGE}`,
						connectingIp: "203.0.113.7",
					}),
				),
			);
		}

		expect([...resolved]).toEqual(["203.0.113.7"]);
	});

	it("AC-0009-11 rotating CF-Connecting-IP values around Cloudflare resolve to the connecting address", () => {
		const resolved = new Set<string | null>();

		for (let i = 1; i <= 21; i++) {
			resolved.add(
				resolveClientAddress(
					requestHeaders({
						peer: LOAD_BALANCER,
						forwardedFor: "198.51.100.20",
						connectingIp: `203.0.113.${i}`,
					}),
				),
			);
		}

		expect([...resolved]).toEqual(["198.51.100.20"]);
	});

	it("AC-0009-13 keeps an IPv6 client address Cloudflare stated", () => {
		expect(resolveClientAddress(throughCloudflare("2001:db8::7"))).toBe(
			"2001:db8::7",
		);
	});

	it("AC-0009-13 recognizes an IPv6 Cloudflare edge", () => {
		const headers = throughCloudflare("203.0.113.7", {}, "2606:4700::1");

		expect(resolveClientAddress(headers)).toBe("203.0.113.7");
	});

	it("AC-0009-01 stores a Cloudflare-stated IPv4-mapped address in IPv4 form", () => {
		const headers = throughCloudflare("203.0.113.7", {
			connectingIp: "::ffff:203.0.113.7",
		});

		expect(resolveClientAddress(headers)).toBe("203.0.113.7");
	});

	it("takes the load balancer's connecting address in IPv4 form when it arrives IPv4-mapped", () => {
		const headers = requestHeaders({
			peer: LOAD_BALANCER,
			forwardedFor: "::ffff:198.51.100.20",
		});

		expect(resolveClientAddress(headers)).toBe("198.51.100.20");
	});

	it("falls back to the peer when X-Forwarded-For is missing (Q7)", () => {
		const headers = requestHeaders({
			peer: LOAD_BALANCER,
			connectingIp: "203.0.113.7",
		});

		expect(resolveClientAddress(headers)).toBe(LOAD_BALANCER);
	});

	it("falls back to the peer when the last X-Forwarded-For entry is malformed (Q7)", () => {
		const headers = requestHeaders({
			peer: LOAD_BALANCER,
			forwardedFor: "203.0.113.7, not-an-address",
			connectingIp: "203.0.113.7",
		});

		expect(resolveClientAddress(headers)).toBe(LOAD_BALANCER);
	});

	it("falls back to the peer when CF-Connecting-IP is malformed (Q7)", () => {
		const headers = throughCloudflare("203.0.113.7", {
			connectingIp: "not-an-address",
		});

		expect(resolveClientAddress(headers)).toBe(LOAD_BALANCER);
	});

	it("falls back to the peer when CF-Connecting-IP is missing behind Cloudflare (Q7)", () => {
		const headers = requestHeaders({
			peer: LOAD_BALANCER,
			forwardedFor: `203.0.113.7, ${CLOUDFLARE_EDGE}`,
		});

		expect(resolveClientAddress(headers)).toBe(LOAD_BALANCER);
	});
});

describe("resolveClientAddress without the entry point", () => {
	it("AC-0009-14 with no entry point configured, takes the connecting address in IPv4 form", () => {
		vi.stubEnv("ENTRY_PROXY_RANGES", "");

		expect(
			resolveClientAddress(requestHeaders({ peer: "::ffff:127.0.0.1" })),
		).toBe("127.0.0.1");
	});

	it("AC-0009-14 with no entry point configured, ignores every forwarding header", () => {
		vi.stubEnv("ENTRY_PROXY_RANGES", "");

		expect(
			resolveClientAddress(
				throughCloudflare("203.0.113.7", { peer: "127.0.0.1" }),
			),
		).toBe("127.0.0.1");
	});

	it("AC-0009-14 keeps an IPv6 connecting address as it arrives", () => {
		vi.stubEnv("ENTRY_PROXY_RANGES", "");

		expect(resolveClientAddress(requestHeaders({ peer: "::1" }))).toBe("::1");
	});

	it("AC-0009-17 a direct connection to the web app with forged chain headers resolves to the connecting address", () => {
		const headers = requestHeaders({
			peer: "198.51.100.40",
			forwardedFor: `203.0.113.97, ${CLOUDFLARE_EDGE}`,
			connectingIp: "203.0.113.97",
		});

		expect(resolveClientAddress(headers)).toBe("198.51.100.40");
	});
});

describe("resolveClientAddress fails closed", () => {
	it("answers no address without a peer header", () => {
		const headers = requestHeaders({
			forwardedFor: `203.0.113.7, ${CLOUDFLARE_EDGE}`,
			connectingIp: "203.0.113.7",
		});

		expect(resolveClientAddress(headers)).toBeNull();
	});

	it("AC-0009-17 ignores a peer header the capture did not write", () => {
		// no secret in the process: the header came from the browser
		setSecret(undefined);
		expect(
			resolveClientAddress(
				requestHeaders({ peer: "198.51.100.40", secret: SECRET }),
			),
		).toBeNull();

		// a secret that does not match, of a different length
		setSecret(SECRET);
		expect(
			resolveClientAddress(
				requestHeaders({ peer: "198.51.100.40", secret: "short" }),
			),
		).toBeNull();
	});

	it("AC-0009-17 ignores a peer header carrying another secret of the same length", () => {
		const headers = requestHeaders({
			peer: "198.51.100.40",
			secret: "x".repeat(SECRET.length),
		});

		expect(resolveClientAddress(headers)).toBeNull();
	});

	it("answers no address when the peer is not an IP address", () => {
		expect(
			resolveClientAddress(requestHeaders({ peer: "not-an-address" })),
		).toBeNull();
	});

	it("never trusts X-Forwarded-For or CF-Connecting-IP alone", () => {
		setSecret(undefined);

		expect(resolveClientAddress(throughCloudflare("203.0.113.7"))).toBeNull();
	});
});

// SPEC-0011 R16, AC-0011-117: the country Cloudflare reports for the request is
// believed only where the client address is (SPEC-0009 R2): the peer is the
// load balancer, the last X-Forwarded-For entry is a Cloudflare edge. The web
// app forwards it to the API as X-Client-Country, never the browser's header.
describe("resolveClientCountry", () => {
	it("AC-0011-117 through Cloudflare and the load balancer, takes the country Cloudflare reported", () => {
		const headers = throughCloudflare("203.0.113.7", { country: "PT" });

		expect(resolveClientCountry(headers)).toBe("PT");
	});

	it("AC-0011-117 with no CF-IPCountry there is no country", () => {
		expect(resolveClientCountry(throughCloudflare("203.0.113.7"))).toBeNull();
	});

	it("AC-0011-117 a country stated without passing through a Cloudflare edge is ignored", () => {
		const headers = requestHeaders({
			peer: LOAD_BALANCER,
			forwardedFor: "198.51.100.20",
			connectingIp: "203.0.113.7",
			country: "PT",
		});

		expect(resolveClientCountry(headers)).toBeNull();
	});

	it("AC-0011-117 a country stated on a direct connection to the web app is ignored", () => {
		const headers = requestHeaders({
			peer: "198.51.100.40",
			forwardedFor: `203.0.113.97, ${CLOUDFLARE_EDGE}`,
			connectingIp: "203.0.113.97",
			country: "PT",
		});

		expect(resolveClientCountry(headers)).toBeNull();
	});

	it("AC-0011-117 a country stated with no entry point configured is ignored", () => {
		vi.stubEnv("ENTRY_PROXY_RANGES", "");

		expect(
			resolveClientCountry(
				throughCloudflare("203.0.113.7", { peer: "127.0.0.1", country: "PT" }),
			),
		).toBeNull();
	});

	it("AC-0011-117 a country with a peer header the capture did not write is ignored", () => {
		setSecret(undefined);

		expect(
			resolveClientCountry(throughCloudflare("203.0.113.7", { country: "PT" })),
		).toBeNull();
	});

	it("AC-0011-117 a country stated beside a malformed CF-Connecting-IP is ignored", () => {
		const headers = throughCloudflare("203.0.113.7", {
			connectingIp: "not-an-address",
			country: "PT",
		});

		expect(resolveClientCountry(headers)).toBeNull();
	});
});

// SPEC-0011 R16: the registration request is the only one that carries the
// country. It reaches the API as the X-Client-Country header, from
// cf-ipcountry believed only through the platform's hop; the browser's own
// X-Client-Country is never passed on.
describe("registration forwards the CDN country to the API", () => {
	const WEB_ORIGIN = "http://localhost:3000";
	const REGISTER = {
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
	};
	const PROFILE = {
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

	beforeEach(() => {
		vi.stubEnv("API_URL", "http://api.internal:3333");
		vi.stubEnv("WEB_APP_URL", WEB_ORIGIN);
		vi.spyOn(axios, "request").mockResolvedValue({
			status: 201,
			headers: {},
			data: JSON.stringify({
				accessToken: "a",
				refreshToken: "r",
				expiresIn: 900,
				user: PROFILE,
			}),
		} as unknown as AxiosResponse<string>);
	});
	afterEach(() => {
		vi.restoreAllMocks();
	});

	async function register(headers: Headers) {
		const request = new NextRequest(`${WEB_ORIGIN}/api/auth/register`, {
			method: "POST",
			headers: {
				origin: WEB_ORIGIN,
				"content-type": "application/json",
				...Object.fromEntries(headers.entries()),
			},
			body: JSON.stringify(REGISTER),
		});
		const response = await registerPost(request, undefined);
		expect(response.status).toBe(201);
		const [config] = vi.mocked(axios.request).mock.calls[0] ?? [];
		const sent = (config?.headers ?? {}) as Record<string, unknown>;
		return Object.entries(sent).filter(
			([name]) => name.toLowerCase() === "x-client-country",
		);
	}

	it("AC-0011-117 through the platform's hop, sends the country Cloudflare reported", async () => {
		const sent = await register(
			throughCloudflare("203.0.113.7", { country: "PT" }),
		);

		expect(sent).toEqual([[expect.any(String), "PT"]]);
	});

	it("AC-0011-117 with no CF-IPCountry sends no country", async () => {
		const sent = await register(throughCloudflare("203.0.113.7"));

		expect(sent).toEqual([]);
	});

	it("AC-0011-117 stating a country without passing the platform's hop sends none", async () => {
		const sent = await register(
			requestHeaders({
				peer: "198.51.100.40",
				forwardedFor: `203.0.113.97, ${CLOUDFLARE_EDGE}`,
				connectingIp: "203.0.113.97",
				country: "PT",
			}),
		);

		expect(sent).toEqual([]);
	});

	it("AC-0011-117 never forwards an X-Client-Country the browser sent", async () => {
		const headers = throughCloudflare("203.0.113.7");
		headers.set("x-client-country", "PT");

		const sent = await register(headers);

		expect(sent).toEqual([]);
	});

	it("AC-0011-117 the browser's X-Client-Country does not override what Cloudflare reported", async () => {
		const headers = throughCloudflare("203.0.113.7", { country: "BR" });
		headers.set("x-client-country", "PT");

		const sent = await register(headers);

		expect(sent).toEqual([[expect.any(String), "BR"]]);
	});
});
