"use client";

import type { ClientStatusFilter, ServiceStatusFilter } from "@planici/schemas";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import {
	type ComponentProps,
	type ReactNode,
	type Ref,
	useEffect,
} from "react";
import { Button } from "@/components/ui/actions/button";
import { Illustration } from "@/components/ui/display/illustration";
import { Skeleton } from "@/components/ui/feedback/skeleton";
import { StateMessage } from "@/components/ui/feedback/state-message";
import { useWideScreen } from "@/hooks/use-media-query";
import { ListEnd } from "./list-end";
import { ListPickers } from "./list-pickers";
import { NewRecordMenu } from "./new-record-menu";
import type { Layout } from "./use-layout";
import type { useListQuery } from "./use-list-query";
import type { useListSearch } from "./use-list-search";
import { useReachEnd } from "./use-reach-end";
import { useRowSelection } from "./use-row-selection";
import { useTemplates } from "./use-templates";
import { WideListToolbar } from "./wide-list-toolbar";

type StatusFilter = ClientStatusFilter & ServiceStatusFilter;

const SECTION = { client: "clients", service: "services" } as const;

// What the list shows; the caller owns it, so a change of width can keep it.
export type WideListState<S extends string> = {
	search: ReturnType<typeof useListSearch>;
	status: StatusFilter;
	setStatus: (value: StatusFilter) => void;
	formId: string | null;
	setFormId: (value: string | null) => void;
	// null: the API's own default, which the first request does not send
	sort: S | null;
	setSort: (value: S) => void;
};

// What the caller's table gets; it adds its own extras.
export type WideListTableProps<Row> = {
	rows: readonly Row[];
	cardOpen: boolean;
	selectedId: string | undefined;
	selectedNameRef: Ref<HTMLButtonElement>;
	onSelect: ((id: string) => void) | undefined;
	hrefFor: (id: string) => string;
	menuFor: (row: Row) => ReactNode;
	lastRef: (element: HTMLElement | null) => void;
};

export type WideListCardProps = {
	href: string;
	editHref: string;
	menu: ReactNode;
	onClose: () => void;
};

// The wide lists of /clients (SPEC-0018) and /services (SPEC-0016): the table,
// with the selected record's card beside it from 64rem up (R9). `layout` is
// null until the screen's width is known. The caller brings the query, the
// table, the row menu and the card, which differ by kind.
export function WideList<Row extends { id: string }, S extends string>({
	kind,
	layout,
	state,
	list,
	sorts,
	sortKeys,
	defaultSort,
	emptyIllustration,
	tableSkeleton,
	table,
	menuFor,
	card,
	dialog,
}: Readonly<{
	kind: "client" | "service";
	layout: Layout | null;
	state: WideListState<S>;
	list: ReturnType<typeof useListQuery<Row, string, S>>;
	sorts: readonly S[];
	sortKeys: Record<S, string>;
	defaultSort: S;
	emptyIllustration: ComponentProps<typeof Illustration>["name"];
	tableSkeleton: ReactNode;
	table: (props: WideListTableProps<Row>) => ReactNode;
	menuFor: (row: Row) => ReactNode;
	card: (row: Row, props: WideListCardProps) => ReactNode;
	dialog: ReactNode;
}>) {
	const section = SECTION[kind];
	const t = useTranslations(section);
	const { tenant } = useParams<{ tenant: string }>();
	const { search, status, setStatus, formId, setFormId, sort, setSort } = state;
	const cardFits = useWideScreen();
	const templates = useTemplates(kind).data;
	const reducedMotion = useReducedMotion();
	// The card's column opens from nothing, so the table beside it narrows along.
	// The width has no bounce, which would shake the table's text; the card has.
	// With reduced motion the card only fades.
	const cardHidden = {
		width: 0,
		opacity: 0,
		scale: reducedMotion ? 1 : 0.96,
	};
	const cardTransition = reducedMotion
		? { duration: 0.1, width: { duration: 0 } }
		: {
				type: "spring" as const,
				visualDuration: 0.2,
				bounce: 0.15,
				width: {
					type: "spring" as const,
					visualDuration: 0.18,
					bounce: 0,
				},
			};

	const lastRef = useReachEnd(list.loadNext);
	const { selected, select, close, selectedNameRef } = useRowSelection(
		list.rows,
		JSON.stringify([search.q, status, formId, sort, cardFits]),
	);

	// back to the top on any change of the query, a new visit included (R8)
	// biome-ignore lint/correctness/useExhaustiveDependencies: the key is the trigger
	useEffect(() => {
		if (layout === null) return;
		window.scrollTo({ top: 0 });
	}, [layout, search.q, status, formId, sort]);

	const hrefFor = (id: string) => `/orgs/${tenant}/${section}/${id}`;
	const ready = !list.pending && !list.error;
	const hasRows = list.rows.length > 0;

	return (
		<div className="flex w-full flex-col p-4 md:p-6 xl:p-8">
			<div className="mb-5 flex flex-wrap items-center justify-between gap-3">
				<div className="flex flex-wrap items-baseline gap-x-3">
					<h1 className="font-heading-md text-text-bold">{t("list.title")}</h1>
					{ready && hasRows && (
						<p className="font-body-sm text-text-secondary">
							{t("list.count", { count: list.total })}
						</p>
					)}
				</div>
				{layout !== null && <NewRecordMenu kind={kind} appearance="button" />}
			</div>

			{/* each control has the space below it, so wrapped lines have it too */}
			<div className="flex flex-wrap items-start gap-x-3">
				<WideListToolbar
					namespace={section}
					input={search.input}
					onInput={search.setInput}
					shortInput={search.shortInput}
					status={status}
					onStatus={setStatus}
				/>
				{layout !== null && (
					<ListPickers
						namespace={section}
						templates={templates}
						sorts={sorts}
						sortKeys={sortKeys}
						formId={formId}
						onFormId={setFormId}
						sort={sort ?? defaultSort}
						onSort={setSort}
					/>
				)}
			</div>

			{list.pending &&
				(layout === null ? (
					<output
						aria-label={t("list.loading")}
						aria-busy="true"
						className="flex flex-col gap-3"
					>
						{[0, 1, 2, 3].map((row) => (
							<Skeleton key={row} className="h-12 w-full" />
						))}
					</output>
				) : (
					tableSkeleton
				))}

			{list.error && (
				<StateMessage
					alert
					illustration={<Illustration name="rocket-crash" />}
					title={t("list.error")}
					hint={t("list.errorHint")}
					action={
						<Button
							variant="primary"
							text={t("form.retry")}
							className="w-auto"
							onPress={list.refetch}
						/>
					}
				/>
			)}

			{ready && !hasRows && !search.q && list.empty !== "filter" && (
				<StateMessage
					illustration={<Illustration name={emptyIllustration} />}
					title={t("list.empty")}
					hint={t("list.emptyHint")}
					action={
						<NewRecordMenu
							kind={kind}
							appearance="button"
							label={t("list.add")}
						/>
					}
				/>
			)}

			{ready && !hasRows && (search.q || list.empty === "filter") && (
				<p className="font-body-md text-text-secondary">
					{search.q
						? t("list.noResults", { q: search.q })
						: t("list.emptyFilter")}
				</p>
			)}

			{ready && hasRows && (
				<div className="@container">
					<div className="flex items-start">
						<div className="min-w-0 flex-1">
							{table({
								rows: list.rows,
								cardOpen: selected !== null,
								selectedId: selected?.id,
								selectedNameRef,
								onSelect: cardFits ? select : undefined,
								hrefFor,
								menuFor,
								lastRef,
							})}
							<ListEnd
								namespace={section}
								loaded={list.rows.length}
								total={list.total}
								announce={list.pageCount > 1}
								loading={list.isFetchingNextPage}
								failed={list.isFetchNextPageError}
								hasNext={list.hasNextPage}
								onRetry={list.retryNext}
							/>
						</div>
						{/* stays mounted from row to row: only opening and closing move */}
						<AnimatePresence>
							{selected && (
								<motion.div
									className="sticky top-6 shrink-0 overflow-hidden"
									initial={cardHidden}
									animate={{ width: "auto", opacity: 1, scale: 1 }}
									exit={cardHidden}
									transition={cardTransition}
								>
									{/* the space from the table is inside, so it opens too */}
									<div className="max-h-[calc(100dvh-3rem)] overflow-y-auto pl-6 @max-[60rem]:pl-4">
										{card(selected, {
											href: hrefFor(selected.id),
											editHref: `${hrefFor(selected.id)}/edit`,
											menu: menuFor(selected),
											onClose: close,
										})}
									</div>
								</motion.div>
							)}
						</AnimatePresence>
					</div>
				</div>
			)}

			{dialog}
		</div>
	);
}
