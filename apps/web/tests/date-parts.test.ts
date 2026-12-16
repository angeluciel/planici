// SPEC-0023 L: the parts of a date, as the date field holds them (R2, R3, §11 Web 1).
//
// Intended module, apps/web/src/lib/date-parts.ts:
//   type DateParts = { day: number | null; month: number | null; year: number | null }
//   EMPTY_DATE: DateParts                          all three null
//   partsOf(date: string): DateParts               "2026-12-01" -> { day: 1, month: 12, year: 2026 }
//   dateOf(parts: DateParts): string | null        "2026-12-01"; null when a part is missing,
//                                                  the year has fewer than four digits, or the date is not real
//   isEmptyDate(parts: DateParts): boolean         true when all three are null
//
// The cases of formatDateInput and parseDateInput (removed from lib/agenda/instants.ts)
// moved here, as parts instead of "dd/mm/aaaa" text.
import { describe, expect, it } from "vitest";
import {
	type DateParts,
	dateOf,
	EMPTY_DATE,
	isEmptyDate,
	partsOf,
} from "@/lib/date-parts";

describe("partsOf", () => {
	it("AC-0023-01 a calendar date gives its day, month and year", () => {
		expect(partsOf("2026-12-01")).toEqual({ day: 1, month: 12, year: 2026 });
		expect(partsOf("2026-02-28")).toEqual({ day: 28, month: 2, year: 2026 });
	});
});

describe("dateOf", () => {
	it("AC-0023-01 complete parts give the calendar date (the case of formatDateInput and parseDateInput)", () => {
		expect(dateOf({ day: 1, month: 12, year: 2026 })).toBe("2026-12-01");
		expect(dateOf(partsOf("2026-12-31"))).toBe("2026-12-31");
	});

	it("AC-0023-15 a part that is missing gives null, whichever it is", () => {
		expect(dateOf({ day: null, month: 12, year: 2026 })).toBeNull();
		expect(dateOf({ day: 1, month: null, year: 2026 })).toBeNull();
		expect(dateOf({ day: 1, month: 12, year: null })).toBeNull();
		expect(dateOf(EMPTY_DATE)).toBeNull();
	});

	it("AC-0023-27 a year with fewer than four digits is not a year: 202 gives null (R2)", () => {
		expect(dateOf({ day: 1, month: 12, year: 202 })).toBeNull();
		expect(dateOf({ day: 1, month: 12, year: 20 })).toBeNull();
		expect(dateOf({ day: 1, month: 12, year: 2 })).toBeNull();
	});

	it("AC-0023-39 a date that does not exist gives null: 31/02, 30/02, 31/04, and 29/02 of a common year", () => {
		expect(dateOf({ day: 31, month: 2, year: 2026 })).toBeNull();
		expect(dateOf({ day: 30, month: 2, year: 2026 })).toBeNull();
		expect(dateOf({ day: 31, month: 4, year: 2026 })).toBeNull();
		expect(dateOf({ day: 29, month: 2, year: 2026 })).toBeNull();
	});

	it("AC-0023-17 the last day of a month is a real date, and 29/02 of a leap year too", () => {
		expect(dateOf({ day: 28, month: 2, year: 2026 })).toBe("2026-02-28");
		expect(dateOf({ day: 29, month: 2, year: 2028 })).toBe("2028-02-29");
		expect(dateOf({ day: 30, month: 4, year: 2026 })).toBe("2026-04-30");
	});

	it("AC-0023-19 a past date is accepted (R2)", () => {
		expect(dateOf({ day: 1, month: 12, year: 1999 })).toBe("1999-12-01");
	});

	it("AC-0023-39 a month out of 1 to 12 or a day of 0 gives null", () => {
		expect(dateOf({ day: 1, month: 13, year: 2026 })).toBeNull();
		expect(dateOf({ day: 1, month: 0, year: 2026 })).toBeNull();
		expect(dateOf({ day: 0, month: 12, year: 2026 })).toBeNull();
	});
});

describe("isEmptyDate", () => {
	it("AC-0023-15 is true only when all three parts are missing", () => {
		expect(isEmptyDate(EMPTY_DATE)).toBe(true);
		expect(isEmptyDate({ day: null, month: null, year: null })).toBe(true);
		const some: DateParts[] = [
			{ day: 1, month: null, year: null },
			{ day: null, month: 12, year: null },
			{ day: null, month: null, year: 2026 },
			{ day: 1, month: 12, year: 2026 },
		];
		for (const parts of some) expect(isEmptyDate(parts)).toBe(false);
	});

	it("AC-0023-02 EMPTY_DATE has no part", () => {
		expect(EMPTY_DATE).toEqual({ day: null, month: null, year: null });
	});
});
