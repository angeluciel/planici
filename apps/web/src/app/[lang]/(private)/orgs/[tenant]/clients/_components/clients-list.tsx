"use client";

import type { ClientSort, ClientStatusFilter } from "@planici/schemas";
import { useState } from "react";
import { useLayout } from "../../_components/list/use-layout";
import { useListSearch } from "../../_components/list/use-list-search";
import { ClientsNarrowList } from "./clients-narrow-list";
import { ClientsWideList } from "./clients-wide-list";

export type ClientsListState = {
	search: ReturnType<typeof useListSearch>;
	status: ClientStatusFilter;
	setStatus: (value: ClientStatusFilter) => void;
	formId: string | null;
	setFormId: (value: string | null) => void;
	sort: ClientSort | null;
	setSort: (value: ClientSort) => void;
};

// /clients (SPEC-0006): a table and a details card on wide screens
// (SPEC-0018), cards under letter headings on narrow ones (SPEC-0006 §4.6). No
// layout is known until the client has mounted. The query lives here, so a
// change of width keeps search and status, and widening restores the template
// and the sort that narrow screens do not send (SPEC-0006 §4.6 step 6).
export function ClientsList() {
	const layout = useLayout();
	const search = useListSearch("client");
	const [status, setStatus] = useState<ClientStatusFilter>("active");
	const [formId, setFormId] = useState<string | null>(null);
	const [sort, setSort] = useState<ClientSort | null>(null);
	const state: ClientsListState = {
		search,
		status,
		setStatus,
		formId,
		setFormId,
		sort,
		setSort,
	};

	if (layout === "narrow") return <ClientsNarrowList state={state} />;
	return <ClientsWideList layout={layout} state={state} />;
}
