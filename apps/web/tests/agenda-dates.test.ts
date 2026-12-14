// SPEC-0014 pure helpers of the agenda: AC-0014-51, -53, -72, -90, -91, -92, -154
// and -175 (formatting parts), -93 (device-zone "today"), and the §8 "Period
// headings" table (pt-BR and en-US, two months, one month, two years, popover).
//
// Intended modules and exports (the implementer matches these; a date is a
// calendar date "YYYY-MM-DD" in the DEVICE's zone, an instant is a `Date` or an
// ISO-8601 UTC string; minutes are minutes since local midnight):
//
//   apps/web/src/lib/agenda/period.ts
//     localDateOf(instant: Date | string): string          the device-zone calendar date of an instant
//     addDays(date: string, days: number): string
//     weekDays(date: string): string[]                      the 7 dates, Sunday to Saturday, of the week holding `date`
//     periodRange(view: "day" | "week", date: string): { from: string; to: string }
//                                                           ISO UTC instants of local midnight, `to` exclusive (R12 query)
//     clipToDay(date: string, startsAt: string, endsAt: string): { startMinutes: number; endMinutes: number } | null
//                                                           the part of an appointment inside that local day (R11), null if none
//   apps/web/src/lib/agenda/headings.ts                     (§8 "Period headings")
//     dayHeading(date: string, locale: "pt-BR" | "en-US"): string
//     weekHeading(date: string, locale): string             heading of the week holding `date`
//     popoverDate(instant: string, locale, now: Date): string
//                                                           weekday, day and month; the year only when not `now`'s year
//   apps/web/src/lib/agenda/time-format.ts
//     defaultHour12(locale): boolean                        pt-BR 24-hour, en-US 12-hour (§9 Q21 fallback)
//     formatClock(instant: Date | string, hour12: boolean): string          "14:30" / "2:30 PM"
//     formatTimeRange(startsAt: Date | string, endsAt: Date | string, hour12: boolean): string   "10:00 – 11:00"
//   apps/web/src/lib/agenda/instants.ts
//     formatDateInput(date: string): string                 "2026-12-01" -> "01/12/2026"
//     parseDateInput(text: string): string | null           "01/12/2026" -> "2026-12-01"; null if not a real date
//     parseTimeInput(text: string): number | null           "10:00" -> 600; null if not a time
//     suggestEnd(startMinutes: number, durationMinutes: number): { minutes: number; endsNextDay: boolean }
//     formInstants(input: { date: string; start: number; end: number }):
//         { startsAt: string; endsAt: string; endsNextDay: boolean } | null
//                                                           UTC ISO strings; the end is on the next day when it is
//                                                           earlier than the start; null when end equals start
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dayHeading, popoverDate, weekHeading } from "@/lib/agenda/headings";
import {
	formatDateInput,
	formInstants,
	parseDateInput,
	parseTimeInput,
	suggestEnd,
} from "@/lib/agenda/instants";
import {
	addDays,
	clipToDay,
	localDateOf,
	periodRange,
	weekDays,
} from "@/lib/agenda/period";
import {
	defaultHour12,
	formatClock,
	formatTimeRange,
} from "@/lib/agenda/time-format";

// every kind of space (the narrow no-break space ICU puts before "PM") as one plain space
const plain = (text: string) => text.replace(/\s+/g, " ").trim();

const originalTz = process.env.TZ;
function setZone(zone: string) {
	process.env.TZ = zone;
	const seen = Intl.DateTimeFormat().resolvedOptions().timeZone;
	if (seen !== zone)
		throw new Error(`Intl did not follow TZ=${zone} (${seen})`);
}

beforeEach(() => setZone("America/Sao_Paulo"));
afterEach(() => {
	if (originalTz === undefined) Reflect.deleteProperty(process.env, "TZ");
	else process.env.TZ = originalTz;
	vi.useRealTimers();
});

describe("period headings (§8 table)", () => {
	it("AC-0014-51 the day heading is the weekday and the full date, pt-BR", () => {
		expect(dayHeading("2026-12-02", "pt-BR")).toBe(
			"quarta-feira, 2 de dezembro de 2026",
		);
		expect(dayHeading("2026-12-01", "pt-BR")).toBe(
			"terça-feira, 1 de dezembro de 2026",
		);
	});

	it("§8 the day heading, en-US", () => {
		expect(dayHeading("2026-12-01", "en-US")).toBe("Tuesday, December 1, 2026");
	});

	it("AC-0014-53 a week inside one month writes the month and year once, at the end, pt-BR", () => {
		expect(weekHeading("2026-12-06", "pt-BR")).toBe(
			"6 – 12 de dezembro de 2026",
		);
		// any day of the week gives the same heading
		expect(weekHeading("2026-12-09", "pt-BR")).toBe(
			"6 – 12 de dezembro de 2026",
		);
		expect(weekHeading("2026-12-12", "pt-BR")).toBe(
			"6 – 12 de dezembro de 2026",
		);
	});

	it("§8 a week inside one month, en-US", () => {
		expect(weekHeading("2026-12-08", "en-US")).toBe("Dec 6 – 12, 2026");
	});

	it("§8 a week across two months carries each abbreviated month and the year once, pt-BR", () => {
		expect(weekHeading("2026-12-01", "pt-BR")).toBe(
			"29 de nov. – 5 de dez. de 2026",
		);
	});

	it("§8 a week across two months, en-US", () => {
		expect(weekHeading("2026-12-01", "en-US")).toBe("Nov 29 – Dec 5, 2026");
	});

	it("§8 a week across two years carries its own year on each day, pt-BR", () => {
		expect(weekHeading("2026-12-30", "pt-BR")).toBe(
			"27 de dez. de 2026 – 2 de jan. de 2027",
		);
	});

	it("§8 a week across two years, en-US", () => {
		expect(weekHeading("2027-01-01", "en-US")).toBe(
			"Dec 27, 2026 – Jan 2, 2027",
		);
	});

	it("§8 the popover date has no year in the current year, pt-BR", () => {
		expect(
			popoverDate(
				"2026-12-01T13:00:00.000Z",
				"pt-BR",
				new Date("2026-11-27T15:00:00Z"),
			),
		).toBe("Terça-feira, 1 de dezembro");
	});

	it("§8 the popover date, en-US", () => {
		expect(
			popoverDate(
				"2026-12-01T13:00:00.000Z",
				"en-US",
				new Date("2026-11-27T15:00:00Z"),
			),
		).toBe("Tuesday, December 1");
	});

	it("§8 the popover date adds the year when it is not the current year", () => {
		expect(
			popoverDate(
				"2027-01-05T13:00:00.000Z",
				"pt-BR",
				new Date("2026-11-27T15:00:00Z"),
			),
		).toBe("Terça-feira, 5 de janeiro de 2027");
	});

	it("§8 the popover date is the device-zone date, not the UTC one", () => {
		// 2026-12-02T02:30Z is still the 1st at 23:30 in America/Sao_Paulo
		expect(
			popoverDate(
				"2026-12-02T02:30:00.000Z",
				"pt-BR",
				new Date("2026-11-27T15:00:00Z"),
			),
		).toBe("Terça-feira, 1 de dezembro");
	});
});

describe("days and weeks (R11)", () => {
	it("AC-0014-54 a week runs Sunday to Saturday and holds the date it is asked for", () => {
		const week = [
			"2026-11-29",
			"2026-11-30",
			"2026-12-01",
			"2026-12-02",
			"2026-12-03",
			"2026-12-04",
			"2026-12-05",
		];
		expect(weekDays("2026-12-01")).toEqual(week);
		// Sunday starts it, Saturday ends it
		expect(weekDays("2026-11-29")).toEqual(week);
		expect(weekDays("2026-12-05")).toEqual(week);
	});

	it("addDays crosses months and years", () => {
		expect(addDays("2026-12-01", 1)).toBe("2026-12-02");
		expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
		expect(addDays("2026-12-01", -1)).toBe("2026-11-30");
		expect(addDays("2026-12-01", 7)).toBe("2026-12-08");
	});

	it("AC-0014-93 the calendar date of an instant is the device's, not UTC's", () => {
		// 22:00 on 2026-11-27 in America/Sao_Paulo is already the 28th in UTC
		expect(localDateOf(new Date("2026-11-28T01:00:00Z"))).toBe("2026-11-27");
		expect(localDateOf("2026-11-28T02:59:00Z")).toBe("2026-11-27");
		expect(localDateOf("2026-11-28T03:00:00Z")).toBe("2026-11-28");
	});

	it("R10 the range of a day and of a week is local midnight to local midnight, as UTC instants", () => {
		expect(periodRange("day", "2026-12-01")).toEqual({
			from: "2026-12-01T03:00:00.000Z",
			to: "2026-12-02T03:00:00.000Z",
		});
		expect(periodRange("week", "2026-12-01")).toEqual({
			from: "2026-11-29T03:00:00.000Z",
			to: "2026-12-06T03:00:00.000Z",
		});
	});

	it("R12 a week range is never longer than the 31 days the API accepts", () => {
		const { from, to } = periodRange("week", "2026-12-01");
		expect(
			(Date.parse(to) - Date.parse(from)) / 86_400_000,
		).toBeLessThanOrEqual(31);
	});
});

describe("midnight and the device's zone", () => {
	const startsAt = "2026-12-01T02:30:00Z";
	const endsAt = "2026-12-01T03:30:00Z";

	it("AC-0014-90 the label of 23:30 to 00:30 gives the full start and end, and the day before holds the first part", () => {
		expect(formatTimeRange(startsAt, endsAt, false)).toBe("23:30 – 00:30");
		// the day view of 2026-11-30 shows it from 23:30 to midnight
		expect(clipToDay("2026-11-30", startsAt, endsAt)).toEqual({
			startMinutes: 23 * 60 + 30,
			endMinutes: 24 * 60,
		});
	});

	it("AC-0014-91 the day view of 2026-12-01 shows the same appointment from 00:00, cut at 00:30", () => {
		expect(clipToDay("2026-12-01", startsAt, endsAt)).toEqual({
			startMinutes: 0,
			endMinutes: 30,
		});
		// and its label is still the whole range
		expect(formatTimeRange(startsAt, endsAt, false)).toBe("23:30 – 00:30");
	});

	it("R11 an appointment is on no day it does not overlap, and ending at midnight sharp is not on the next day", () => {
		expect(clipToDay("2026-12-02", startsAt, endsAt)).toBeNull();
		expect(clipToDay("2026-11-29", startsAt, endsAt)).toBeNull();
		// 21:00 to 00:00 local: [start, end) never reaches 2026-12-02
		expect(
			clipToDay("2026-12-02", "2026-12-02T00:00:00Z", "2026-12-02T03:00:00Z"),
		).toBeNull();
	});

	it("AC-0014-92 in America/Manaus (UTC-4) 01/12/2026 from 10:00 to 11:00 is 14:00Z to 15:00Z", () => {
		setZone("America/Manaus");

		const result = formInstants({
			date: "2026-12-01",
			start: 10 * 60,
			end: 11 * 60,
		});

		expect(result).not.toBeNull();
		expect(Date.parse(result?.startsAt ?? "")).toBe(
			Date.parse("2026-12-01T14:00:00Z"),
		);
		expect(Date.parse(result?.endsAt ?? "")).toBe(
			Date.parse("2026-12-01T15:00:00Z"),
		);
		expect(result?.endsNextDay).toBe(false);
	});

	it("AC-0014-92 the same typed times in America/Sao_Paulo (UTC-3) are one hour earlier in UTC", () => {
		const result = formInstants({
			date: "2026-12-01",
			start: 10 * 60,
			end: 11 * 60,
		});

		expect(Date.parse(result?.startsAt ?? "")).toBe(
			Date.parse("2026-12-01T13:00:00Z"),
		);
	});
});

describe("the dialog's date, times and end", () => {
	it("the date is typed as dd/mm/aaaa", () => {
		expect(formatDateInput("2026-12-01")).toBe("01/12/2026");
		expect(parseDateInput("01/12/2026")).toBe("2026-12-01");
		expect(parseDateInput("30/02/2026")).toBeNull();
		expect(parseDateInput("")).toBeNull();
		expect(parseDateInput("2026-12-01")).toBeNull();
	});

	it("a time is typed as hours and minutes", () => {
		expect(parseTimeInput("10:00")).toBe(600);
		expect(parseTimeInput("00:30")).toBe(30);
		expect(parseTimeInput("23:59")).toBe(23 * 60 + 59);
		expect(parseTimeInput("24:00")).toBeNull();
		expect(parseTimeInput("10:60")).toBeNull();
		expect(parseTimeInput("")).toBeNull();
		expect(parseTimeInput("abc")).toBeNull();
	});

	it("AC-0014-72 Início 23:30 with a 60-minute service gives Fim 00:30 on the next day", () => {
		expect(suggestEnd(23 * 60 + 30, 60)).toEqual({
			minutes: 30,
			endsNextDay: true,
		});
	});

	it("AC-0014-71 Início 10:00 with a 60-minute service gives Fim 11:00 on the same day", () => {
		expect(suggestEnd(10 * 60, 60)).toEqual({
			minutes: 11 * 60,
			endsNextDay: false,
		});
	});

	it("AC-0014-154 Início 23:00 and Fim 01:00 end on the next day: 02:00Z to 04:00Z", () => {
		const result = formInstants({
			date: "2026-12-01",
			start: 23 * 60,
			end: 60,
		});

		expect(result).toEqual({
			startsAt: "2026-12-02T02:00:00.000Z",
			endsAt: "2026-12-02T04:00:00.000Z",
			endsNextDay: true,
		});
	});

	it("AC-0014-155 an end equal to the start gives no instants", () => {
		expect(
			formInstants({ date: "2026-12-01", start: 10 * 60, end: 10 * 60 }),
		).toBeNull();
	});
});

describe("time format (§9 Q21)", () => {
	it("AC-0014-175 without a setting, pt-BR is 24-hour and en-US 12-hour", () => {
		expect(defaultHour12("pt-BR")).toBe(false);
		expect(defaultHour12("en-US")).toBe(true);
	});

	it("AC-0014-175 14:30 to 15:00 reads 2:30 PM – 3:00 PM in 12-hour time", () => {
		expect(
			plain(
				formatTimeRange("2026-12-01T17:30:00Z", "2026-12-01T18:00:00Z", true),
			),
		).toBe("2:30 PM – 3:00 PM");
		expect(plain(formatClock("2026-12-01T17:30:00Z", true))).toBe("2:30 PM");
	});

	it("AC-0014-175 the same appointment reads 14:30 – 15:00 in 24-hour time", () => {
		expect(
			formatTimeRange("2026-12-01T17:30:00Z", "2026-12-01T18:00:00Z", false),
		).toBe("14:30 – 15:00");
		expect(formatClock("2026-12-01T17:30:00Z", false)).toBe("14:30");
	});

	it("AC-0014-50 midnight reads 00:00 in 24-hour time, not 24:00", () => {
		expect(formatClock("2026-12-01T03:00:00Z", false)).toBe("00:00");
	});
});
