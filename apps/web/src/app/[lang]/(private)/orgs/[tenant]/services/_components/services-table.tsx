"use client";

import type { ServiceSummary } from "@planici/schemas";
import { useTranslations } from "next-intl";
import type { ReactNode, Ref } from "react";
import {
	EntityTableActions,
	EntityTableActionsHead,
} from "@/components/entity-table/entity-table-actions";
import { EntityTableName } from "@/components/entity-table/entity-table-name";
import { EntityTableRow } from "@/components/entity-table/entity-table-row";
import {
	type EntityRowActivation,
	useEntityTableActivation,
} from "@/components/entity-table/use-entity-table-activation";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/display/table";
import { Tag } from "@/components/ui/display/tag";
import { Skeleton } from "@/components/ui/feedback/skeleton";
import { TableSkeleton } from "@/components/ui/feedback/table-skeleton";
import { formatDuration } from "@/lib/services/duration";
import { formatPrice } from "@/lib/services/price";
import { cn } from "@/lib/utils";

export type ServiceRow = Pick<
	ServiceSummary,
	| "id"
	| "name"
	| "durationMinutes"
	| "priceCents"
	| "formId"
	| "formName"
	| "status"
>;

const COLUMNS = 4;
const SKELETON_NAMES = ["w-35", "w-44", "w-53"];

// The wide list of services (SPEC-0016 R1 to R4, R10). With `groupCounts` the
// rows, already sorted by template, get a group row before each template; with
// any other sort each row shows its template. Without `onSelect` no row can be
// selected, and a click opens the service's page (R9). In a container narrower
// than 60rem, such as the list beside the card on a 64rem screen, the columns
// are tighter and "Abrir página" is only its icon (§11 P-1).
export function ServicesTable<Row extends ServiceRow>({
	rows,
	groupCounts,
	selectedId = null,
	selectedNameRef,
	onSelect,
	hrefFor,
	menuFor,
	lastRef,
}: Readonly<{
	rows: readonly Row[];
	// how many services each template has in the whole list, by template id
	groupCounts?: ReadonlyMap<string, number>;
	selectedId?: string | null;
	// the selected row's name, to move the focus to
	selectedNameRef?: Ref<HTMLButtonElement>;
	onSelect?: (id: string) => void;
	hrefFor: (id: string) => string;
	menuFor: (row: Row) => ReactNode;
	lastRef?: (element: HTMLElement | null) => void;
}>) {
	const t = useTranslations("services.list");
	const activation = useEntityTableActivation(rows, {
		selectedId,
		selectedNameRef,
		onSelect,
		hrefFor,
		lastRef,
	});

	const bodyRow = (row: Row) => (
		<ServiceTableRow
			key={row.id}
			row={row}
			activation={activation(row.id)}
			showForm={groupCounts === undefined}
			menu={menuFor(row)}
		/>
	);

	return (
		<Table aria-label={t("title")}>
			<ServicesTableHeader />
			{groupCounts ? (
				groupByForm(rows).map((group) => (
					<TableBody key={group.formId}>
						<TableRow className="bg-surface-overlay">
							<th
								scope="rowgroup"
								colSpan={COLUMNS}
								className="px-4 py-2 text-left font-body-xs font-bold text-text-primary"
							>
								{group.formName}{" "}
								<span className="ml-1 font-body-caption text-text-secondary">
									{groupCounts.get(group.formId)}
								</span>
							</th>
						</TableRow>
						{group.rows.map(bodyRow)}
					</TableBody>
				))
			) : (
				<TableBody>{rows.map(bodyRow)}</TableBody>
			)}
		</Table>
	);
}

// The table while its first rows load (SPEC-0016 §8).
export function ServicesTableSkeleton({ rows }: Readonly<{ rows?: number }>) {
	const t = useTranslations("services.list");
	return (
		<TableSkeleton
			label={t("title")}
			loadingLabel={t("loading")}
			header={<ServicesTableHeader />}
			rows={rows}
			cells={(index) => (
				<>
					<TableCell className="px-4">
						<Skeleton className={`h-3 ${SKELETON_NAMES[index % 3]}`} />
					</TableCell>
					<TableCell className="pr-4">
						<Skeleton className="ml-auto h-3 w-12" />
					</TableCell>
					<TableCell className="pr-4">
						<Skeleton className="ml-auto h-3 w-18" />
					</TableCell>
					<TableCell />
				</>
			)}
		/>
	);
}

function ServicesTableHeader() {
	const t = useTranslations("services.list");
	return (
		<TableHeader>
			<TableHead className="px-4">{t("column.name")}</TableHead>
			<TableHead className="w-28 pr-4 text-right @max-[60rem]:w-22">
				{t("column.duration")}
			</TableHead>
			<TableHead className="w-32 pr-4 text-right @max-[60rem]:w-27">
				{t("column.price")}
			</TableHead>
			<EntityTableActionsHead label={t("column.actions")} />
		</TableHeader>
	);
}

function ServiceTableRow({
	row,
	activation,
	showForm,
	menu,
}: Readonly<{
	row: ServiceRow;
	activation: EntityRowActivation;
	showForm: boolean;
	menu: ReactNode;
}>) {
	const t = useTranslations("services.list");

	return (
		<EntityTableRow {...activation.row}>
			<th scope="row" className="px-4 text-left font-medium">
				<EntityTableName
					name={row.name}
					openLabel={t("openPage")}
					{...activation.name}
				>
					{row.status === "inactive" && <Tag>{t("inactiveBadge")}</Tag>}
					{showForm && <Tag>{row.formName}</Tag>}
				</EntityTableName>
			</th>
			<TableCell
				className={cn(
					"whitespace-nowrap pr-4 text-right text-text-secondary",
					activation.row.selected && "group-hover/row:text-text-primary",
				)}
			>
				{formatDuration(row.durationMinutes)}
			</TableCell>
			<TableCell className="whitespace-nowrap pr-4 text-right font-medium text-text-primary">
				{formatPrice(row.priceCents)}
			</TableCell>
			<EntityTableActions>{menu}</EntityTableActions>
		</EntityTableRow>
	);
}

// consecutive rows of the same template; the list comes sorted by template
function groupByForm<Row extends ServiceRow>(rows: readonly Row[]) {
	const groups: { formId: string; formName: string; rows: Row[] }[] = [];
	for (const row of rows) {
		const last = groups.at(-1);
		if (last?.formId === row.formId) last.rows.push(row);
		else
			groups.push({ formId: row.formId, formName: row.formName, rows: [row] });
	}
	return groups;
}
