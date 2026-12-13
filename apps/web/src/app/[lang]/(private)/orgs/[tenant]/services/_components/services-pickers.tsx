"use client";

import type { ServiceSort } from "@planici/schemas";
import { useTranslations } from "next-intl";
import { Picker } from "@/components/ui/picker";
import { useServiceTemplates } from "./use-service-templates";

const ALL_FORMS = "all";

// the sorts in the order they are offered (SPEC-0016 R2), with their copy keys
const SORTS = [
	{ value: "form", key: "form" },
	{ value: "name", key: "nameAsc" },
	{ value: "-name", key: "nameDesc" },
	{ value: "-updatedAt", key: "updatedAt" },
] as const satisfies readonly { value: ServiceSort; key: string }[];

// Template filter, from two templates on, and sort of the wide list. The
// templates are read on every screen, as the [Novo] menu reads them too.
export function ServicesPickers({
	formId,
	onFormId,
	sort,
	onSort,
}: Readonly<{
	formId: string | null;
	onFormId: (value: string | null) => void;
	sort: ServiceSort;
	onSort: (value: ServiceSort) => void;
}>) {
	const t = useTranslations("services.list");
	const templates = useServiceTemplates().data;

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
					options={SORTS.map(({ value, key }) => ({
						value,
						label: t(`sort.${key}`),
					}))}
					onChange={onSort}
				/>
			</div>
		</div>
	);
}
