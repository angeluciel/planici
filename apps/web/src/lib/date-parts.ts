// A date as a person types it: each part may still be missing (SPEC-0023).
import { isCalendarDate, toDateString } from "./agenda/period";

export type DateParts = {
	day: number | null;
	month: number | null;
	year: number | null;
};

export const EMPTY_DATE: DateParts = { day: null, month: null, year: null };

/** "2026-12-01" -> its day, month and year */
export function partsOf(date: string): DateParts {
	const [year = null, month = null, day = null] = date.split("-").map(Number);
	return { day, month, year };
}

/**
 * The date of the parts, "2026-12-01"; null when one is missing, the year has
 * fewer than four digits (R2) or the date does not exist.
 */
export function dateOf({ day, month, year }: DateParts): string | null {
	if (day === null || month === null || year === null || year < 1000) {
		return null;
	}
	const date = toDateString(year, month, day);
	return isCalendarDate(date) ? date : null;
}

export function isEmptyDate({ day, month, year }: DateParts): boolean {
	return day === null && month === null && year === null;
}
