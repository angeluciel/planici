"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/actions/button";

export type AgendaCardKind = "empty-day" | "empty-week" | "error";

const TITLE = {
	"empty-day": "empty.day",
	"empty-week": "empty.week",
	error: "error",
} as const satisfies Record<AgendaCardKind, string>;

// The card in the middle of the grid: the period has no appointment, or loading it
// failed (4.1 step 7). Only the card takes the pointer; the grid under it stays usable.
export function AgendaStateCard({
	kind,
	onRetry,
}: Readonly<{ kind: AgendaCardKind; onRetry: () => void }>) {
	const t = useTranslations("agenda");
	const error = kind === "error";

	return (
		<div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center p-4">
			<section
				role={error ? "alert" : undefined}
				className="pointer-events-auto flex max-w-80 flex-col items-center gap-3 rounded-lg border border-border bg-surface-overlay px-6 py-5 text-center shadow-overlay"
			>
				<h2 className="font-heading-xs text-text-bold">{t(TITLE[kind])}</h2>
				{error ? (
					<Button
						variant="secondary"
						text={t("retry")}
						onPress={onRetry}
						className="w-auto"
					/>
				) : (
					<p className="font-body-sm text-text-secondary">{t("empty.hint")}</p>
				)}
			</section>
		</div>
	);
}
