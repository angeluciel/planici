"use client";

import { useTranslations } from "next-intl";
import type { ComponentProps, ReactNode } from "react";
import { Button } from "@/components/ui/actions/button";
import { Alert } from "@/components/ui/feedback/alert";
import { FieldRowsSkeleton } from "./field-rows/field-row";
import { RecordHeader } from "./record-header";

// The frame of a record's new, details and edit pages (SPEC-0017): the header
// across the page, then the content. It must grow with its content, with no
// fixed height: the header sticks only while its parent is on screen. The
// scroll margin keeps a focused input from stopping under the header.
export function RecordPage({
	children,
	...header
}: Readonly<ComponentProps<typeof RecordHeader> & { children: ReactNode }>) {
	return (
		<div className="flex w-full flex-col">
			<RecordHeader {...header} />
			<div className="mx-auto flex w-full max-w-184 flex-col gap-4 px-2 py-4 **:scroll-mt-28 md:py-6 md:**:scroll-mt-20">
				{children}
			</div>
		</div>
	);
}

// With no record to show, the header has only the way back (§8).
type StateProps = Readonly<{ entity: string; back: string }>;

export function RecordPageLoading({
	label,
	...page
}: StateProps & Readonly<{ label: string }>) {
	return (
		<RecordPage {...page}>
			<FieldRowsSkeleton label={label} />
		</RecordPage>
	);
}

export function RecordPageError({
	message,
	onRetry,
	...page
}: StateProps & Readonly<{ message: string; onRetry: () => void }>) {
	const t = useTranslations(`${page.entity}.form`);
	return (
		<RecordPage {...page}>
			<div className="flex flex-col items-start gap-3">
				<Alert>{message}</Alert>
				<Button
					variant="subtle"
					text={t("retry")}
					className="w-auto"
					onPress={onRetry}
				/>
			</div>
		</RecordPage>
	);
}

// The record or the template is not there to show.
export function RecordPageMessage({
	children,
	...page
}: StateProps & Readonly<{ children: ReactNode }>) {
	return (
		<RecordPage {...page}>
			<p className="px-2 font-body-md text-text-primary">{children}</p>
		</RecordPage>
	);
}
