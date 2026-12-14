// Calendar helpers of the agenda (SPEC-0014 R10, R11, R12). A date is a
// calendar date "YYYY-MM-DD" in the DEVICE's zone; an instant is a Date or an
// ISO-8601 UTC string; minutes count from local midnight. Nothing here caches
// the zone: the runtime's own is read on every call.

export type AgendaView = "day" | "week";

const DAY_MS = 86_400_000;
export const MINUTES_PER_DAY = 1440;

const pad = (value: number) => String(value).padStart(2, "0");

function parts(date: string): [number, number, number] {
	const [year, month, day] = date.split("-").map(Number);
	return [year ?? 1970, month ?? 1, day ?? 1];
}

export function isCalendarDate(value: string | null | undefined): boolean {
	if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
	const [year, month, day] = parts(value);
	const check = new Date(Date.UTC(year, month - 1, day));
	return (
		check.getUTCFullYear() === year &&
		check.getUTCMonth() === month - 1 &&
		check.getUTCDate() === day
	);
}

export function toDateString(year: number, month: number, day: number): string {
	return `${String(year).padStart(4, "0")}-${pad(month)}-${pad(day)}`;
}

/** The device-zone calendar date of an instant. */
export function localDateOf(instant: Date | string): string {
	const value = typeof instant === "string" ? new Date(instant) : instant;
	return toDateString(
		value.getFullYear(),
		value.getMonth() + 1,
		value.getDate(),
	);
}

/** Today's date in the device's zone. */
export function todayDate(now: Date = new Date()): string {
	return localDateOf(now);
}

export function addDays(date: string, days: number): string {
	const [year, month, day] = parts(date);
	const moved = new Date(Date.UTC(year, month - 1, day + days));
	return toDateString(
		moved.getUTCFullYear(),
		moved.getUTCMonth() + 1,
		moved.getUTCDate(),
	);
}

/** Local midnight at the start of `date`. */
export function localMidnight(date: string): Date {
	const [year, month, day] = parts(date);
	return new Date(year, month - 1, day, 0, 0, 0, 0);
}

/** The local date and time of day as an instant. */
export function localInstant(date: string, minutes: number): Date {
	const [year, month, day] = parts(date);
	return new Date(
		year,
		month - 1,
		day,
		Math.floor(minutes / 60),
		minutes % 60,
		0,
		0,
	);
}

/** The 7 dates, Sunday to Saturday, of the week holding `date`. */
export function weekDays(date: string): string[] {
	const [year, month, day] = parts(date);
	const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
	const sunday = addDays(date, -weekday);
	return Array.from({ length: 7 }, (_, index) => addDays(sunday, index));
}

/** Local midnight to local midnight as UTC instants; `to` is exclusive (R12). */
export function periodRange(
	view: AgendaView,
	date: string,
): { from: string; to: string } {
	const first = view === "week" ? (weekDays(date)[0] ?? date) : date;
	const last = view === "week" ? addDays(first, 6) : date;
	return {
		from: localMidnight(first).toISOString(),
		to: localMidnight(addDays(last, 1)).toISOString(),
	};
}

/** The dates a view shows. */
export function viewDates(view: AgendaView, date: string): string[] {
	return view === "week" ? weekDays(date) : [date];
}

/** The part of an appointment inside the local day `date` (R11), or null. */
export function clipToDay(
	date: string,
	startsAt: string,
	endsAt: string,
): { startMinutes: number; endMinutes: number } | null {
	const dayStart = localMidnight(date).getTime();
	const dayEnd = localMidnight(addDays(date, 1)).getTime();
	const start = Math.max(Date.parse(startsAt), dayStart);
	const end = Math.min(Date.parse(endsAt), dayEnd);
	if (start >= end) return null;
	return {
		startMinutes: Math.round((start - dayStart) / 60_000),
		endMinutes: Math.round((end - dayStart) / 60_000),
	};
}

/** Minutes since local midnight of an instant on its own local day. */
export function minutesOfDay(instant: Date): number {
	return instant.getHours() * 60 + instant.getMinutes();
}

/** The number of days between two dates (b - a). */
export function daysBetween(a: string, b: string): number {
	const [ay, am, ad] = parts(a);
	const [by, bm, bd] = parts(b);
	return Math.round(
		(Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / DAY_MS,
	);
}

/** "00:00", "00:30", ... "23:30": the half-hours a day offers (4.1 step 6). */
export const HALF_HOURS: readonly number[] = Array.from(
	{ length: 48 },
	(_, index) => index * 30,
);

/** Whether no part of [slot, slot + 30) is overlapped by a clipped appointment. */
export function halfHourFree(
	slot: number,
	occupied: readonly { startMinutes: number; endMinutes: number }[],
): boolean {
	return !occupied.some(
		(part) => part.startMinutes < slot + 30 && part.endMinutes > slot,
	);
}
