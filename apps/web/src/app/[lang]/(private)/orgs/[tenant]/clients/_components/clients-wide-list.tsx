"use client";

import type { ClientSort } from "@planici/schemas";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Illustration } from "@/components/ui/illustration";
import { Skeleton } from "@/components/ui/skeleton";
import { StateMessage } from "@/components/ui/state-message";
import { useToast } from "@/components/ui/toast";
import { useWideScreen } from "@/hooks/use-media-query";
import { ListEnd } from "../../_components/list/list-end";
import type { Layout } from "../../_components/list/use-layout";
import { useReachEnd } from "../../_components/list/use-reach-end";
import { useRowSelection } from "../../_components/list/use-row-selection";
import { ClientDetailsCard } from "./client-details-card";
import { ClientRowMenu } from "./client-row-menu";
import type { ClientsListState } from "./clients-list";
import { ClientsPickers } from "./clients-pickers";
import { ClientsTable, ClientsTableSkeleton } from "./clients-table";
import { ClientsToolbar } from "./clients-toolbar";
import { NewClientMenu } from "./new-client-menu";
import { useClientActions } from "./use-client-actions";
import { useClientList } from "./use-client-list";

// the API's own default; the first request sends no sort (SPEC-0006 AC-0006-32)
const DEFAULT_SORT: ClientSort = "name";

// /clients from 48rem up (SPEC-0018): the table, sorted by name, with the
// selected client's card beside it from 64rem up (R9). `layout` is null until
// the screen's width is known.
export function ClientsWideList({
	layout,
	state,
}: Readonly<{ layout: Layout | null; state: ClientsListState }>) {
	const t = useTranslations("clients");
	const toast = useToast();
	const { tenant } = useParams<{ tenant: string }>();
	const { search, status, setStatus, formId, setFormId, sort, setSort } = state;
	const cardFits = useWideScreen();

	const list = useClientList({
		layout,
		q: search.q,
		status,
		formId: formId ?? undefined,
		sort: sort ?? undefined,
	});
	const lastRef = useReachEnd(list.loadNext);
	// every outcome reloads the list; a 409 has-history also says why (§4.3 step 6)
	const actions = useClientActions((event) => {
		if (event === "history") toast.show(t("delete.hasHistory"));
	});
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

	const hrefFor = (id: string) => `/orgs/${tenant}/clients/${id}`;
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
				{layout !== null && <NewClientMenu appearance="button" />}
			</div>

			{/* each control has the space below it, so wrapped lines have it too */}
			<div className="flex flex-wrap items-start gap-x-3">
				<ClientsToolbar
					input={search.input}
					onInput={search.setInput}
					shortInput={search.shortInput}
					status={status}
					onStatus={setStatus}
				/>
				{layout !== null && (
					<ClientsPickers
						formId={formId}
						onFormId={setFormId}
						sort={sort ?? DEFAULT_SORT}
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
					<ClientsTableSkeleton />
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
					illustration={<Illustration name="telescope" />}
					title={t("list.empty")}
					hint={t("list.emptyHint")}
					action={<NewClientMenu appearance="button" label={t("list.add")} />}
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
					<div className="flex items-start gap-6 @max-[60rem]:gap-4">
						<div className="min-w-0 flex-1">
							<ClientsTable
								rows={list.rows}
								cardOpen={selected !== null}
								selectedId={selected?.id}
								selectedNameRef={selectedNameRef}
								onSelect={cardFits ? select : undefined}
								hrefFor={hrefFor}
								menuFor={(row) => (
									<ClientRowMenu client={row} actions={actions} />
								)}
								lastRef={lastRef}
							/>
							<ListEnd
								namespace="clients"
								loaded={list.rows.length}
								total={list.total}
								announce={list.pageCount > 1}
								loading={list.isFetchingNextPage}
								failed={list.isFetchNextPageError}
								hasNext={list.hasNextPage}
								onRetry={list.retryNext}
							/>
						</div>
						{selected && (
							<div className="sticky top-6 max-h-[calc(100dvh-3rem)] shrink-0 overflow-y-auto">
								<ClientDetailsCard
									client={selected}
									href={hrefFor(selected.id)}
									editHref={`${hrefFor(selected.id)}/edit`}
									menu={<ClientRowMenu client={selected} actions={actions} />}
									onClose={close}
								/>
							</div>
						)}
					</div>
				</div>
			)}

			{actions.dialog}
		</div>
	);
}
