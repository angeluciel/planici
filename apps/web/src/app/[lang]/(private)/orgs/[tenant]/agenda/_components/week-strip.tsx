"use client";

import { useLocale, useTranslations } from "next-intl";
import {
	type AgendaLocale,
	stripDayName,
	weekdayShort,
} from "@/lib/agenda/headings";
import { cn } from "@/lib/utils";

// Narrow screens: the seven days, Sunday to Saturday, of the shown day's week, the
// shown day highlighted and a dot under each day that has an appointment (4.1 step 3).
export function WeekStrip({
	days,
	shown,
	today,
	withAppointments,
	onSelect,
}: Readonly<{
	days: readonly string[];
	shown: string;
	today: string;
	withAppointments: ReadonlySet<string>;
	onSelect: (date: string) => void;
}>) {
	const t = useTranslations("agenda");
	const locale = useLocale() as AgendaLocale;

	return (
		<div
			data-testid="agenda-strip"
			className="flex gap-1 border-t border-border px-2 py-2"
		>
			{days.map((date) => {
				const name = stripDayName(date, locale);
				const dotted = withAppointments.has(date);
				const selected = date === shown;
				return (
					<button
						key={date}
						type="button"
						aria-current={selected ? "date" : undefined}
						aria-label={t(dotted ? "strip.withAppointments" : "strip.day", {
							date: name,
						})}
						onClick={() => onSelect(date)}
						className={cn(
							"flex min-w-0 flex-1 cursor-pointer flex-col items-center gap-0.5 rounded-md py-1 font-body-xs text-text-secondary hover:bg-surface-hovered focus-visible:outline-2 focus-visible:outline-border-focused",
							date === today && !selected && "text-text-brand",
							selected && "bg-background-brand-bold text-text-inverse",
						)}
					>
						<span className="uppercase">{weekdayShort(date, locale)}</span>
						<span className="font-body-sm font-medium">
							{Number(date.slice(8))}
						</span>
						<span
							aria-hidden="true"
							className={cn(
								"size-1.5 rounded-full",
								dotted
									? selected
										? "bg-icon-inverse"
										: "bg-icon-brand"
									: "bg-transparent",
							)}
						/>
					</button>
				);
			})}
		</div>
	);
}
