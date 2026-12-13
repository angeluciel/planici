"use client";

import type { ClientSummary } from "@planici/schemas";
import { ArrowUpRightIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import type { MouseEvent, ReactNode, Ref } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Tag } from "@/components/ui/tag";
import { Link, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { maskPhone } from "../../_components/records/masks";

export type ClientRow = Pick<
	ClientSummary,
	"id" | "name" | "email" | "phone" | "formId" | "formName" | "status"
>;

// the last row of all has no line: the frame's border closes the table
const BODY = "last:[&>tr:last-child]:border-b-0";
const NAME =
	"min-w-10 cursor-pointer truncate rounded-sm text-left font-medium text-text-primary focus-visible:outline-2 focus-visible:outline-border-focused";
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
	const router = useRouter();
	const lastId = rows.at(-1)?.id;

	const activate = (row: Row) => {
		if (onSelect && row.id !== selectedId) onSelect(row.id);
		else router.push(hrefFor(row.id));
	};

	return (
		<TableFrame cardOpen={cardOpen}>
			<tbody className={BODY}>
				{rows.map((row) => (
					<ClientTableRow
						key={row.id}
						row={row}
						href={hrefFor(row.id)}
						selectable={onSelect !== undefined}
						selected={onSelect !== undefined && row.id === selectedId}
						cardOpen={cardOpen}
						menu={menuFor(row)}
						nameRef={row.id === selectedId ? selectedNameRef : undefined}
						onActivate={() => activate(row)}
						rowRef={row.id === lastId ? lastRef : undefined}
					/>
				))}
			</tbody>
		</TableFrame>
	);
}

// The table while its first rows load (SPEC-0018 R6, §11 P-7): the column
// names and eight placeholder rows.
export function ClientsTableSkeleton({
	rows = 8,
}: Readonly<{ rows?: number }>) {
	const t = useTranslations("clients.list");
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
								<Skeleton className={`h-3 ${SKELETON_EMAILS[index % 3]}`} />
							</td>
							<td className="pr-4">
								<Skeleton className="h-3 w-28" />
							</td>
							<td className="pr-4">
								<Skeleton className="h-3 w-20" />
							</td>
							<td />
						</tr>
					))}
				</tbody>
			</TableFrame>
		</div>
	);
}

function TableFrame({
	cardOpen = false,
	children,
}: Readonly<{ cardOpen?: boolean; children: ReactNode }>) {
	const t = useTranslations("clients.list");
	return (
		<div className="w-full overflow-hidden rounded-lg border border-border bg-surface-sunken">
			<table
				aria-label={t("title")}
				className="w-full table-fixed border-collapse"
			>
				<thead>
					<tr className="border-border border-b bg-surface-overlay text-left font-body-xs text-text-secondary">
						<th scope="col" className="px-4 py-2 font-medium @max-[60rem]:px-3">
							{t("column.name")}
						</th>
						<th
							scope="col"
							className="w-[28%] py-2 pr-4 font-medium @max-[60rem]:w-[30%] @max-[60rem]:pr-3"
						>
							{t("column.email")}
						</th>
						<th
							scope="col"
							className="w-36 py-2 pr-4 font-medium @max-[60rem]:w-32 @max-[60rem]:pr-3"
						>
							{t("column.phone")}
						</th>
						<th
							scope="col"
							className={cn(
								"w-36 py-2 pr-4 font-medium",
								cardOpen && FORM_HIDDEN,
							)}
						>
							{t("column.form")}
						</th>
						<th scope="col" className="w-12 @max-[60rem]:w-10">
							<span className="sr-only">{t("column.actions")}</span>
						</th>
					</tr>
				</thead>
				{children}
			</table>
		</div>
	);
}

function ClientTableRow({
	row,
	href,
	selectable,
	selected,
	cardOpen,
	menu,
	nameRef,
	onActivate,
	rowRef,
}: Readonly<{
	row: ClientRow;
	href: string;
	selectable: boolean;
	selected: boolean;
	cardOpen: boolean;
	menu: ReactNode;
	nameRef?: Ref<HTMLButtonElement>;
	onActivate: () => void;
	rowRef?: (element: HTMLElement | null) => void;
}>) {
	const t = useTranslations("clients.list");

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
			<td className="overflow-hidden px-4 text-left font-medium @max-[60rem]:px-3">
				<span className="flex min-w-0 items-center gap-3 @max-[60rem]:gap-2">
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
				</span>
			</td>
			<td className="truncate pr-4 text-text-primary" title={row.email}>
				{row.email}
			</td>
			<td className="whitespace-nowrap pr-4 text-text-secondary @max-[60rem]:pr-3">
				<PhoneText phone={row.phone} />
			</td>
			<td className={cn("pr-4", cardOpen && FORM_HIDDEN)} title={row.formName}>
				<span className="flex min-w-0">
					<Tag>{row.formName}</Tag>
				</span>
			</td>
			<td data-row-menu="" className="cursor-default pr-3 @max-[60rem]:pr-1">
				<div className="flex justify-end">{menu}</div>
			</td>
		</tr>
	);
}

// The phone, masked, or "—" announced as "Sem telefone" (R1, R10).
export function PhoneText({ phone }: Readonly<{ phone: string | null }>) {
	const t = useTranslations("clients.list");
	if (phone) return <>{maskPhone(phone)}</>;
	return (
		<>
			<span aria-hidden="true">—</span>
			<span className="sr-only">{t("noPhone")}</span>
		</>
	);
}
