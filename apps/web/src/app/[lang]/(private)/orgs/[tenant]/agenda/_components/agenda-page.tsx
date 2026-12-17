"use client";

import type { AppointmentResponse } from "@planici/schemas";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { PlusIcon } from "lucide-react";
import { AnimatePresence } from "motion/react";
import { useParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
	type AgendaLocale,
	dayHeading,
	weekHeading,
} from "@/lib/agenda/headings";
import {
	type AgendaView,
	addDays,
	clipToDay,
	localDateOf,
	viewDates,
	weekDays,
} from "@/lib/agenda/period";
import { getAppointment } from "@/lib/api/appointments";
import { useLayout } from "../../_components/list/use-layout";
import { AgendaHeader } from "./agenda-header";
import type { AgendaCardKind } from "./agenda-state-card";
import { AppointmentPopover } from "./appointment-popover";
import type { Preview } from "./day-column";
import {
	NewAppointmentDialog,
	type NewAppointmentStart,
} from "./new-appointment-dialog";
import { TimeGrid } from "./time-grid";
import { useAgendaAddress } from "./use-agenda-address";
import { appointmentsKey, useAgendaPeriod } from "./use-agenda-period";
import { useNow } from "./use-now";
import { WeekStrip } from "./week-strip";

// /agenda (SPEC-0014 4.1): a time grid of the day or the week, with the new
// appointment dialog (4.2) and the details popover (4.3) over it.
export function AgendaPage() {
	const t = useTranslations("agenda");
	const locale = useLocale() as AgendaLocale;
	const { tenant } = useParams<{ tenant: string }>();
	const client = useQueryClient();
	const layout = useLayout();
	const now = useNow();
	const { address, write } = useAgendaAddress(layout, now);
	const { view, date, appointmentId } = address;
	const narrow = layout === "narrow";
	const today = localDateOf(now);

	// Narrow screens show one day but the strip needs the whole week for its dots.
	const period = useAgendaPeriod(narrow ? "week" : view, date);
	const dates = useMemo(() => viewDates(view, date), [view, date]);

	const [dialog, setDialog] = useState<
		(NewAppointmentStart & { opening: number }) | null
	>(null);
	const openings = useRef(0);
	const [preview, setPreview] = useState<Preview | null>(null);
	const anchorRef = useRef<Element | null>(null);

	// 4.3 step 1: an address with an appointment shows the period of its date
	const opened = useQuery({
		queryKey: [...appointmentsKey(tenant), "one", appointmentId],
		queryFn: async () => {
			const result = await getAppointment(appointmentId ?? "");
			if (!result.ok) throw new Error(result.error);
			return result.appointment;
		},
		enabled: appointmentId !== null,
		retry: false,
		refetchOnWindowFocus: false,
	});
	const openedDate = opened.data ? localDateOf(opened.data.startsAt) : null;
	const followed = useRef<string | null>(null);
	useEffect(() => {
		if (appointmentId === null) followed.current = null;
		if (appointmentId === null || openedDate === null) return;
		if (followed.current === appointmentId) return;
		followed.current = appointmentId;
		if (!dates.includes(openedDate)) write({ date: openedDate }, "replace");
	}, [appointmentId, openedDate, dates, write]);

	// 4.3 step 5: an unknown appointment, or one of another tenant, leaves the
	// agenda on today
	const notFound = opened.error?.message === "appointment.not-found";
	const reset = useRef<string | null>(null);
	useEffect(() => {
		if (!notFound || appointmentId === null) return;
		if (reset.current === appointmentId) return;
		reset.current = appointmentId;
		if (date !== today) write({ date: today }, "replace");
	}, [notFound, appointmentId, date, today, write]);

	const dayItems = useMemo(
		() =>
			period.items.filter((item) =>
				clipToDay(date, item.startsAt, item.endsAt),
			),
		[period.items, date],
	);
	const stripDays = useMemo(() => weekDays(date), [date]);
	const withAppointments = useMemo(
		() =>
			new Set(
				stripDays.filter((day) =>
					period.items.some((item) =>
						clipToDay(day, item.startsAt, item.endsAt),
					),
				),
			),
		[stripDays, period.items],
	);

	const hrefFor = useCallback(
		(id: string) => {
			const next = new URLSearchParams({ view, date, appointment: id });
			return `?${next.toString()}`;
		},
		[view, date],
	);

	const openAppointment = useCallback(
		(id: string, anchor: HTMLElement) => {
			anchorRef.current = anchor;
			write({ appointmentId: id });
		},
		[write],
	);

	const closePopover = useCallback(() => {
		anchorRef.current = null;
		write({ appointmentId: null }, "replace");
	}, [write]);

	const popoverAnchor = useCallback(
		() =>
			(anchorRef.current?.isConnected ? anchorRef.current : null) ??
			document.querySelector(`[data-appointment-id="${appointmentId}"]`) ??
			document.querySelector('[data-testid="agenda-scroll"]'),
		[appointmentId],
	);

	// 4.2 step 1: the shown day; in the week view, today if it is in the week, else its Sunday
	const dialogDate = useCallback(() => {
		if (view === "day") return date;
		return dates.includes(today) ? today : (dates[0] ?? date);
	}, [view, date, dates, today]);

	const openDialog = (start?: NewAppointmentStart) => {
		openings.current += 1;
		setDialog({
			...(start ?? { date: dialogDate() }),
			opening: openings.current,
		});
	};

	function onCreated(appointment: AppointmentResponse) {
		setDialog(null);
		void client.invalidateQueries({ queryKey: appointmentsKey(tenant) });
		write({ date: localDateOf(appointment.startsAt) });
	}

	function step(direction: 1 | -1) {
		write({ date: addDays(date, direction * (view === "week" ? 7 : 1)) });
	}

	if (layout === null) return null;

	const settled = period.error ? "error" : "ready";
	const state = period.pending ? "loading" : settled;
	let card: AgendaCardKind | null = null;
	if (period.error) card = "error";
	else if (period.loaded && dayItems.length === 0 && view === "day") {
		card = "empty-day";
	} else if (period.loaded && view === "week" && period.items.length === 0) {
		card = "empty-week";
	}
	const heading =
		view === "week" ? weekHeading(date, locale) : dayHeading(date, locale);
	const popoverTitle =
		period.items.find((item) => item.id === appointmentId)?.service.name ??
		null;

	return (
		<div className="flex min-h-0 w-full flex-1 flex-col">
			<h1 className="sr-only">{t("title")}</h1>
			<AgendaHeader
				view={view}
				heading={heading}
				count={period.loaded ? dayItems.length : null}
				narrow={narrow}
				onToday={() => write({ date: today })}
				onPrevious={() => step(-1)}
				onNext={() => step(1)}
				onView={(next: AgendaView) => write({ view: next })}
				onNew={() => openDialog()}
			/>
			{narrow && (
				<WeekStrip
					days={stripDays}
					shown={date}
					today={today}
					withAppointments={withAppointments}
					onSelect={(day) => write({ date: day })}
				/>
			)}
			<TimeGrid
				dates={dates}
				today={today}
				now={now}
				items={period.items}
				state={state}
				card={card}
				periodKey={`${view}:${date}`}
				preview={preview}
				compact={narrow}
				loadingLabel={t("loading")}
				hrefFor={hrefFor}
				onOpen={openAppointment}
				onSlot={(slotDate, startMinutes) =>
					openDialog({ date: slotDate, startMinutes })
				}
				onRetry={period.refetch}
			/>
			{narrow && (
				<button
					type="button"
					aria-label={t("new")}
					onClick={() => openDialog()}
					className="fixed right-4 bottom-4 z-40 flex size-14 cursor-pointer items-center justify-center rounded-full bg-background-brand-bold text-text-inverse shadow-overlay hover:bg-background-brand-bold-hovered focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focused"
				>
					<PlusIcon aria-hidden="true" className="size-6" />
				</button>
			)}
			{/* keeps a closed dialog on the page until its exit ends; each opening
			    is a new form, also while the last one leaves */}
			<AnimatePresence>
				{dialog && (
					<NewAppointmentDialog
						key={dialog.opening}
						initial={dialog}
						onClose={() => setDialog(null)}
						onCreated={onCreated}
						onPreview={setPreview}
					/>
				)}
			</AnimatePresence>
			{appointmentId && (
				<AppointmentPopover
					id={appointmentId}
					title={popoverTitle}
					now={now}
					anchor={popoverAnchor}
					onClose={closePopover}
				/>
			)}
		</div>
	);
}
