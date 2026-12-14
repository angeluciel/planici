"use client";

import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { placement } from "./agenda-metrics";

// The block the dialog draws where the new appointment would go (4.2 step 7): not a
// link and out of the tab order; in the error style while its time is taken (step 8).
export function PreviewBlock({
	startMinutes,
	endMinutes,
	range,
	taken,
}: Readonly<{
	startMinutes: number;
	endMinutes: number;
	range: string;
	taken: boolean;
}>) {
	const t = useTranslations("agenda");

	return (
		<div
			data-testid="agenda-preview"
			style={placement(startMinutes, endMinutes)}
			className={cn(
				"pointer-events-none absolute inset-x-0.5 z-10 flex flex-col overflow-hidden rounded-sm border-2 border-dashed px-2 py-0.5",
				taken
					? "border-border-danger bg-background-status-danger-subtler text-text-status-danger-bolder"
					: "border-border-brand-selected bg-background-brand-subtlest text-text-brand",
			)}
		>
			<span className="truncate font-body-sm font-medium">{t("new")}</span>
			<span className="truncate font-body-xs">{range}</span>
		</div>
	);
}
