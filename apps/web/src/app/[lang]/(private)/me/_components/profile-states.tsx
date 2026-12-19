"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/actions/button";
import { Skeleton } from "@/components/ui/feedback/skeleton";

// Heard by screen readers while the profile loads (SPEC-0011 §4.1 step 3).
export function LoadingNote() {
	const t = useTranslations("profile");
	return <output className="sr-only">{t("loading")}</output>;
}

// The profile could not be loaded and the session is not the cause.
export function LoadError({ onRetry }: Readonly<{ onRetry: () => void }>) {
	const t = useTranslations("profile");
	return (
		<div role="alert" className="flex flex-col items-start gap-3 px-3">
			<p className="font-body-md text-text-status-danger">{t("error")}</p>
			<Button
				variant="secondary"
				text={t("retry")}
				onPress={onRetry}
				className="w-auto"
			/>
		</div>
	);
}

// A row's placeholder on a page whose rows are links or choices.
export function RowPlaceholder() {
	return (
		<Skeleton
			data-testid="profile-placeholder"
			className="mx-3 h-12 max-w-full"
		/>
	);
}
