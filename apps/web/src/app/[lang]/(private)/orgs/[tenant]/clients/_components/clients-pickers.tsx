"use client";

import { CLIENT_SORTS, type ClientSort } from "@planici/schemas";
import { useTranslations } from "next-intl";
import { Picker } from "@/components/ui/picker";
import { useClientTemplates } from "./use-client-templates";

const ALL_FORMS = "all";

const SORT_KEYS: Record<ClientSort, "nameAsc" | "nameDesc" | "updatedAt"> = {
	name: "nameAsc",
	"-name": "nameDesc",
	"-updatedAt": "updatedAt",
};

// Template filter, from two templates on, and sort of the wide list (SPEC-0018
// R2, R6). The templates are read on every screen, as the [Novo] menu reads
// them too.
export function ClientsPickers({
	formId,
	onFormId,
	sort,
	onSort,
}: Readonly<{
	formId: string | null;
	onFormId: (value: string | null) => void;
	sort: ClientSort;
	onSort: (value: ClientSort) => void;
}>) {
	const t = useTranslations("clients.list");
	const templates = useClientTemplates().data;

	return (
		<div className="ml-auto flex gap-3 pb-5">
			{templates && templates.length >= 2 && (
				<div className="w-52">
					<Picker
						label={t("filter.form")}
						value={formId ?? ALL_FORMS}
						options={[
							{ value: ALL_FORMS, label: t("filter.allForms") },
							...templates.map((form) => ({
								value: form.id,
								label:
									form.status === "archived"
										? t("filter.archivedForm", { name: form.name })
										: form.name,
							})),
						]}
						onChange={(value) => onFormId(value === ALL_FORMS ? null : value)}
					/>
				</div>
			)}
			<div className="w-52">
				<Picker
					label={t("sort.label")}
					value={sort}
					options={CLIENT_SORTS.map((value) => ({
						value,
						label: t(`sort.${SORT_KEYS[value]}`),
					}))}
					onChange={onSort}
				/>
			</div>
		</div>
	);
}
