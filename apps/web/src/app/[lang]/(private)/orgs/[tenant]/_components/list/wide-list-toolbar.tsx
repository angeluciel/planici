"use client";

import type { ClientStatusFilter, ServiceStatusFilter } from "@planici/schemas";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { SearchField } from "@/components/ui/inputs/search-field";
import { SegmentedControl } from "@/components/ui/inputs/segmented-control";
import { cn } from "@/lib/utils";

type StatusFilter = ClientStatusFilter & ServiceStatusFilter;

const STATUSES = [
	"active",
	"inactive",
	"all",
] as const satisfies readonly StatusFilter[];
const HINT_DELAY_MS = 300;

// Search and status of the wide lists (SPEC-0016 R6, SPEC-0018 R6).
export function WideListToolbar({
	namespace,
	input,
	onInput,
	shortInput,
	status,
	onStatus,
}: Readonly<{
	namespace: "clients" | "services";
	input: string;
	onInput: (value: string) => void;
	shortInput: boolean;
	status: StatusFilter;
	onStatus: (value: StatusFilter) => void;
}>) {
	const t = useTranslations(`${namespace}.list`);
	const [showHint, setShowHint] = useState(false);

	useEffect(() => {
		if (!shortInput) {
			setShowHint(false);
			return;
		}
		const timer = setTimeout(() => setShowHint(true), HINT_DELAY_MS);
		return () => clearTimeout(timer);
	}, [shortInput]);

	return (
		<>
			<div className="min-w-64 flex-1">
				<SearchField label={t("search")} value={input} onChange={onInput} />
				<p
					className={cn(
						"min-h-5 px-2 pt-0.5 font-body-caption text-text-secondary",
						!(shortInput && showHint) && "invisible",
					)}
				>
					{t("searchHint")}
				</p>
			</div>
			<div className="pb-5">
				<SegmentedControl
					label={t("filter.status")}
					options={STATUSES.map((value) => ({
						value,
						label: t(`status.${value}`),
					}))}
					value={status}
					onChange={onStatus}
				/>
			</div>
		</>
	);
}
