"use client";

import type { ServiceSort } from "@planici/schemas";
import { useState } from "react";
import { DetailsCard } from "../../_components/list/details-card";
import type { Layout } from "../../_components/list/use-layout";
import { useListSearch } from "../../_components/list/use-list-search";
import { WideList, type WideListState } from "../../_components/list/wide-list";
import { ServiceRowMenu } from "./service-row-menu";
import { ServicesTable, ServicesTableSkeleton } from "./services-table";
import { useServiceActions } from "./use-service-actions";
import { useServiceList } from "./use-service-list";

const SORTS = [
	"form",
	"name",
	"-name",
	"-updatedAt",
] as const satisfies readonly ServiceSort[];
const SORT_KEYS: Record<
	ServiceSort,
	"form" | "nameAsc" | "nameDesc" | "updatedAt"
> = {
	form: "form",
	name: "nameAsc",
	"-name": "nameDesc",
	"-updatedAt": "updatedAt",
};

// /services from 48rem up (SPEC-0016), sorted by template; the table groups
// rows under each template with its count in the whole list.
export function ServicesWideList({
	layout,
}: Readonly<{ layout: Layout | null }>) {
	const search = useListSearch("service");
	const [status, setStatus] =
		useState<WideListState<ServiceSort>["status"]>("active");
	const [formId, setFormId] = useState<string | null>(null);
	const [sort, setSort] = useState<ServiceSort>("form");

	const list = useServiceList({
		layout,
		q: search.q,
		status,
		formId: formId ?? undefined,
		sort,
	});
	const actions = useServiceActions();
	const groupCounts =
		sort === "form"
			? new Map(list.formCounts?.map((entry) => [entry.formId, entry.count]))
			: undefined;

	return (
		<WideList
			kind="service"
			layout={layout}
			state={{ search, status, setStatus, formId, setFormId, sort, setSort }}
			list={list}
			sorts={SORTS}
			sortKeys={SORT_KEYS}
			defaultSort="form"
			emptyIllustration="rocket"
			tableSkeleton={<ServicesTableSkeleton />}
			table={({ cardOpen: _, ...props }) => (
				<ServicesTable {...props} groupCounts={groupCounts} />
			)}
			menuFor={(row) => <ServiceRowMenu service={row} actions={actions} />}
			card={(row, props) => (
				<DetailsCard namespace="services" record={row} {...props} />
			)}
			dialog={actions.dialog}
		/>
	);
}
