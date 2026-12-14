"use client";

import { useTranslations } from "next-intl";
import { Picker } from "@/components/ui/inputs/picker";

const ALL_FORMS = "all";

export type ListTemplate = {
	id: string;
	name: string;
	status: string;
};

// The Modelo and "Ordenar por" controls, above the list on its right, on wide
// screens (SPEC-0016 R2, R6; SPEC-0018 R2, R6).
// `templates` is read by the caller; `sortKeys` maps each sort
// to the key under `list.sort.*`.
export function ListPickers<S extends string>({
	namespace,
	templates,
	sorts,
	sortKeys,
	formId,
	onFormId,
	sort,
	onSort,
}: Readonly<{
	namespace: "clients" | "services";
	templates: readonly ListTemplate[] | undefined;
	sorts: readonly S[];
	sortKeys: Record<S, string>;
	formId: string | null;
	onFormId: (value: string | null) => void;
	sort: S;
	onSort: (value: S) => void;
}>) {
	const t = useTranslations(namespace);

	const formOptions = [
		{ value: ALL_FORMS, label: t("list.filter.allForms") },
		...(templates ?? []).map((form) => ({
			value: form.id,
			label:
				form.status === "archived"
					? t("list.filter.archivedForm", { name: form.name })
					: form.name,
		})),
	];
	const sortOptions = sorts.map((value) => ({
		value,
		label: t(`list.sort.${sortKeys[value] as string}`),
	}));

	return (
		<div className="ml-auto flex gap-3 pb-5">
			{templates && templates.length >= 2 && (
				<div className="w-52">
					<Picker
						label={t("list.filter.form")}
						value={formId ?? ALL_FORMS}
						options={formOptions}
						onChange={(value) => onFormId(value === ALL_FORMS ? null : value)}
					/>
				</div>
			)}
			<div className="w-52">
				<Picker
					label={t("list.sort.label")}
					value={sort}
					options={sortOptions}
					onChange={onSort}
				/>
			</div>
		</div>
	);
}
