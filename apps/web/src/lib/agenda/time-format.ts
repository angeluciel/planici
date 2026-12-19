"use client";

import { useLocale } from "next-intl";
import { useMemo } from "react";
import { useProfile } from "@/lib/profile";
import type { AgendaLocale } from "./headings";

// §9 Q21: without a time-format setting, the interface language decides.
export function defaultHour12(locale: AgendaLocale | string): boolean {
	return locale === "en-US";
}

const toDate = (instant: Date | string) =>
	typeof instant === "string" ? new Date(instant) : instant;

/** "14:30" or "2:30 PM", in the device's zone. */
export function formatClock(instant: Date | string, hour12: boolean): string {
	return new Intl.DateTimeFormat(hour12 ? "en-US" : "en-GB", {
		hour: hour12 ? "numeric" : "2-digit",
		minute: "2-digit",
		hourCycle: hour12 ? "h12" : "h23",
	}).format(toDate(instant));
}

/** "10:00 – 11:00": always the whole start and end of the appointment (R11). */
export function formatTimeRange(
	startsAt: Date | string,
	endsAt: Date | string,
	hour12: boolean,
): string {
	return `${formatClock(startsAt, hour12)} – ${formatClock(endsAt, hour12)}`;
}

export type TimeFormat = {
	hour12: boolean;
	clock: (instant: Date | string) => string;
	range: (startsAt: Date | string, endsAt: Date | string) => string;
};

// SPEC-0011 R15: the account's setting decides; "Automático" (and a profile that
// has not loaded yet) follows the interface language (§9 Q21 of SPEC-0014).
export function useTimeFormat(): TimeFormat {
	const locale = useLocale();
	const setting = useProfile()?.profile?.preferences.timeFormat ?? "auto";
	const hour12 = setting === "auto" ? defaultHour12(locale) : setting === "12h";
	return useMemo(
		() => ({
			hour12,
			clock: (instant) => formatClock(instant, hour12),
			range: (startsAt, endsAt) => formatTimeRange(startsAt, endsAt, hour12),
		}),
		[hour12],
	);
}
