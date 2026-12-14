"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";
import {
	type AgendaView,
	isCalendarDate,
	todayDate,
} from "@/lib/agenda/period";
import type { Layout } from "../../_components/list/use-layout";

export type AgendaAddress = {
	view: AgendaView;
	date: string;
	appointmentId: string | null;
};

export type AddressChange = {
	view?: AgendaView;
	date?: string;
	// null removes `appointment`
	appointmentId?: string | null;
};

// The agenda's view, date and open appointment live in the address (4.1 step 2,
// 4.3 step 1). A missing or unreadable view or date falls back, without an error;
// narrow screens have only the day view (R11).
export function useAgendaAddress(layout: Layout | null, now: Date) {
	const params = useSearchParams();
	const rawView = params.get("view");
	const rawDate = params.get("date");
	const rawAppointment = params.get("appointment");

	const address = useMemo<AgendaAddress>(() => {
		const wideView: AgendaView = rawView === "day" ? "day" : "week";
		return {
			view: layout === "narrow" ? "day" : wideView,
			date: isCalendarDate(rawDate) ? (rawDate as string) : todayDate(now),
			appointmentId: rawAppointment ? rawAppointment : null,
		};
	}, [layout, rawView, rawDate, rawAppointment, now]);

	const write = useCallback(
		(change: AddressChange, mode: "push" | "replace" = "push") => {
			const next = new URLSearchParams(params.toString());
			next.set("view", change.view ?? address.view);
			next.set("date", change.date ?? address.date);
			const appointmentId =
				change.appointmentId === undefined
					? address.appointmentId
					: change.appointmentId;
			if (appointmentId) next.set("appointment", appointmentId);
			else next.delete("appointment");
			const url = `?${next.toString()}`;
			if (mode === "push") window.history.pushState(null, "", url);
			else window.history.replaceState(null, "", url);
		},
		[address, params],
	);

	return { address, write };
}
