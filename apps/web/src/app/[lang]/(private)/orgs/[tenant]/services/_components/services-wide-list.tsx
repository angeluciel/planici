"use client";

import type { ServiceSort, ServiceStatusFilter } from "@planici/schemas";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Illustration } from "@/components/ui/illustration";
import { Skeleton } from "@/components/ui/skeleton";
import { StateMessage } from "@/components/ui/state-message";
import { useWideScreen } from "@/hooks/use-media-query";
import { ListEnd } from "../../_components/list/list-end";
import type { Layout } from "../../_components/list/use-layout";
import { useReachEnd } from "../../_components/list/use-reach-end";
import { useRowSelection } from "../../_components/list/use-row-selection";
import { NewServiceMenu } from "./new-service-menu";
import { ServiceDetailsCard } from "./service-details-card";
import { ServiceRowMenu } from "./service-row-menu";
import { ServicesPickers } from "./services-pickers";
import { ServicesTable, ServicesTableSkeleton } from "./services-table";
import { ServicesToolbar } from "./services-toolbar";
import { useServiceActions } from "./use-service-actions";
import { useServiceList } from "./use-service-list";
import { useServiceSearch } from "./use-service-search";

// /services from 48rem up (SPEC-0016): the table, sorted by template, with the
// selected service's card beside it from 64rem up (R9). `layout` is null until
// the screen's width is known.
export function ServicesWideList({
	layout,
}: Readonly<{ layout: Layout | null }>) {
	const t = useTranslations("services");
	const { tenant } = useParams<{ tenant: string }>();
	const search = useServiceSearch();
	const [status, setStatus] = useState<ServiceStatusFilter>("active");
	const [formId, setFormId] = useState<string | null>(null);
	const [sort, setSort] = useState<ServiceSort>("form");
	const cardFits = useWideScreen();

	const list = useServiceList({
		layout,
		q: search.q,
		status,
		formId: formId ?? undefined,
		sort,
	});
	const lastRef = useReachEnd(list.loadNext);
	const actions = useServiceActions();
	const { selected, select, close, selectedNameRef } = useRowSelection(
		list.rows,
		JSON.stringify([search.q, status, formId, sort, cardFits]),
	);

	// back to the top on any change of the query, a new visit included (R11)
	// biome-ignore lint/correctness/useExhaustiveDependencies: the key is the trigger
	useEffect(() => {
		if (layout === null) return;
		window.scrollTo({ top: 0 });
	}, [layout, search.q, status, formId, sort]);

	const hrefFor = (id: string) => `/orgs/${tenant}/services/${id}`;
	const groupCounts =
		sort === "form"
			? new Map(list.formCounts?.map((entry) => [entry.formId, entry.count]))
			: undefined;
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
				{layout !== null && <NewServiceMenu appearance="button" />}
			</div>

			{/* each control has the space below it, so wrapped lines have it too */}
			<div className="flex flex-wrap items-start gap-x-3">
				<ServicesToolbar
					input={search.input}
					onInput={search.setInput}
					shortInput={search.shortInput}
					status={status}
					onStatus={setStatus}
				/>
				{layout !== null && (
					<ServicesPickers
						formId={formId}
						onFormId={setFormId}
						sort={sort}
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
					<ServicesTableSkeleton />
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
					illustration={<Illustration name="rocket" />}
					title={t("list.empty")}
					hint={t("list.emptyHint")}
					action={<NewServiceMenu appearance="button" label={t("list.add")} />}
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
							<ServicesTable
								rows={list.rows}
								groupCounts={groupCounts}
								selectedId={selected?.id}
								selectedNameRef={selectedNameRef}
								onSelect={cardFits ? select : undefined}
								hrefFor={hrefFor}
								menuFor={(row) => (
									<ServiceRowMenu service={row} actions={actions} />
								)}
								lastRef={lastRef}
							/>
							<ListEnd
								namespace="services"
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
								<ServiceDetailsCard
									service={selected}
									href={hrefFor(selected.id)}
									editHref={`${hrefFor(selected.id)}/edit`}
									menu={<ServiceRowMenu service={selected} actions={actions} />}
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
