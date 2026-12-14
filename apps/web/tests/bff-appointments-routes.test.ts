// @vitest-environment node
// SPEC-0014 §11 "Web": the appointments BFF routes, GET/POST /api/appointments and
// GET /api/appointments/:appointmentId. They carry no AC of their own; the tests
// pin what the agenda relies on: the query forwarded to the API (from, to, limit,
// after only), the body forwarded as is, a malformed id answered 404
// appointment.not-found without calling the API, the upstream reply parsed with
// the contract schemas (a list item never carries notes, R17), the session token
// and the tenant read from httpOnly cookies only. Only the upstream call `api` is
// faked, as in bff-tenant-scoped-routes.test.ts.
//
// Intended modules (the implementer matches these):
//   apps/web/src/app/api/appointments/route.ts                    GET (list), POST (create, 201)
//   apps/web/src/app/api/appointments/[appointmentId]/route.ts    GET
//   `api(path, { method, body, resource: "appointments", token, tenantId })`
import type { AppointmentResponse } from "@planici/schemas";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, api } from "@/app/api/_lib/http";
import * as appointmentOne from "@/app/api/appointments/[appointmentId]/route";
import * as appointmentList from "@/app/api/appointments/route";

vi.mock("@/app/api/_lib/http", async (importOriginal) => ({
	...(await importOriginal<typeof import("@/app/api/_lib/http")>()),
	api: vi.fn(),
}));

const WEB_ORIGIN = "http://localhost:3000";
const TOKEN = "access-token-of-ana";
const TENANT = "studio-ana-4f9k2m7x1q";
const OTHER_TENANT = "studio-bia-7h3n5p8r2t";
const SESSION = [`token=${TOKEN}`, `tenantId=${TENANT}`];
const APPOINTMENT_ID = "5d0c3c0e-7a1b-4c52-9d2e-6b1f0a9e8d77";
const CLIENT_ID = "11111111-1111-4111-8111-000000000001";
const SERVICE_ID = "22222222-2222-4222-8222-000000000001";

type Context = { params: Promise<{ appointmentId: string }> };

function appointment(
	over: Partial<AppointmentResponse> = {},
): AppointmentResponse {
	return {
		id: APPOINTMENT_ID,
		client: { id: CLIENT_ID, name: "Bia Lima", status: "active" },
		service: {
			id: SERVICE_ID,
			name: "Sessão individual",
			durationMinutes: 60,
			status: "active",
		},
		startsAt: "2026-12-01T13:00:00.000Z",
		endsAt: "2026-12-01T14:00:00.000Z",
		status: "scheduled",
		notes: null,
		createdAt: "2026-11-27T15:00:00.000Z",
		updatedAt: "2026-11-27T15:00:00.000Z",
		...over,
	};
}

const { notes: _notes, ...LISTED } = appointment();
const LIST_REPLY = { appointments: [LISTED], nextCursor: null };
const RANGE =
	"from=2026-12-01T00%3A00%3A00-03%3A00&to=2026-12-02T00%3A00%3A00-03%3A00";

function bffRequest(
	method: string,
	path: string,
	options: {
		body?: unknown;
		cookies?: string[];
		headers?: Record<string, string>;
	} = {},
) {
	const { body, cookies = SESSION, headers = {} } = options;
	return new NextRequest(`${WEB_ORIGIN}/api${path}`, {
		method,
		headers: {
			...(method === "GET" ? {} : { origin: WEB_ORIGIN }),
			...(body === undefined ? {} : { "content-type": "application/json" }),
			cookie: cookies.join("; "),
			...headers,
		},
		body: body === undefined ? undefined : JSON.stringify(body),
	});
}

const context = (appointmentId = APPOINTMENT_ID): Context => ({
	params: Promise.resolve({ appointmentId }),
});

const CREATE_BODY = {
	clientId: CLIENT_ID,
	serviceId: SERVICE_ID,
	startsAt: "2026-12-01T10:00:00-03:00",
	endsAt: "2026-12-01T11:00:00-03:00",
	notes: "Trazer exames anteriores.",
};

type Case = {
	label: string;
	send: (options?: Parameters<typeof bffRequest>[2]) => Promise<Response>;
	method: "GET" | "POST";
	upstreamPath: string | RegExp;
	body?: unknown;
	reply: unknown;
	status: 200 | 201;
};

const CASES: Case[] = [
	{
		label: "GET /api/appointments",
		send: (o) =>
			appointmentList.GET(
				bffRequest("GET", `/appointments?${RANGE}`, o),
				undefined,
			),
		method: "GET",
		upstreamPath: /^\?/,
		reply: LIST_REPLY,
		status: 200,
	},
	{
		label: "POST /api/appointments",
		send: (o) =>
			appointmentList.POST(
				bffRequest("POST", "/appointments", { body: CREATE_BODY, ...o }),
				undefined,
			),
		method: "POST",
		upstreamPath: "",
		body: CREATE_BODY,
		reply: appointment({ notes: "Trazer exames anteriores." }),
		status: 201,
	},
	{
		label: "GET /api/appointments/:id",
		send: (o) =>
			appointmentOne.GET(
				bffRequest("GET", `/appointments/${APPOINTMENT_ID}`, o),
				context(),
			),
		method: "GET",
		upstreamPath: `/${APPOINTMENT_ID}`,
		reply: appointment({ notes: "Trazer exames anteriores." }),
		status: 200,
	},
];

beforeEach(() => {
	vi.stubEnv("WEB_APP_URL", WEB_ORIGIN);
});
afterEach(() => {
	vi.unstubAllEnvs();
	vi.mocked(api).mockReset();
});

describe.each(CASES)("$label", (c) => {
	it("forwards to the appointments API with the session token and the active tenant", async () => {
		vi.mocked(api).mockResolvedValue(c.reply);

		const response = await c.send();

		expect(api).toHaveBeenCalledOnce();
		const [path, options] = vi.mocked(api).mock.calls[0] ?? [];
		if (typeof c.upstreamPath === "string") {
			expect(path).toBe(c.upstreamPath);
		} else {
			expect(path).toMatch(c.upstreamPath);
		}
		expect(options).toEqual({
			method: c.method,
			body: c.body,
			resource: "appointments",
			token: TOKEN,
			tenantId: TENANT,
		});
		expect(response.status).toBe(c.status);
		await expect(response.json()).resolves.toEqual(c.reply);
	});

	it("takes the tenant from the cookie, never from an X-Tenant-Id header the browser sends", async () => {
		vi.mocked(api).mockResolvedValue(c.reply);

		await c.send({ headers: { "x-tenant-id": OTHER_TENANT } });

		expect(vi.mocked(api).mock.calls[0]?.[1]?.tenantId).toBe(TENANT);
	});

	it("answers 401 session.expired without a token cookie and never calls the API", async () => {
		const response = await c.send({ cookies: [`tenantId=${TENANT}`] });

		expect(response.status).toBe(401);
		await expect(response.json()).resolves.toEqual({
			error: "session.expired",
		});
		expect(api).not.toHaveBeenCalled();
	});

	it.each([
		["no tenant cookie", [`token=${TOKEN}`]],
		["a malformed tenant cookie", [`token=${TOKEN}`, "tenantId=../../admin"]],
	])("answers 400 tenant.required with %s and never calls the API", async (_, cookies) => {
		const response = await c.send({ cookies });

		expect(response.status).toBe(400);
		await expect(response.json()).resolves.toEqual({
			error: "tenant.required",
		});
		expect(api).not.toHaveBeenCalled();
	});

	it("passes an upstream error through with its status and body", async () => {
		vi.mocked(api).mockRejectedValue(
			new ApiError(409, { error: "appointment.conflict", field: "startsAt" }),
		);

		const response = await c.send();

		expect(response.status).toBe(409);
		await expect(response.json()).resolves.toEqual({
			error: "appointment.conflict",
			field: "startsAt",
		});
	});

	it("answers 502, not a body the browser trusts, when the upstream reply has the wrong shape", async () => {
		vi.mocked(api).mockResolvedValue({ unexpected: true });

		const response = await c.send();

		expect(response.status).toBe(502);
	});
});

describe("POST /api/appointments", () => {
	it("forwards the body as is, so the API answers 422 with the field", async () => {
		vi.mocked(api).mockRejectedValue(
			new ApiError(422, { error: "appointmentEnd.required", field: "endsAt" }),
		);
		const { endsAt: _endsAt, ...withoutEnd } = CREATE_BODY;

		const response = await appointmentList.POST(
			bffRequest("POST", "/appointments", { body: withoutEnd }),
			undefined,
		);

		expect(vi.mocked(api).mock.calls[0]?.[1]?.body).toEqual(withoutEnd);
		expect(response.status).toBe(422);
		await expect(response.json()).resolves.toEqual({
			error: "appointmentEnd.required",
			field: "endsAt",
		});
	});

	it("is refused with 403 before the API is called when the request is cross-site", async () => {
		const response = await appointmentList.POST(
			bffRequest("POST", "/appointments", {
				body: CREATE_BODY,
				headers: { origin: "https://evil.example" },
			}),
			undefined,
		);

		expect(response.status).toBe(403);
		expect(api).not.toHaveBeenCalled();
	});
});

describe("GET /api/appointments query", () => {
	it("forwards only from, to, limit and after", async () => {
		vi.mocked(api).mockResolvedValue(LIST_REPLY);
		const query = `${RANGE}&tenantId=${OTHER_TENANT}&limit=100&token=x&after=c60&q=bia&status=scheduled`;

		await appointmentList.GET(
			bffRequest("GET", `/appointments?${query}`),
			undefined,
		);

		const path = vi.mocked(api).mock.calls[0]?.[0] ?? "";
		expect(path.startsWith("?")).toBe(true);
		expect(
			Object.fromEntries(new URLSearchParams(path.slice(1)).entries()),
		).toEqual({
			from: "2026-12-01T00:00:00-03:00",
			to: "2026-12-02T00:00:00-03:00",
			limit: "100",
			after: "c60",
		});
	});

	it("forwards a range with no limit or cursor as just from and to", async () => {
		vi.mocked(api).mockResolvedValue(LIST_REPLY);

		await appointmentList.GET(
			bffRequest("GET", `/appointments?${RANGE}`),
			undefined,
		);

		const path = vi.mocked(api).mock.calls[0]?.[0] ?? "";
		expect([...new URLSearchParams(path.slice(1)).keys()].sort()).toEqual([
			"from",
			"to",
		]);
	});

	it("never lets a list item carry notes through, even when the upstream sends them (R17)", async () => {
		vi.mocked(api).mockResolvedValue({
			appointments: [{ ...LISTED, notes: "Alergia a dipirona" }],
			nextCursor: "c1",
		});

		const response = await appointmentList.GET(
			bffRequest("GET", `/appointments?${RANGE}`),
			undefined,
		);

		expect(response.status).toBe(200);
		const body = (await response.json()) as {
			appointments: Record<string, unknown>[];
			nextCursor: string | null;
		};
		expect(body.nextCursor).toBe("c1");
		expect(body.appointments).toHaveLength(1);
		expect("notes" in (body.appointments[0] ?? {})).toBe(false);
	});

	it("tolerates a status the contract does not know yet", async () => {
		vi.mocked(api).mockResolvedValue({
			appointments: [{ ...LISTED, status: "cancelled" }],
			nextCursor: null,
		});

		const response = await appointmentList.GET(
			bffRequest("GET", `/appointments?${RANGE}`),
			undefined,
		);

		expect(response.status).toBe(200);
	});
});

describe("GET /api/appointments/:appointmentId: a malformed id", () => {
	it.each([
		"not-a-uuid",
		"123",
		"../../tenants",
		"5d0c3c0e-7a1b-4c52-9d2e-6b1f0a9e8d7",
	])("%j answers 404 appointment.not-found and never calls the API", async (id) => {
		const response = await appointmentOne.GET(
			bffRequest("GET", "/appointments/x"),
			context(id),
		);

		expect(response.status).toBe(404);
		await expect(response.json()).resolves.toEqual({
			error: "appointment.not-found",
		});
		expect(api).not.toHaveBeenCalled();
	});

	it("passes the API's 404 for another tenant's appointment through, as an unknown one", async () => {
		vi.mocked(api).mockRejectedValue(
			new ApiError(404, { error: "appointment.not-found" }),
		);

		const response = await appointmentOne.GET(
			bffRequest("GET", `/appointments/${APPOINTMENT_ID}`),
			context(),
		);

		expect(response.status).toBe(404);
		await expect(response.json()).resolves.toEqual({
			error: "appointment.not-found",
		});
	});
});
