// The period headings and the popover date of §8, written in the interface
// language with Intl; they are dates, not copy keys.
import { addDays, weekDays } from "./period";

export type AgendaLocale = "pt-BR" | "en-US";

function noon(date: string): Date {
	const [year, month, day] = date.split("-").map(Number);
	return new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1, 12, 0, 0, 0);
}

const format = (
	locale: AgendaLocale,
	options: Intl.DateTimeFormatOptions,
	date: Date,
) => new Intl.DateTimeFormat(locale, options).format(date);

const upperFirst = (text: string) =>
	text.charAt(0).toLocaleUpperCase() + text.slice(1);

export function dayHeading(date: string, locale: AgendaLocale): string {
	return format(
		locale,
		{ weekday: "long", day: "numeric", month: "long", year: "numeric" },
		noon(date),
	);
}

export function weekHeading(date: string, locale: AgendaLocale): string {
	const days = weekDays(date);
	const first = noon(days[0] ?? date);
	const last = noon(days[6] ?? addDays(date, 6));
	const sameYear = first.getFullYear() === last.getFullYear();
	const sameMonth = sameYear && first.getMonth() === last.getMonth();
	const pt = locale === "pt-BR";

	if (!sameYear) {
		const withYear: Intl.DateTimeFormatOptions = {
			day: "numeric",
			month: "short",
			year: "numeric",
		};
		return `${format(locale, withYear, first)} – ${format(locale, withYear, last)}`;
	}

	if (sameMonth) {
		const month = format(locale, { month: "long" }, first);
		const year = first.getFullYear();
		return pt
			? `${first.getDate()} – ${last.getDate()} de ${month} de ${year}`
			: `${format(locale, { month: "short" }, first)} ${first.getDate()} – ${last.getDate()}, ${year}`;
	}

	const dayMonth: Intl.DateTimeFormatOptions = {
		day: "numeric",
		month: "short",
	};
	const year = first.getFullYear();
	return `${format(locale, dayMonth, first)} – ${format(locale, dayMonth, last)}${
		pt ? ` de ${year}` : `, ${year}`
	}`;
}

/** The weekday, day and month of an instant in the device's zone; the year only when it is not `now`'s. */
export function popoverDate(
	instant: string,
	locale: AgendaLocale,
	now: Date,
): string {
	const value = new Date(instant);
	const withYear = value.getFullYear() !== now.getFullYear();
	return upperFirst(
		format(
			locale,
			{
				weekday: "long",
				day: "numeric",
				month: "long",
				...(withYear ? { year: "numeric" } : {}),
			},
			value,
		),
	);
}

/** Short weekday and day number for the week header and the strip, e.g. "ter" and "1". */
export function weekdayShort(date: string, locale: AgendaLocale): string {
	return format(locale, { weekday: "short" }, noon(date)).replace(/\.$/, "");
}

/** The long date used to name a strip day, e.g. "terça-feira, 1 de dezembro". */
export function stripDayName(date: string, locale: AgendaLocale): string {
	return format(
		locale,
		{ weekday: "long", day: "numeric", month: "long" },
		noon(date),
	);
}
