"use client";

import type { AppointmentListItem } from "@planici/schemas";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { appointmentsKey, byStart, loadRange } from "./use-agenda-period";

export type TimeRange = { startsAt: string; endsAt: string };

// R6: [start, end) overlaps when it starts before the other ends and ends after it starts.
export function earliestOverlap(
	items: readonly AppointmentListItem[],
	range: TimeRange,
): AppointmentListItem | null {
	const from = Date.parse(range.startsAt);
	const to = Date.parse(range.endsAt);
	return (
		[...items]
			.filter((a) => Date.parse(a.startsAt) < to && Date.parse(a.endsAt) > from)
			.sort(byStart)[0] ?? null
	);
}

// R18: while the dialog's date and times are a valid range, loads the tenant's
// appointments from its start to its end (the next day too, when it ends after
// midnight) and names the earliest-starting one in the way. If loading fails there
// is no overlap to show and the API decides.
export function useConflictCheck(range: TimeRange | null) {
	const { tenant } = useParams<{ tenant: string }>();
	const client = useQueryClient();
	const key = [
		...appointmentsKey(tenant),
		"conflict",
		range?.startsAt ?? null,
		range?.endsAt ?? null,
	];

	const query = useQuery({
		queryKey: key,
		queryFn: () => loadRange(range?.startsAt ?? "", range?.endsAt ?? ""),
		enabled: range !== null,
		retry: false,
		refetchOnWindowFocus: false,
	});

	const overlap =
		range && query.data ? earliestOverlap(query.data, range) : null;

	// 4.2 step 12: after a 409, read the range again and say what is in the way
	async function reload(): Promise<AppointmentListItem | null> {
		if (!range) return null;
		try {
			const items = await client.fetchQuery({
				queryKey: key,
				queryFn: () => loadRange(range.startsAt, range.endsAt),
				staleTime: 0,
			});
			return earliestOverlap(items, range);
		} catch {
			return null;
		}
	}

	return { overlap, reload };
}
