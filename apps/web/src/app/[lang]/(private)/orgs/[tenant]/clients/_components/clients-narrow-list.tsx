"use client";

import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { Button } from "@/components/ui/actions/button";
import { Alert } from "@/components/ui/feedback/alert";
import { Skeleton } from "@/components/ui/feedback/skeleton";
import { ListEnd } from "../../_components/list/list-end";
import { ListToolbar } from "../../_components/list/list-toolbar";
import { NewRecordMenu } from "../../_components/list/new-record-menu";
import { useReachEnd } from "../../_components/list/use-reach-end";
import { ClientCards } from "./client-cards";
import type { ClientsListState } from "./clients-list";
import { useClientList } from "./use-client-list";

const STATUSES = ["active", "inactive", "all"] as const;

// /clients under 48rem (SPEC-0006 §4.6): search, status, and cards under letter
// headings, in the API's default order. No template filter, no sort.
export function ClientsNarrowList({
	state,
}: Readonly<{ state: ClientsListState }>) {
	const t = useTranslations("clients");
	const { tenant } = useParams<{ tenant: string }>();
	const { search, status, setStatus } = state;

	const list = useClientList({
		layout: "narrow",
		q: search.q,
		status,
		formId: undefined,
		sort: undefined,
	});
	const lastRef = useReachEnd(list.loadNext);

	// back to the top on any change of the query, a new visit included (R8)
	// biome-ignore lint/correctness/useExhaustiveDependencies: the key is the trigger
	useEffect(() => {
		window.scrollTo({ top: 0 });
	}, [search.q, status]);

	const base = `/orgs/${tenant}/clients`;
	const hasRows = list.rows.length > 0;
	const ready = !list.pending && !list.error;
	let emptyText =
		list.empty === "filter" ? t("list.emptyFilter") : t("list.empty");
	if (search.q) emptyText = t("list.noResults", { q: search.q });

	return (
		<div className="flex w-full max-w-3xl flex-col gap-6 p-4 pb-24 md:p-6">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<h1 className="font-heading-md text-text-bold">{t("list.title")}</h1>
				<NewRecordMenu kind="client" appearance="floating" />
			</div>

			<ListToolbar
				namespace="clients"
				statuses={STATUSES}
				input={search.input}
				onInput={search.setInput}
				shortInput={search.shortInput}
				status={status}
				onStatus={setStatus}
			/>

			{list.pending && (
				<output
					aria-label={t("list.loading")}
					aria-busy="true"
					className="flex flex-col gap-3"
				>
					{[0, 1, 2, 3].map((row) => (
						<Skeleton key={row} className="h-12 w-full" />
					))}
				</output>
			)}

			{list.error && (
				<div className="flex flex-col items-start gap-3">
					<Alert>{t("list.error")}</Alert>
					<Button
						variant="subtle"
						text={t("form.retry")}
						className="w-auto"
						onPress={list.refetch}
					/>
				</div>
			)}

			{ready && !hasRows && (
				<p className="font-body-md text-text-secondary">{emptyText}</p>
			)}

			{ready && hasRows && (
				<div className="flex flex-col gap-1">
					<p className="font-body-sm text-text-secondary">
						{t("list.count", { count: list.total })}
					</p>
					<div className="flex flex-col gap-2 rounded-lg bg-surface-sunken p-2">
						<ClientCards rows={list.rows} base={base} lastRef={lastRef} />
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
				</div>
			)}
		</div>
	);
}
