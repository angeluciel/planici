"use client";

import { ArrowUpRightIcon } from "lucide-react";
import type { ReactNode, Ref } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

const NAME =
	"min-w-0 cursor-pointer truncate rounded-sm text-left font-medium text-text-primary focus-visible:outline-2 focus-visible:outline-border-focused";

// The inside of a row's name cell: the name (a toggle button when rows can be
// selected, a link when they cannot), the selected row's page link, and then
// the children, such as tags.
export function EntityTableName({
	name,
	href,
	selectable,
	selected,
	buttonRef,
	openLabel,
	className,
	nameClassName,
	children,
}: Readonly<{
	name: string;
	href: string;
	selectable: boolean;
	selected: boolean;
	buttonRef?: Ref<HTMLButtonElement>;
	openLabel: string;
	className?: string;
	nameClassName?: string;
	children?: ReactNode;
}>) {
	return (
		<span className={cn("flex min-w-0 items-center gap-3", className)}>
			{selectable ? (
				<button
					ref={buttonRef}
					type="button"
					aria-pressed={selected}
					className={cn(NAME, nameClassName)}
					title={name}
				>
					{name}
				</button>
			) : (
				<Link href={href} className={cn(NAME, nameClassName)} title={name}>
					{name}
				</Link>
			)}
			{selected && (
				<Link
					href={href}
					className="inline-flex shrink-0 items-center gap-1 rounded-sm border border-border bg-surface-sunken py-0.5 pr-2 pl-1.5 @max-[60rem]:pr-1.5 font-body-xs text-text-primary focus-visible:outline-2 focus-visible:outline-border-focused group-hover/row:border-border-brand group-hover/row:text-text-brand group-active/row:bg-background-brand-subtlest"
				>
					<ArrowUpRightIcon aria-hidden="true" className="size-4" />
					<span className="@max-[60rem]:sr-only">{openLabel}</span>
				</Link>
			)}
			{children}
		</span>
	);
}
