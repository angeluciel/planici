import { Table, TableBody, TableRow } from "@/components/ui/display/table";

// A table while its first rows load: the real column names over placeholder
// rows.
export function TableSkeleton({
	label,
	loadingLabel,
	header,
	rows = 8,
	cells,
}: Readonly<{
	// the table's accessible name
	label: string;
	// announced while the rows load
	loadingLabel: string;
	header: React.ReactNode;
	rows?: number;
	// the placeholder cells of one row
	cells: (index: number) => React.ReactNode;
}>) {
	return (
		<div aria-busy="true">
			<output className="sr-only">{loadingLabel}</output>
			<Table aria-label={label}>
				{header}
				<TableBody>
					{Array.from({ length: rows }, (_, index) => (
						// biome-ignore lint/suspicious/noArrayIndexKey: identical placeholders, never reordered
						<TableRow key={index} className="h-12">
							{cells(index)}
						</TableRow>
					))}
				</TableBody>
			</Table>
		</div>
	);
}
