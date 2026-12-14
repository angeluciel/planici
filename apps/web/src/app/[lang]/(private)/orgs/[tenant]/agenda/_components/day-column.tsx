"use client";

import type { AppointmentListItem } from "@planici/schemas";
import { useLocale, useTranslations } from "next-intl";
import { type AgendaLocale, weekdayShort } from "@/lib/agenda/headings";
import {
	clipToDay,
	HALF_HOURS,
	halfHourFree,
	localInstant,
} from "@/lib/agenda/period";
import { useTimeFormat } from "@/lib/agenda/time-format";
import { cn } from "@/lib/utils";
import { placement } from "./agenda-metrics";
import { AppointmentBlock } from "./appointment-block";
import { NowLine } from "./now-line";
import { PreviewBlock } from "./preview-block";

export type Preview = { startsAt: string; endsAt: string; taken: boolean };
export type GridState = "loading" | "ready" | "error";

type Props = Readonly<{
	date: string;
	today: string;
	now: Date;
	items: readonly AppointmentListItem[];
	// "loading" draws placeholder blocks; the half-hours are offered only on "ready"
	state: GridState;
	preview: Preview | null;
	hrefFor: (id: string) => string;
	onOpen: (id: string, anchor: HTMLElement) => void;
	onSlot: (date: string, startMinutes: number) => void;
}>;

// Where the placeholders of a loading column sit: [start hour, hours long]
const PLACEHOLDERS = [
	[9, 1],
	[11, 2],
	[15, 1],
] as const;

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);

// One day of the grid: its header, hour lines, blocks, empty half-hours, the preview
// and, today, the current-time line.
export function DayColumn({
	date,
	today,
	now,
	items,
	state,
	preview,
	hrefFor,
	onOpen,
	onSlot,
}: Props) {
	const t = useTranslations("agenda");
	const locale = useLocale() as AgendaLocale;
	const time = useTimeFormat();
	const isToday = date === today;

	const parts =
		state === "ready"
			? items.flatMap((appointment) => {
					const clip = clipToDay(
						date,
						appointment.startsAt,
						appointment.endsAt,
					);
					return clip ? [{ appointment, clip }] : [];
				})
			: [];
	const occupied = parts.map((part) => part.clip);
	const previewClip = preview
		? clipToDay(date, preview.startsAt, preview.endsAt)
		: null;

	return (
		<div
			data-testid={`agenda-column-${date}`}
			className="flex min-w-0 flex-1 flex-col border-l border-border"
		>
			<div
				aria-current={isToday ? "date" : undefined}
				className={cn(
					"sticky top-0 z-30 flex h-14 flex-col items-center justify-center border-b border-border bg-surface",
					isToday && "text-text-brand",
				)}
			>
				<span className="font-body-xs uppercase">
					{weekdayShort(date, locale)}
				</span>
				<span
					className={cn(
						"flex size-7 items-center justify-center rounded-full font-body-sm font-medium",
						isToday && "bg-background-brand-bold text-text-inverse",
					)}
				>
					{Number(date.slice(8))}
				</span>
			</div>
			<div
				className="relative"
				style={{ height: "calc(var(--agenda-hour) * 24)" }}
			>
				{HOURS.map((hour) => (
					<div
						key={hour}
						aria-hidden="true"
						style={placement(hour * 60, hour * 60)}
						className="absolute inset-x-0 border-t border-border"
					/>
				))}
				{state === "loading" &&
					PLACEHOLDERS.map(([hour, length]) => (
						<div
							key={hour}
							data-testid="agenda-placeholder"
							aria-hidden="true"
							style={placement(hour * 60, (hour + length) * 60)}
							className="absolute inset-x-0.5 animate-pulse rounded-sm bg-background-skeleton motion-reduce:animate-none"
						/>
					))}
				{parts.map(({ appointment, clip }) => (
					<AppointmentBlock
						key={appointment.id}
						appointment={appointment}
						startMinutes={clip.startMinutes}
						endMinutes={clip.endMinutes}
						href={hrefFor(appointment.id)}
						onOpen={onOpen}
					/>
				))}
				{state === "ready" &&
					HALF_HOURS.filter((slot) => halfHourFree(slot, occupied)).map(
						(slot) => (
							<button
								key={slot}
								type="button"
								tabIndex={-1}
								aria-label={t("slot.new", {
									time: time.clock(localInstant(date, slot)),
								})}
								onClick={() => onSlot(date, slot)}
								style={placement(slot, slot + 30)}
								className="absolute inset-x-0 cursor-pointer hover:bg-surface-hovered focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-border-focused"
							/>
						),
					)}
				{previewClip && preview && (
					<PreviewBlock
						startMinutes={previewClip.startMinutes}
						endMinutes={previewClip.endMinutes}
						range={time.range(preview.startsAt, preview.endsAt)}
						taken={preview.taken}
					/>
				)}
				{isToday && <NowLine now={now} />}
			</div>
		</div>
	);
}
