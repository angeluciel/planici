import type { ReactNode } from "react";
import { TableCell, TableHead } from "@/components/ui/display/table";
import { cn } from "@/lib/utils";

// The column of row menus: its header, named only for screen readers.
export function EntityTableActionsHead({
	label,
	className,
}: Readonly<{ label: string; className?: string }>) {
	return (
		<TableHead className={cn("w-12", className)}>
			<span className="sr-only">{label}</span>
		</TableHead>
	);
}

// A row's menu cell. `data-row-menu` keeps its clicks from activating the row.
export function EntityTableActions({
	className,
	children,
}: Readonly<{ className?: string; children: ReactNode }>) {
	return (
		<TableCell
			data-row-menu=""
			className={cn("cursor-default pr-3", className)}
		>
			<div className="flex justify-end">{children}</div>
		</TableCell>
	);
}
