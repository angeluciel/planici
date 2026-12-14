"use client";

import type { AppointmentListItem } from "@planici/schemas";
import { useTranslations } from "next-intl";
import type { MouseEvent } from "react";
import { useTimeFormat } from "@/lib/agenda/time-format";
import { cn } from "@/lib/utils";
import { placement } from "./agenda-metrics";

// A block shows service, client and time range from this length on (4.1 step 5);
// a shorter one shows the service name only, cut with "…".
const THREE_LINES_MINUTES = 60;

// One appointment in a day's column: a link named "<start> – <end>, <service>, <client>",
// placed at its start and sized to its length, cut at midnight (R11).
export function AppointmentBlock({
	appointment,
	startMinutes,
	endMinutes,
	href,
	onOpen,
}: Readonly<{
	appointment: AppointmentListItem;
	startMinutes: number;
	endMinutes: number;
	href: string;
	onOpen: (id: string, anchor: HTMLElement) => void;
}>) {
	const t = useTranslations("agenda");
	const time = useTimeFormat();
	const range = time.range(appointment.startsAt, appointment.endsAt);
	const label = t("block.label", {
		start: time.clock(appointment.startsAt),
		end: time.clock(appointment.endsAt),
		service: appointment.service.name,
		client: appointment.client.name,
	});
	const short = endMinutes - startMinutes < THREE_LINES_MINUTES;

	function open(event: MouseEvent<HTMLAnchorElement>) {
		if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
			return;
		event.preventDefault();
		onOpen(appointment.id, event.currentTarget);
	}

	return (
		<a
			href={href}
			aria-label={label}
			data-appointment-id={appointment.id}
			onClick={open}
			style={placement(startMinutes, endMinutes)}
			className={cn(
				"absolute inset-x-0.5 z-10 flex min-h-0 flex-col overflow-hidden rounded-sm border-l-4 border-border-brand bg-background-brand-subtlest px-2 py-0.5 text-left text-text-bold",
				"hover:bg-background-selected focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-border-focused",
			)}
		>
			<span className="truncate font-body-sm font-medium">
				{appointment.service.name}
			</span>
			{!short && (
				<>
					<span className="truncate font-body-xs text-text-secondary">
						{appointment.client.name}
					</span>
					<span className="truncate font-body-xs text-text-secondary">
						{range}
					</span>
				</>
			)}
		</a>
	);
}
