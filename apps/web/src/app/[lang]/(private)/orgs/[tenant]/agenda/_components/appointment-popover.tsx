"use client";

import { useQuery } from "@tanstack/react-query";
import {
	CalendarIcon,
	ClockIcon,
	FileTextIcon,
	type LucideIcon,
	UserRoundIcon,
} from "lucide-react";
import { useParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/actions/button";
import { Skeleton } from "@/components/ui/feedback/skeleton";
import { type AgendaLocale, popoverDate } from "@/lib/agenda/headings";
import { useTimeFormat } from "@/lib/agenda/time-format";
import { getAppointment } from "@/lib/api/appointments";
import { AgendaPopover } from "./agenda-overlays";
import { appointmentsKey } from "./use-agenda-period";

const NOT_FOUND = "appointment.not-found";

const BADGE = "rounded-sm border px-2 py-1 font-body-caption";

function Row({
	icon: Icon,
	name,
	children,
}: Readonly<{ icon: LucideIcon; name: string; children: ReactNode }>) {
	return (
		<div className="flex items-start gap-2">
			<Icon
				aria-hidden="true"
				className="mt-0.5 size-4 shrink-0 text-icon-subtle"
			/>
			<span className="sr-only">{name}: </span>
			<div className="flex min-w-0 flex-wrap items-center gap-2 font-body-sm text-text-primary">
				{children}
			</div>
		</div>
	);
}

// The details popover (SPEC-0014 4.3). It reads the appointment, because the list does
// not carry notes (R17). There is no Editar or Cancelar in this slice (§2).
export function AppointmentPopover({
	id,
	title,
	now,
	anchor,
	onClose,
}: Readonly<{
	id: string;
	// the service named by the list, while the appointment is read
	title: string | null;
	now: Date;
	anchor: () => Element | null;
	onClose: () => void;
}>) {
	const t = useTranslations("appointments");
	const tAgenda = useTranslations("agenda");
	const tCommon = useTranslations("common");
	const tClients = useTranslations("clients.list");
	const tServices = useTranslations("services.list");
	const tValidation = useTranslations("validation");
	const locale = useLocale() as AgendaLocale;
	const time = useTimeFormat();
	const { tenant } = useParams<{ tenant: string }>();

	const query = useQuery({
		queryKey: [...appointmentsKey(tenant), "one", id],
		queryFn: async () => {
			const result = await getAppointment(id);
			if (!result.ok) throw new Error(result.error);
			return result.appointment;
		},
		retry: false,
		refetchOnWindowFocus: false,
	});
	const appointment = query.data;

	let body: ReactNode;
	if (appointment) {
		const status = appointment.status;
		const known = status === "scheduled" || status === "confirmed";
		body = (
			<div className="flex flex-col gap-2 px-2 pt-1 pb-2">
				<div className="flex flex-wrap items-center gap-2">
					<span
						className={`${BADGE} ${
							status === "confirmed"
								? "border-border-success bg-background-status-success-subtler text-text-status-success-bolder"
								: "border-border bg-background-status-information-subtler text-text-status-information-bolder"
						}`}
					>
						{known ? t(`status.${status}`) : status}
					</span>
					{appointment.service.status === "inactive" && (
						<span
							className={`${BADGE} border-border-danger text-text-status-danger-bolder`}
						>
							{tServices("inactiveBadge")}
						</span>
					)}
				</div>
				<Row icon={CalendarIcon} name={t("view.date")}>
					{popoverDate(appointment.startsAt, locale, now)}
				</Row>
				<Row icon={ClockIcon} name={t("view.time")}>
					{time.range(appointment.startsAt, appointment.endsAt)}
				</Row>
				<Row icon={UserRoundIcon} name={t("view.client")}>
					<span>{appointment.client.name}</span>
					{appointment.client.status === "inactive" && (
						<span
							className={`${BADGE} border-border-danger text-text-status-danger-bolder`}
						>
							{tClients("inactiveBadge")}
						</span>
					)}
				</Row>
				{appointment.notes && (
					<Row icon={FileTextIcon} name={t("view.notes")}>
						<span className="whitespace-pre-wrap break-words">
							{appointment.notes}
						</span>
					</Row>
				)}
			</div>
		);
	} else if (query.isError) {
		body =
			query.error.message === NOT_FOUND ? (
				<p role="alert" className="px-2 pb-2 font-body-sm text-text-primary">
					{tValidation("appointment.not-found")}
				</p>
			) : (
				<div role="alert" className="flex flex-col items-start gap-2 px-2 pb-2">
					<p className="font-body-sm text-text-primary">{t("view.error")}</p>
					<Button
						variant="secondary"
						text={tAgenda("retry")}
						onPress={() => void query.refetch()}
						className="w-auto"
					/>
				</div>
			);
	} else {
		body = (
			<div className="flex flex-col gap-2 px-2 pt-1 pb-2">
				<p aria-live="polite" className="sr-only">
					{t("view.loading")}
				</p>
				<Skeleton className="h-5 w-24" />
				<Skeleton className="h-4 w-40" />
				<Skeleton className="h-4 w-32" />
				<Skeleton className="h-4 w-36" />
			</div>
		);
	}

	return (
		<AgendaPopover
			onClose={onClose}
			anchor={anchor}
			title={appointment?.service.name ?? title ?? tAgenda("title")}
			closeLabel={tCommon("close")}
		>
			{body}
		</AgendaPopover>
	);
}
