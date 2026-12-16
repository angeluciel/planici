// Local Data / Início / Fim of the dialog <-> UTC instants (R5, R9, R10).
import { addDays, localInstant, MINUTES_PER_DAY } from "./period";

const pad = (value: number) => String(value).padStart(2, "0");

/** "10:00" -> 600; null when it is not a time of day. */
export function parseTimeInput(text: string): number | null {
	const match = /^(\d{1,2}):(\d{2})$/.exec(text.trim());
	if (!match) return null;
	const hours = Number(match[1]);
	const minutes = Number(match[2]);
	if (hours > 23 || minutes > 59) return null;
	return hours * 60 + minutes;
}

/** A time as it is typed: "14" -> "14", "140" -> "1:40", "1400" -> "14:00". */
export function formatTypedTime(text: string): string {
	const digits = text.replace(/\D/g, "").slice(0, 4);
	if (digits.length < 3) return digits;
	return `${digits.slice(0, -2)}:${digits.slice(-2)}`;
}

/** 600 -> "10:00" */
export function formatTimeInput(minutes: number): string {
	return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

/** Fim as Início plus the service's duration (4.2 step 5). */
export function suggestEnd(
	startMinutes: number,
	durationMinutes: number,
): { minutes: number; endsNextDay: boolean } {
	const total = startMinutes + durationMinutes;
	return {
		minutes: total % MINUTES_PER_DAY,
		endsNextDay: total >= MINUTES_PER_DAY,
	};
}

/**
 * The UTC instants of a date, a start and an end read in the device's zone. The
 * end is on the next day when it is earlier than the start; null when equal.
 */
export function formInstants(input: {
	date: string;
	start: number;
	end: number;
}): { startsAt: string; endsAt: string; endsNextDay: boolean } | null {
	if (input.end === input.start) return null;
	const endsNextDay = input.end < input.start;
	const endDate = endsNextDay ? addDays(input.date, 1) : input.date;
	return {
		startsAt: localInstant(input.date, input.start).toISOString(),
		endsAt: localInstant(endDate, input.end).toISOString(),
		endsNextDay,
	};
}
