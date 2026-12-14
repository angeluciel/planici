"use client";

import { useTranslations } from "next-intl";
import { minutesOfDay } from "@/lib/agenda/period";
import { useTimeFormat } from "@/lib/agenda/time-format";
import { placement } from "./agenda-metrics";

// The line of the current time in today's column, labelled with it (4.1 step 4).
export function NowLine({ now }: Readonly<{ now: Date }>) {
	const t = useTranslations("agenda");
	const time = useTimeFormat();
	const clock = time.clock(now);
	const { top } = placement(minutesOfDay(now), minutesOfDay(now));

	return (
		// biome-ignore lint/a11y/useSemanticElements: a fieldset would add a legend and border to a line
		<div
			role="group"
			aria-label={t("now", { time: clock })}
			style={{ top }}
			className="pointer-events-none absolute inset-x-0 z-20 flex items-center"
		>
			<span className="rounded-sm bg-background-status-danger-bold px-1 font-body-xs font-medium text-text-status-danger-inverse">
				{clock}
			</span>
			<span aria-hidden="true" className="h-px flex-1 bg-border-danger" />
		</div>
	);
}
