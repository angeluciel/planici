"use client";

import type { ServiceSummary } from "@planici/schemas";
import { ArrowUpRightIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import type { MouseEvent, ReactNode, Ref } from "react";
import { Tag } from "@/components/ui/display/tag";
import { Skeleton } from "@/components/ui/feedback/skeleton";
import { Link, useRouter } from "@/i18n/navigation";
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
// the last row of all has no line: the frame's border closes the table
const BODY = "last:[&>tr:last-child]:border-b-0";
const NAME =
	"min-w-0 cursor-pointer truncate rounded-sm text-left font-medium text-text-primary focus-visible:outline-2 focus-visible:outline-border-focused";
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
	const router = useRouter();
	const lastId = rows.at(-1)?.id;

	const activate = (row: Row) => {
		if (onSelect && row.id !== selectedId) onSelect(row.id);
		else router.push(hrefFor(row.id));
	};

	const bodyRow = (row: Row) => (
		<ServiceTableRow
			key={row.id}
			row={row}
			href={hrefFor(row.id)}
			selectable={onSelect !== undefined}
			selected={onSelect !== undefined && row.id === selectedId}
			showForm={groupCounts === undefined}
			menu={menuFor(row)}
			nameRef={row.id === selectedId ? selectedNameRef : undefined}
			onActivate={() => activate(row)}
			rowRef={row.id === lastId ? lastRef : undefined}
		/>
	);

	return (
		<TableFrame>
			{groupCounts ? (
				groupByForm(rows).map((group) => (
					<tbody key={group.formId} className={BODY}>
						<tr className="border-border border-b bg-surface-overlay">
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
						</tr>
						{group.rows.map(bodyRow)}
					</tbody>
				))
			) : (
				<tbody className={BODY}>{rows.map(bodyRow)}</tbody>
			)}
		</TableFrame>
	);
}

// The table while its first rows load (SPEC-0016 §8).
export function ServicesTableSkeleton({
	rows = 8,
}: Readonly<{ rows?: number }>) {
	const t = useTranslations("services.list");
	return (
		<div aria-busy="true">
			<output className="sr-only">{t("loading")}</output>
			<TableFrame>
				<tbody className={BODY}>
					{Array.from({ length: rows }, (_, index) => (
						// biome-ignore lint/suspicious/noArrayIndexKey: identical placeholders, never reordered
						<tr key={index} className="h-12 border-border border-b">
							<td className="px-4">
								<Skeleton className={`h-3 ${SKELETON_NAMES[index % 3]}`} />
							</td>
							<td className="pr-4">
								<Skeleton className="ml-auto h-3 w-12" />
							</td>
							<td className="pr-4">
								<Skeleton className="ml-auto h-3 w-18" />
							</td>
							<td />
						</tr>
					))}
				</tbody>
			</TableFrame>
		</div>
	);
}

function TableFrame({ children }: Readonly<{ children: ReactNode }>) {
	const t = useTranslations("services.list");
	return (
		<div className="w-full overflow-hidden rounded-lg border border-border bg-surface-sunken">
			<table
				aria-label={t("title")}
				className="w-full table-fixed border-collapse"
			>
				<thead>
					<tr className="border-border border-b bg-surface-overlay text-left font-body-xs text-text-secondary">
						<th scope="col" className="px-4 py-2 font-medium">
							{t("column.name")}
						</th>
						<th
							scope="col"
							className="w-28 py-2 pr-4 text-right font-medium @max-[60rem]:w-22"
						>
							{t("column.duration")}
						</th>
						<th
							scope="col"
							className="w-32 py-2 pr-4 text-right font-medium @max-[60rem]:w-27"
						>
							{t("column.price")}
						</th>
						<th scope="col" className="w-12">
							<span className="sr-only">{t("column.actions")}</span>
						</th>
					</tr>
				</thead>
				{children}
			</table>
		</div>
	);
}

function ServiceTableRow({
	row,
	href,
	selectable,
	selected,
	showForm,
	menu,
	nameRef,
	onActivate,
	rowRef,
}: Readonly<{
	row: ServiceRow;
	href: string;
	selectable: boolean;
	selected: boolean;
	showForm: boolean;
	menu: ReactNode;
	nameRef?: Ref<HTMLButtonElement>;
	onActivate: () => void;
	rowRef?: (element: HTMLElement | null) => void;
}>) {
	const t = useTranslations("services.list");

	const onClick = (event: MouseEvent<HTMLTableRowElement>) => {
		const target = event.target as Element;
		// links and the menu act on their own; the menu's popup is a portal, so
		// its clicks arrive here from outside the row
		if (!event.currentTarget.contains(target)) return;
		if (target.closest("a, [data-row-menu]")) return;
		onActivate();
	};

	return (
		// the name inside is the keyboard's control; its click bubbles here
		<tr
			ref={rowRef}
			onClick={onClick}
			className={cn(
				"group/row h-12 cursor-pointer border-border border-b font-body-sm transition-colors duration-100",
				selected
					? "bg-background-selected hover:bg-background-brand-subtlest-hovered not-has-[[data-row-menu]:active]:active:bg-background-brand-subtlest-pressed"
					: "hover:bg-surface-hovered not-has-[[data-row-menu]:active]:active:bg-surface-pressed",
			)}
		>
			<th scope="row" className="px-4 text-left font-medium">
				<span className="flex min-w-0 items-center gap-3">
					{selectable ? (
						<button
							ref={nameRef}
							type="button"
							aria-pressed={selected}
							className={NAME}
							title={row.name}
						>
							{row.name}
						</button>
					) : (
						<Link href={href} className={NAME} title={row.name}>
							{row.name}
						</Link>
					)}
					{selected && (
						<Link
							href={href}
							className="inline-flex shrink-0 items-center gap-1 rounded-sm border border-border bg-surface-sunken py-0.5 pr-2 pl-1.5 @max-[60rem]:pr-1.5 font-body-xs text-text-primary focus-visible:outline-2 focus-visible:outline-border-focused group-hover/row:border-border-brand group-hover/row:text-text-brand group-active/row:bg-background-brand-subtlest"
						>
							<ArrowUpRightIcon aria-hidden="true" className="size-4" />
							<span className="@max-[60rem]:sr-only">{t("openPage")}</span>
						</Link>
					)}
					{row.status === "inactive" && <Tag>{t("inactiveBadge")}</Tag>}
					{showForm && <Tag>{row.formName}</Tag>}
				</span>
			</th>
			<td
				className={cn(
					"whitespace-nowrap pr-4 text-right text-text-secondary",
					selected && "group-hover/row:text-text-primary",
				)}
			>
				{formatDuration(row.durationMinutes)}
			</td>
			<td className="whitespace-nowrap pr-4 text-right font-medium text-text-primary">
				{formatPrice(row.priceCents)}
			</td>
			<td data-row-menu="" className="cursor-default pr-3">
				<div className="flex justify-end">{menu}</div>
			</td>
		</tr>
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
