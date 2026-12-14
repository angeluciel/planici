import { EllipsisVerticalIcon } from "lucide-react";
import { useState } from "react";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/overlays/dropdown";
import preview from "../../../../../../../../.storybook/preview";
import { DetailsCard } from "../../_components/list/details-card";
import {
	ARCHIVED_SERVICE,
	LONG_NAME_SERVICE,
	SERVICE_COUNTS,
	SERVICES,
} from "./service-fixtures";
import { ServicesTable, ServicesTableSkeleton } from "./services-table";

const meta = preview.meta({
	title: "Services/ServicesTable",
	component: ServicesTable,
	tags: ["autodocs"],
	args: {
		rows: SERVICES,
		groupCounts: SERVICE_COUNTS,
		onSelect: () => undefined,
		hrefFor: (id) => `/orgs/exemplo/services/${id}`,
		menuFor: () => (
			<DropdownMenu>
				<DropdownMenuTrigger
					variant="ghost"
					iconOnly
					icon={<EllipsisVerticalIcon aria-hidden="true" className="size-4" />}
					label="Mais ações"
				/>
				<DropdownMenuContent align="end">
					<DropdownMenuItem onClick={() => undefined}>
						Arquivar
					</DropdownMenuItem>
					<DropdownMenuItem onClick={() => undefined}>Excluir</DropdownMenuItem>
				</DropdownMenuContent>
			</DropdownMenu>
		),
	},
	argTypes: {
		groupCounts: { control: false },
		menuFor: { control: false },
		hrefFor: { control: false },
		lastRef: { control: false },
	},
	// click a row to select it
	render: (args) => {
		const [selectedId, setSelectedId] = useState(args.selectedId ?? null);
		return (
			<ServicesTable
				{...args}
				selectedId={selectedId}
				onSelect={args.onSelect && setSelectedId}
			/>
		);
	},
});

// Sorted by template: a group row with the number of services before each one.
export const Grouped = meta.story({});

export const RowSelected = meta.story({ args: { selectedId: "s5" } });

// Any other sort: the template goes next to the name.
export const SortedByName = meta.story({
	args: {
		groupCounts: undefined,
		rows: [...SERVICES.slice(2, 6), ARCHIVED_SERVICE, LONG_NAME_SERVICE],
	},
});

// Between 48rem and 64rem there is no card: the name is a link to the page.
export const WithoutSelection = meta.story({ args: { onSelect: undefined } });

// On a 64rem screen with the sidebar open the table and the card share 48rem:
// tighter columns, a narrower card, and "Abrir página" as its icon.
export const BesideCard = meta.story({
	args: { selectedId: "s5" },
	render: (args) => {
		const selected = args.rows.find((row) => row.id === args.selectedId);
		return (
			<div className="@container w-3xl">
				<div className="flex items-start gap-4">
					<div className="min-w-0 flex-1">
						<ServicesTable {...args} />
					</div>
					{selected && (
						<DetailsCard
							namespace="services"
							record={{ ...selected, formVersion: 1, customFieldCount: 5 }}
							href="/orgs/exemplo/services/s5"
							editHref="/orgs/exemplo/services/s5/edit"
							menu={args.menuFor(selected)}
							onClose={() => undefined}
						/>
					)}
				</div>
			</div>
		);
	},
});

export const Loading = meta.story({
	render: () => <ServicesTableSkeleton />,
});
