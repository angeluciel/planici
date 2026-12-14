"use client";

import type { AppointmentListItem } from "@planici/schemas";
import { type CSSProperties, useEffect, useRef } from "react";
import { clipToDay, localInstant } from "@/lib/agenda/period";
import { useTimeFormat } from "@/lib/agenda/time-format";
import { cn } from "@/lib/utils";
import { HOUR_REM, hourPixels } from "./agenda-metrics";
import { type AgendaCardKind, AgendaStateCard } from "./agenda-state-card";
import { DayColumn, type GridState, type Preview } from "./day-column";

// 08:00 is at the top on opening, or the earliest appointment's hour when earlier (4.1 step 4)
const DEFAULT_TOP_HOUR = 8;

const HOURS = Array.from({ length: 23 }, (_, index) => index + 1);

type Props = Readonly<{
	dates: readonly string[];
	today: string;
	now: Date;
	items: readonly AppointmentListItem[];
	state: GridState;
	// what the card in the middle says, if anything
	card: AgendaCardKind | null;
	// names a fresh scroll: the shown period
	periodKey: string;
	preview: Preview | null;
	compact: boolean;
	loadingLabel: string;
	hrefFor: (id: string) => string;
	onOpen: (id: string, anchor: HTMLElement) => void;
	onSlot: (date: string, startMinutes: number) => void;
	onRetry: () => void;
}>;

// The time grid of the whole day, 00:00 to 24:00, one column per date.
export function TimeGrid({
	dates,
	today,
	now,
	items,
	state,
	card,
	periodKey,
	preview,
	compact,
	loadingLabel,
	hrefFor,
	onOpen,
	onSlot,
	onRetry,
}: Props) {
	const time = useTimeFormat();
	const scroll = useRef<HTMLDivElement>(null);
	const shown = useRef({ dates, items });
	shown.current = { dates, items };

	// Scrolls to the opening hour when a period is shown and again when its
	// appointments arrive; the period and its state are the triggers, not a refetch.
	// biome-ignore lint/correctness/useExhaustiveDependencies: `shown` is a ref; the period and its state are the triggers
	useEffect(() => {
		const element = scroll.current;
		if (!element) return;
		let topHour = DEFAULT_TOP_HOUR;
		if (state === "ready") {
			for (const date of shown.current.dates) {
				for (const appointment of shown.current.items) {
					const clip = clipToDay(
						date,
						appointment.startsAt,
						appointment.endsAt,
					);
					if (clip) {
						topHour = Math.min(topHour, Math.floor(clip.startMinutes / 60));
					}
				}
			}
		}
		element.scrollTop = topHour * hourPixels();
	}, [periodKey, state]);

	return (
		<div className="relative flex min-h-0 flex-1 flex-col">
			<p aria-live="polite" className="sr-only">
				{state === "loading" ? loadingLabel : null}
			</p>
			<div
				ref={scroll}
				data-testid="agenda-scroll"
				style={{ "--agenda-hour": `${HOUR_REM}rem` } as CSSProperties}
				className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-border bg-surface"
			>
				<div className="flex min-h-full">
					<div
						aria-hidden="true"
						className={cn("shrink-0", compact ? "w-12" : "w-16")}
					>
						<div className="sticky top-0 z-30 h-14 bg-surface" />
						<div
							className="relative"
							style={{ height: "calc(var(--agenda-hour) * 24)" }}
						>
							{HOURS.map((hour) => (
								<span
									key={hour}
									style={{ top: `${(hour / 24) * 100}%` }}
									className="absolute right-2 -translate-y-1/2 font-body-xs text-text-secondary"
								>
									{time.clock(localInstant(dates[0] ?? today, hour * 60))}
								</span>
							))}
						</div>
					</div>
					{dates.map((date) => (
						<DayColumn
							key={date}
							date={date}
							today={today}
							now={now}
							items={items}
							state={state}
							preview={preview}
							hrefFor={hrefFor}
							onOpen={onOpen}
							onSlot={onSlot}
						/>
					))}
				</div>
			</div>
			{card && <AgendaStateCard kind={card} onRetry={onRetry} />}
		</div>
	);
}
