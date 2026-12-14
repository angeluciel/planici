"use client";

import type { ClientSummary } from "@planici/schemas";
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
} from "@/components/ui/display/table";
import { Tag } from "@/components/ui/display/tag";
import { Skeleton } from "@/components/ui/feedback/skeleton";
import { TableSkeleton } from "@/components/ui/feedback/table-skeleton";
import { cn } from "@/lib/utils";
import { PhoneText } from "../../_components/list/phone-text";

export type ClientRow = Pick<
	ClientSummary,
	"id" | "name" | "email" | "phone" | "formId" | "formName" | "status"
>;

// beside the card, in a container narrower than 60rem (R1, §11 P-4)
const FORM_HIDDEN = "@max-[60rem]:hidden";
const SKELETON_NAMES = ["w-35", "w-44", "w-53"];
const SKELETON_EMAILS = ["w-44", "w-36", "w-48"];

// The wide list of clients (SPEC-0018 R1, R3, R4, R10): name, e-mail, phone
// and template, sorted by the API, with no group rows. Without `onSelect` no
// row can be selected, and a click opens the client's page (R9). In a
// container narrower than 60rem, such as the list beside the card on a 64rem
// screen, the columns tighten and "Abrir página" is only its icon. With
// `cardOpen`, a container that narrow also hides Modelo: the card beside the
// table shows the template (R1, §11 P-4).
export function ClientsTable<Row extends ClientRow>({
	rows,
	cardOpen = false,
	selectedId = null,
	selectedNameRef,
	onSelect,
	hrefFor,
	menuFor,
	lastRef,
}: Readonly<{
	rows: readonly Row[];
	// the details card is beside the table
	cardOpen?: boolean;
	selectedId?: string | null;
	// the selected row's name, to move the focus to
	selectedNameRef?: Ref<HTMLButtonElement>;
	onSelect?: (id: string) => void;
	hrefFor: (id: string) => string;
	menuFor: (row: Row) => ReactNode;
	lastRef?: (element: HTMLElement | null) => void;
}>) {
	const t = useTranslations("clients.list");
	const activation = useEntityTableActivation(rows, {
		selectedId,
		selectedNameRef,
		onSelect,
		hrefFor,
		lastRef,
	});

	return (
		<Table aria-label={t("title")}>
			<ClientsTableHeader cardOpen={cardOpen} />
			<TableBody>
				{rows.map((row) => (
					<ClientTableRow
						key={row.id}
						row={row}
						activation={activation(row.id)}
						cardOpen={cardOpen}
						menu={menuFor(row)}
					/>
				))}
			</TableBody>
		</Table>
	);
}

// The table while its first rows load (SPEC-0018 R6, §11 P-7): the column
// names and eight placeholder rows.
export function ClientsTableSkeleton({ rows }: Readonly<{ rows?: number }>) {
	const t = useTranslations("clients.list");
	return (
		<TableSkeleton
			label={t("title")}
			loadingLabel={t("loading")}
			header={<ClientsTableHeader />}
			rows={rows}
			cells={(index) => (
				<>
					<TableCell className="px-4">
						<Skeleton className={`h-3 ${SKELETON_NAMES[index % 3]}`} />
					</TableCell>
					<TableCell className="pr-4">
						<Skeleton className={`h-3 ${SKELETON_EMAILS[index % 3]}`} />
					</TableCell>
					<TableCell className="pr-4">
						<Skeleton className="h-3 w-28" />
					</TableCell>
					<TableCell className="pr-4">
						<Skeleton className="h-3 w-20" />
					</TableCell>
					<TableCell />
				</>
			)}
		/>
	);
}

function ClientsTableHeader({
	cardOpen = false,
}: Readonly<{ cardOpen?: boolean }>) {
	const t = useTranslations("clients.list");
	return (
		<TableHeader>
			<TableHead className="px-4 @max-[60rem]:px-3">
				{t("column.name")}
			</TableHead>
			<TableHead className="w-[28%] pr-4 @max-[60rem]:w-[30%] @max-[60rem]:pr-3">
				{t("column.email")}
			</TableHead>
			<TableHead className="w-36 pr-4 @max-[60rem]:w-32 @max-[60rem]:pr-3">
				{t("column.phone")}
			</TableHead>
			<TableHead className={cn("w-36 pr-4", cardOpen && FORM_HIDDEN)}>
				{t("column.form")}
			</TableHead>
			<EntityTableActionsHead
				label={t("column.actions")}
				className="@max-[60rem]:w-10"
			/>
		</TableHeader>
	);
}

function ClientTableRow({
	row,
	activation,
	cardOpen,
	menu,
}: Readonly<{
	row: ClientRow;
	activation: EntityRowActivation;
	cardOpen: boolean;
	menu: ReactNode;
}>) {
	const t = useTranslations("clients.list");

	return (
		<EntityTableRow {...activation.row}>
			<TableCell className="overflow-hidden px-4 text-left font-medium @max-[60rem]:px-3">
				<EntityTableName
					name={row.name}
					openLabel={t("openPage")}
					className="@max-[60rem]:gap-2"
					nameClassName="min-w-10"
					{...activation.name}
				>
					{row.status === "inactive" && <Tag>{t("inactiveBadge")}</Tag>}
				</EntityTableName>
			</TableCell>
			<TableCell className="truncate pr-4 text-text-primary" title={row.email}>
				{row.email}
			</TableCell>
			<TableCell className="whitespace-nowrap pr-4 text-text-secondary @max-[60rem]:pr-3">
				<PhoneText phone={row.phone} />
			</TableCell>
			<TableCell
				className={cn("pr-4", cardOpen && FORM_HIDDEN)}
				title={row.formName}
			>
				<span className="flex min-w-0">
					<Tag>{row.formName}</Tag>
				</span>
			</TableCell>
			<EntityTableActions className="@max-[60rem]:pr-1">
				{menu}
			</EntityTableActions>
		</EntityTableRow>
	);
}
