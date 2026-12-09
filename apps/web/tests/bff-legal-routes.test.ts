// @vitest-environment node
// SPEC-0013 AC-0013-31: the public BFF read GET /api/legal/versions forwards
// the API's current versions, with no session, and is never cached (a cached
// answer would bring back the refusal loop of AC-0013-17).
// Only the upstream call `api` is faked, as in bff-auth-routes.test.ts.
import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, api } from "@/app/api/_lib/http";
import * as legalVersions from "@/app/api/legal/versions/route";

vi.mock("@/app/api/_lib/http", async (importOriginal) => ({
	...(await importOriginal<typeof import("@/app/api/_lib/http")>()),
	api: vi.fn(),
}));

const VERSIONS = { termsVersion: "2026-12-01", privacyVersion: "2026-12-15" };

const read = (cookies: string[] = []) =>
	legalVersions.GET(
		new NextRequest("http://localhost:3000/api/legal/versions", {
			method: "GET",
			headers: { cookie: cookies.join("; ") },
		}),
		undefined,
	);

afterEach(() => {
	vi.mocked(api).mockReset();
});

describe("GET /api/legal/versions", () => {
	it("AC-0013-31 GET /api/legal/versions forwards the API's versions", async () => {
		vi.mocked(api).mockResolvedValue(VERSIONS);

		const response = await read();

		expect(api).toHaveBeenCalledWith("/versions", {
			method: "GET",
			resource: "legal",
		});
		expect(response.status).toBe(200);
		await expect(response.json()).resolves.toEqual(VERSIONS);
	});

	it("AC-0013-31 answers without a session and is not cached", async () => {
		vi.mocked(api).mockResolvedValue(VERSIONS);

		const response = await read();

		expect(response.status).toBe(200);
		expect(response.headers.get("cache-control")).toBe("no-store");
	});

	it("AC-0013-31 passes an API failure on without a body of versions", async () => {
		vi.mocked(api).mockRejectedValue(
			new ApiError(500, { error: "unexpected" }),
		);

		const response = await read();

		expect(response.status).toBe(500);
		await expect(response.json()).resolves.toEqual({ error: "unexpected" });
	});

	it("AC-0013-31 refuses an upstream answer that is not the versions shape", async () => {
		vi.mocked(api).mockResolvedValue({ termsVersion: "2026-12-01" });

		const response = await read();

		expect(response.status).toBe(502);
	});
});
