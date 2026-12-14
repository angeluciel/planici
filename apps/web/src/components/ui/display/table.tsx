import type { ComponentPropsWithRef } from "react";
import { cn } from "@/lib/utils";

// A framed table with fixed column widths, set on the header cells.
export function Table({
	className,
	...props
}: Readonly<ComponentPropsWithRef<"table">>) {
	return (
		<div className="w-full overflow-hidden rounded-lg border border-border bg-surface-sunken">
			<table
				className={cn("w-full table-fixed border-collapse", className)}
				{...props}
			/>
		</div>
	);
}

// The one row of column names; its children are `TableHead`s.
export function TableHeader({
	children,
}: Readonly<{ children: React.ReactNode }>) {
	return (
		<thead>
			<tr className="border-border border-b bg-surface-overlay text-left font-body-xs text-text-secondary">
				{children}
			</tr>
		</thead>
	);
}

export function TableHead({
	className,
	...props
}: Readonly<ComponentPropsWithRef<"th">>) {
	return (
		<th scope="col" className={cn("py-2 font-medium", className)} {...props} />
	);
}

export function TableBody({
	className,
	...props
}: Readonly<ComponentPropsWithRef<"tbody">>) {
	return (
		// the last row of all has no line: the frame's border closes the table
		<tbody
			className={cn("last:[&>tr:last-child]:border-b-0", className)}
			{...props}
		/>
	);
}

export function TableRow({
	className,
	...props
}: Readonly<ComponentPropsWithRef<"tr">>) {
	return <tr className={cn("border-border border-b", className)} {...props} />;
}

export function TableCell(props: Readonly<ComponentPropsWithRef<"td">>) {
	return <td {...props} />;
}
