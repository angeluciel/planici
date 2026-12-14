"use client";

import { ChevronLeftIcon, ChevronRightIcon, PlusIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/actions/button";
import { SegmentedControl } from "@/components/ui/inputs/segmented-control";
import type { AgendaView } from "@/lib/agenda/period";

const ICON_BUTTON =
	"flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md text-icon hover:bg-surface-hovered focus-visible:outline-2 focus-visible:outline-border-focused";

// Hoje, previous and next, the heading of the shown period, the Dia / Semana switch
// (wide) and "Novo agendamento" (wide; narrow screens float it, 4.1 step 3).
export function AgendaHeader({
	view,
	heading,
	count,
	narrow,
	onToday,
	onPrevious,
	onNext,
	onView,
	onNew,
}: Readonly<{
	view: AgendaView;
	heading: string;
	// the day's appointments, shown after the heading on narrow screens
	count: number | null;
	narrow: boolean;
	onToday: () => void;
	onPrevious: () => void;
	onNext: () => void;
	onView: (view: AgendaView) => void;
	onNew: () => void;
}>) {
	const t = useTranslations("agenda");
	const day = view === "day";

	return (
		<header className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
			<Button
				variant="secondary"
				text={t("nav.today")}
				onPress={onToday}
				className="w-auto"
			/>
			<div className="flex items-center">
				<button
					type="button"
					aria-label={t(day ? "nav.previousDay" : "nav.previousWeek")}
					onClick={onPrevious}
					className={ICON_BUTTON}
				>
					<ChevronLeftIcon aria-hidden="true" className="size-5" />
				</button>
				<button
					type="button"
					aria-label={t(day ? "nav.nextDay" : "nav.nextWeek")}
					onClick={onNext}
					className={ICON_BUTTON}
				>
					<ChevronRightIcon aria-hidden="true" className="size-5" />
				</button>
			</div>
			<div className="flex min-w-0 flex-1 items-baseline gap-2">
				<h2 className="min-w-0 font-heading-xs text-text-bold first-letter:uppercase">
					{heading}
				</h2>
				{narrow && count !== null && count > 0 && (
					<span className="shrink-0 font-body-sm text-text-secondary">
						{t("dayCount", { count })}
					</span>
				)}
			</div>
			{!narrow && (
				<>
					<SegmentedControl
						label={t("title")}
						value={view}
						onChange={onView}
						options={[
							{ value: "day", label: t("view.day") },
							{ value: "week", label: t("view.week") },
						]}
					/>
					<Button
						variant="primary"
						text={t("new")}
						leadingIcon={PlusIcon}
						onPress={onNew}
						className="w-auto"
					/>
				</>
			)}
		</header>
	);
}
