// SPEC-0022 AC-0022-27 (data part): a choice saved before "Marketing" existed
// has no value for it and reads as refused; the rest of the record holds.
import { describe, expect, it } from "vitest";
import { parseConsent } from "@/lib/consent";

describe("consent record", () => {
	it("AC-0022-27 a record saved before this change reads with marketing refused", () => {
		const saved = {
			v: 1,
			timestamp: "2026-11-30T12:00:00.000Z",
			categories: { preferences: true, analytics: true },
		};

		const record = parseConsent(encodeURIComponent(JSON.stringify(saved)));

		expect(record).toEqual({
			v: 1,
			timestamp: "2026-11-30T12:00:00.000Z",
			categories: { preferences: true, analytics: true, marketing: false },
		});
	});
});
