"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";

export type PickerPage<T> =
	| { ok: true; items: T[]; nextCursor: string | null }
	| { ok: false; error: string };

export type PickerSource<T> = {
	items: T[];
	pending: boolean;
	error: boolean;
	hasMore: boolean;
	loadingMore: boolean;
	loadMore: () => void;
	retry: () => void;
};

export const pickerKey = (kind: string, tenant: string) => [
	"appointment-picker",
	kind,
	tenant,
];

// The pages of a picker's list (4.2 steps 2, 3): active rows only, `q` from two
// characters, one request at a time, none after a failure until the person retries.
export function usePickerList<T>(
	kind: "clients" | "services",
	fetchPage: (args: { q?: string; after?: string }) => Promise<PickerPage<T>>,
	q: string | undefined,
	enabled: boolean,
): PickerSource<T> {
	const { tenant } = useParams<{ tenant: string }>();

	const query = useInfiniteQuery({
		queryKey: [...pickerKey(kind, tenant), q ?? null],
		enabled,
		retry: false,
		refetchOnWindowFocus: false,
		gcTime: 0,
		initialPageParam: undefined as string | undefined,
		queryFn: async ({ pageParam }) => {
			const page = await fetchPage({ q, after: pageParam });
			if (!page.ok) throw new Error(page.error);
			return page;
		},
		getNextPageParam: (last) => last.nextCursor ?? undefined,
	});

	return {
		items: query.data?.pages.flatMap((page) => page.items) ?? [],
		pending: enabled && query.data === undefined && !query.isError,
		error: query.isError && query.data === undefined,
		hasMore: query.hasNextPage,
		loadingMore: query.isFetchingNextPage,
		loadMore: () => {
			if (
				query.hasNextPage &&
				!query.isFetchingNextPage &&
				!query.isFetchNextPageError
			)
				void query.fetchNextPage();
		},
		retry: () => void query.refetch(),
	};
}
