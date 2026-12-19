import { AsyncLocalStorage } from "node:async_hooks";
import type { ApiErrorBody } from "@planici/schemas";
import axios, { type AxiosResponse, type RawAxiosRequestHeaders } from "axios";
import { trimEnd } from "es-toolkit";
import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { resolveClientAddress } from "./client-address";

// SPEC-0009 P-2: the client address of the browser request being handled,
// resolved once by route() and sent by api() on every call it makes.
const clientAddress = new AsyncLocalStorage<string | null>();

const ErrorBodySchema = z.object({
	error: z.string(),
	field: z.string().optional(),
	// SPEC-0011 §7: documented extra fields of specific keys
	remainingAttempts: z.number().optional(),
	retryAfterMinutes: z.number().optional(),
});

export class ApiError extends Error {
	readonly status: number;
	readonly body: ApiErrorBody;
	readonly retryAfter: string | null;

	constructor(
		status: number,
		body?: ApiErrorBody,
		retryAfter: string | null = null,
	) {
		const resolvedBody = body ?? { error: "unexpected" };

		super(resolvedBody.error);
		this.status = status;
		this.body = resolvedBody;
		this.retryAfter = retryAfter;
	}
}

export function requiredEnv(name: string): string {
	const value = process.env[name]?.trim();
	if (!value) throw new ApiError(500);
	return value;
}

export function errorResponse(error: unknown): NextResponse {
	const failure = error instanceof ApiError ? error : new ApiError(500);
	const response = NextResponse.json(failure.body, {
		status: failure.status,
	});

	if (failure.retryAfter) {
		response.headers.set("Retry-After", failure.retryAfter);
	}

	return response;
}

export function route<Context = unknown>(
	handler: (request: NextRequest, context: Context) => Promise<NextResponse>,
) {
	return async (
		request: NextRequest,
		context: Context,
	): Promise<NextResponse> => {
		let response: NextResponse;

		try {
			if (!["GET", "HEAD", "OPTIONS"].includes(request.method)) {
				const origin = new URL(requiredEnv("WEB_APP_URL")).origin;

				if (request.headers.get("origin") !== origin) {
					throw new ApiError(403);
				}
			}

			response = await clientAddress.run(
				resolveClientAddress(request.headers),
				() => handler(request, context),
			);
		} catch (error) {
			response = errorResponse(error);
		}

		response.headers.set("Cache-Control", "no-store");
		return response;
	};
}

export function parseInput<T>(schema: z.ZodType<T>, value: unknown): T {
	const parsed = schema.safeParse(value);
	if (parsed.success) return parsed.data;

	const issue = parsed.error.issues[0];
	const message = issue?.message.trim() ?? "unexpected";
	const field = issue?.path[0];

	throw new ApiError(400, {
		error: /^[\w-]+(?:\.[\w-]+)+$/.test(message) ? message : "unexpected",
		...(typeof field === "string" ? { field } : {}),
	});
}

export async function readBody<T>(
	request: NextRequest,
	schema: z.ZodType<T>,
): Promise<T> {
	const contentType = request.headers
		.get("content-type")
		?.split(";")[0]
		?.trim();

	if (contentType?.toLowerCase() !== "application/json") {
		throw new ApiError(415);
	}

	let body: unknown;

	try {
		body = await request.json();
	} catch {
		throw new ApiError(400);
	}

	return parseInput(schema, body);
}

export function parseUpstream<T>(schema: z.ZodType<T>, value: unknown): T {
	const parsed = schema.safeParse(value);
	if (!parsed.success) throw new ApiError(502);
	return parsed.data;
}

type ApiOptions = {
	method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
	body?: unknown;
	token?: string;
	// first path segment of a route
	resource?:
		| "auth"
		| "tenants"
		| "forms"
		| "clients"
		| "services"
		| "appointments"
		| "legal";
	// sent as x-tenant-id
	tenantId?: string;
	// SPEC-0011 R16: sent as x-client-country, registration only
	country?: string | null;
};

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

const TIMEOUT_CODES = new Set(["ECONNABORTED", "ETIMEDOUT"]);

function buildHeaders(
	body: unknown,
	token?: string,
	tenantId?: string,
	country?: string | null,
): RawAxiosRequestHeaders {
	const headers: RawAxiosRequestHeaders = {
		Accept: "application/json",
		"Content-Type": body === undefined ? null : "application/json",
	};

	if (token) headers.Authorization = `Bearer ${token}`;
	if (tenantId) headers["X-Tenant-Id"] = tenantId;
	if (country) headers["X-Client-Country"] = country;

	// R4: exactly one address, never the browser's own forwarding headers
	const address = clientAddress.getStore();
	if (address) headers["X-Forwarded-For"] = address;

	return headers;
}

function parseJsonBody(text: string): unknown {
	if (!text) return null;

	try {
		return JSON.parse(text);
	} catch {
		return null;
	}
}

function toTransportError(error: unknown): ApiError {
	const timedOut =
		axios.isAxiosError(error) && TIMEOUT_CODES.has(error.code ?? "");

	return new ApiError(timedOut ? 504 : 502);
}

function toHttpError(response: AxiosResponse<string>, data: unknown): ApiError {
	const parsed = ErrorBodySchema.safeParse(data);
	const fallback = {
		error: response.status === 429 ? "code.rate-limited" : "unexpected",
	};

	return new ApiError(
		response.status,
		parsed.success ? parsed.data : fallback,
		(response.headers["retry-after"] as string | undefined) ?? null,
	);
}

export async function api(
	path: string,
	{
		method = "POST",
		body,
		token,
		resource = "auth",
		tenantId,
		country,
	}: ApiOptions = {},
): Promise<unknown> {
	const base = trimEnd(requiredEnv("API_URL"), "/");

	let response: AxiosResponse<string>;

	try {
		response = await axios.request<string>({
			url: `${base}/${resource}${path}`,
			method,
			headers: buildHeaders(body, token, tenantId, country),
			data: body,
			timeout: 10_000,
			maxRedirects: 0,
			validateStatus: () => true,
			transformResponse: [],
		});
	} catch (error) {
		throw toTransportError(error);
	}

	if (REDIRECT_STATUSES.has(response.status)) throw new ApiError(502);

	const data = parseJsonBody(response.data);

	if (response.status < 200 || response.status > 299) {
		throw toHttpError(response, data);
	}

	return data;
}
