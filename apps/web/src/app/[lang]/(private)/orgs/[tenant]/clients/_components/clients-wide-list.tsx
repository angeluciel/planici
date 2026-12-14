"use client";

import { CLIENT_SORTS, type ClientSort } from "@planici/schemas";
import { useTranslations } from "next-intl";
import { useToast } from "@/components/ui/feedback/toast";
import { DetailsCard } from "../../_components/list/details-card";
import type { Layout } from "../../_components/list/use-layout";
import { WideList } from "../../_components/list/wide-list";
import { ClientRowMenu } from "./client-row-menu";
import type { ClientsListState } from "./clients-list";
import { ClientsTable, ClientsTableSkeleton } from "./clients-table";
import { useClientActions } from "./use-client-actions";
import { useClientList } from "./use-client-list";

const SORT_KEYS: Record<ClientSort, "nameAsc" | "nameDesc" | "updatedAt"> = {
	name: "nameAsc",
	"-name": "nameDesc",
	"-updatedAt": "updatedAt",
};

// /clients from 48rem up (SPEC-0018), sorted by name; the API's own default,
// so the first request sends no sort (SPEC-0006 AC-0006-32).
export function ClientsWideList({
	layout,
	state,
}: Readonly<{ layout: Layout | null; state: ClientsListState }>) {
	const t = useTranslations("clients");
	const toast = useToast();
	const { search, status, formId, sort } = state;

	const list = useClientList({
		layout,
		q: search.q,
		status,
		formId: formId ?? undefined,
		sort: sort ?? undefined,
	});
	// every outcome reloads the list; a 409 has-history also says why (§4.3 step 6)
	const actions = useClientActions((event) => {
		if (event === "history") toast.show(t("delete.hasHistory"));
	});

	return (
		<WideList
			kind="client"
			layout={layout}
			state={state}
			list={list}
			sorts={CLIENT_SORTS}
			sortKeys={SORT_KEYS}
			defaultSort="name"
			emptyIllustration="telescope"
			tableSkeleton={<ClientsTableSkeleton />}
			table={(props) => <ClientsTable {...props} />}
			menuFor={(row) => <ClientRowMenu client={row} actions={actions} />}
			card={(row, props) => (
				<DetailsCard namespace="clients" record={row} {...props} />
			)}
			dialog={actions.dialog}
		/>
	);
}
