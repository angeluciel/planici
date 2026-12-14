"use client";

import type { ComponentPropsWithRef, MouseEvent } from "react";
import { TableRow } from "@/components/ui/display/table";
import { cn } from "@/lib/utils";

// A row that is selected or opened by a click anywhere in it. The name inside
// is the keyboard's control; its click bubbles here.
export function EntityTableRow({
	selected,
	onActivate,
	className,
	...props
}: Readonly<
	Omit<ComponentPropsWithRef<"tr">, "onClick"> & {
		selected: boolean;
		onActivate: () => void;
	}
>) {
	const onClick = (event: MouseEvent<HTMLTableRowElement>) => {
		const target = event.target as Element;
		// links and the menu act on their own; the menu's popup is a portal, so
		// its clicks arrive here from outside the row
		if (!event.currentTarget.contains(target)) return;
		if (target.closest("a, [data-row-menu]")) return;
		onActivate();
	};

	return (
		<TableRow
			onClick={onClick}
			className={cn(
				"group/row h-12 cursor-pointer font-body-sm transition-colors duration-100",
				selected
					? "bg-background-selected hover:bg-background-brand-subtlest-hovered not-has-[[data-row-menu]:active]:active:bg-background-brand-subtlest-pressed"
					: "hover:bg-surface-hovered not-has-[[data-row-menu]:active]:active:bg-surface-pressed",
				className,
			)}
			{...props}
		/>
	);
}
