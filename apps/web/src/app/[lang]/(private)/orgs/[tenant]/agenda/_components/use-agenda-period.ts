"use client";

import type { AppointmentListItem } from "@planici/schemas";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { useMemo } from "react";
import { type AgendaView, periodRange } from "@/lib/agenda/period";
import { listAppointments } from "@/lib/api/appointments";

const PAGE_SIZE = 100;

export const byStart = (a: AppointmentListItem, b: AppointmentListItem) =>
	Date.parse(a.startsAt) - Date.parse(b.startsAt) || a.id.localeCompare(b.id);

// Every page of [from, to) (R12): one failed page fails the whole range (4.1 step 7).
export async function loadRange(
	from: string,
	to: string,
): Promise<AppointmentListItem[]> {
	const items = new Map<string, AppointmentListItem>();
	let after: string | undefined;
	do {
		const page = await listAppointments({ from, to, limit: PAGE_SIZE, after });
		if (!page.ok) throw new Error(page.error);
		for (const item of page.appointments) items.set(item.id, item);
		after = page.nextCursor ?? undefined;
	} while (after);
	return [...items.values()].sort(byStart);
}

export const appointmentsKey = (tenant: string) => ["appointments", tenant];

// The appointments of the shown period, loaded in full, one query key per period.
export function useAgendaPeriod(view: AgendaView, date: string) {
	const { tenant } = useParams<{ tenant: string }>();
	const { from, to } = useMemo(() => periodRange(view, date), [view, date]);

	const query = useQuery({
		queryKey: [...appointmentsKey(tenant), "period", from, to],
		queryFn: () => loadRange(from, to),
		retry: false,
		refetchOnWindowFocus: false,
	});

	return {
		from,
		to,
		items: query.data ?? [],
		loaded: query.isSuccess,
		pending: query.isPending,
		error: query.isError && query.data === undefined,
		refetch: () => void query.refetch(),
	};
}
