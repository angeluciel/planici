import { MINUTES_PER_DAY } from "@/lib/agenda/period";

// One hour of the grid, in rem; the grid is 24 of them tall.
export const HOUR_REM = 3.5;

/** The position and size of a part of a day as percentages of the day's column. */
export function placement(startMinutes: number, endMinutes: number) {
	return {
		top: `${(startMinutes / MINUTES_PER_DAY) * 100}%`,
		height: `${((endMinutes - startMinutes) / MINUTES_PER_DAY) * 100}%`,
	};
}

/** The pixels of one hour at the page's root font size (jsdom has none: 16px). */
export function hourPixels(): number {
	const size = Number.parseFloat(
		getComputedStyle(document.documentElement).fontSize,
	);
	return HOUR_REM * (Number.isFinite(size) && size > 0 ? size : 16);
}
