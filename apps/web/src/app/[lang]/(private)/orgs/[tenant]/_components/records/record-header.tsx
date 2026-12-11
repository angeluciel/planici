"use client";

import { ChevronLeftIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";

const BACK =
	"flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-md text-icon hover:bg-surface-hovered focus-visible:outline-2 focus-visible:outline-border-focused active:bg-surface-pressed md:size-9";

// The bar at the top of a record's new, details and edit pages (SPEC-0017 R1):
// the way back, the name, the tags and the actions. On narrow screens the tags
// and the unsaved status take a second line. With only `back` it is the header
// of a page that is loading or could not load.
export function RecordHeader({
	entity,
	back,
	title,
	tags,
	unsaved,
	actions,
}: Readonly<{
	entity: string;
	// the page to go back to, or what to do instead (ask before leaving)
	back: string | (() => void);
	// `RecordHeading`, or the heading input
	title?: ReactNode;
	tags?: ReactNode;
	// new and edit pages only: whether a value differs from what the page opened with
	unsaved?: boolean;
	actions?: ReactNode;
}>) {
	const t = useTranslations(`${entity}.form`);
	const icon = (
		<ChevronLeftIcon aria-hidden="true" className="size-5 rtl:rotate-180" />
	);
	const hasInfo = tags !== undefined || unsaved !== undefined;

	return (
		<header className="sticky top-0 z-30 flex min-h-15 w-full flex-wrap items-center gap-x-1 gap-y-1 border-border border-b bg-surface-sunken py-2 pr-4 pl-1 md:flex-nowrap md:gap-x-3 md:px-8 md:py-3">
			{typeof back === "string" ? (
				<Link href={back} aria-label={t("back")} className={BACK}>
					{icon}
				</Link>
			) : (
				<button
					type="button"
					aria-label={t("back")}
					onClick={back}
					className={BACK}
				>
					{icon}
				</button>
			)}

			{title && (
				<div className="min-w-0 flex-1 md:max-w-1/2 md:flex-none">{title}</div>
			)}

			{hasInfo && (
				<div className="order-last flex w-full min-w-0 flex-wrap items-center gap-2 pb-1 pl-12 md:order-none md:w-auto md:flex-1 md:p-0">
					{tags}
					{unsaved !== undefined && (
						<output className="font-body-sm text-text-secondary md:ml-auto">
							{unsaved ? t("unsaved") : null}
						</output>
					)}
				</div>
			)}

			{actions && (
				<div className="ml-auto flex shrink-0 items-center gap-1 pl-2 md:gap-3 md:pl-0">
					{actions}
				</div>
			)}
		</header>
	);
}

// The record's name on the details page: the page's own heading.
export function RecordHeading({ children }: Readonly<{ children: string }>) {
	return (
		<h1 className="break-words font-heading-sm text-text-bold">{children}</h1>
	);
}
