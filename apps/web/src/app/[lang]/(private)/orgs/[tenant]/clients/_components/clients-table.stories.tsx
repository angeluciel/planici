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
import { CLIENTS, LONG_NAME_CLIENT } from "./client-fixtures";
import { ClientsTable, ClientsTableSkeleton } from "./clients-table";

const meta = preview.meta({
	title: "Clients/ClientsTable",
	component: ClientsTable,
	tags: ["autodocs"],
	args: {
		rows: CLIENTS,
		onSelect: () => undefined,
		hrefFor: (id) => `/orgs/exemplo/clients/${id}`,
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
						Inativar
					</DropdownMenuItem>
					<DropdownMenuItem onClick={() => undefined}>Excluir</DropdownMenuItem>
				</DropdownMenuContent>
			</DropdownMenu>
		),
	},
	argTypes: {
		menuFor: { control: false },
		hrefFor: { control: false },
		lastRef: { control: false },
	},
	// click a row to select it
	render: (args) => {
		const [selectedId, setSelectedId] = useState(args.selectedId ?? null);
		return (
			<ClientsTable
				{...args}
				selectedId={selectedId}
				onSelect={args.onSelect && setSelectedId}
			/>
		);
	},
});

export const Default = meta.story({});

export const RowSelected = meta.story({ args: { selectedId: "c1" } });

export const LongName = meta.story({
	args: { rows: [...CLIENTS.slice(0, 3), LONG_NAME_CLIENT] },
});

// Between 48rem and 64rem there is no card: the name is a link to the page.
export const WithoutSelection = meta.story({ args: { onSelect: undefined } });

// On a 64rem screen with the sidebar open the table and the card share 48rem:
// Modelo is hidden, the other columns tighten, and "Abrir página" is only its
// icon.
export const BesideCard = meta.story({
	args: { selectedId: "c1", cardOpen: true },
	render: (args) => {
		const selected = args.rows.find((row) => row.id === args.selectedId);
		return (
			<div className="@container w-3xl">
				<div className="flex items-start gap-4">
					<div className="min-w-0 flex-1">
						<ClientsTable {...args} />
					</div>
					{selected && (
						<DetailsCard
							namespace="clients"
							record={{ ...selected, formVersion: 2, customFieldCount: 9 }}
							href="/orgs/exemplo/clients/c1"
							editHref="/orgs/exemplo/clients/c1/edit"
							menu={args.menuFor(selected)}
							onClose={() => undefined}
						/>
					)}
				</div>
			</div>
		);
	},
});

// On a 1440px screen the list beside the card stays wide enough for Modelo.
export const BesideCardWide = meta.story({
	args: { selectedId: "c1", cardOpen: true },
	render: (args) => {
		const selected = args.rows.find((row) => row.id === args.selectedId);
		return (
			<div className="@container w-6xl">
				<div className="flex items-start gap-6">
					<div className="min-w-0 flex-1">
						<ClientsTable {...args} />
					</div>
					{selected && (
						<DetailsCard
							namespace="clients"
							record={{ ...selected, formVersion: 2, customFieldCount: 9 }}
							href="/orgs/exemplo/clients/c1"
							editHref="/orgs/exemplo/clients/c1/edit"
							menu={args.menuFor(selected)}
							onClose={() => undefined}
						/>
					)}
				</div>
			</div>
		);
	},
});

// A 64rem screen with no card open: the columns tighten and Modelo stays.
export const NarrowNoCard = meta.story({
	render: (args) => (
		<div className="@container w-3xl">
			<ClientsTable {...args} />
		</div>
	),
});

export const Loading = meta.story({
	render: () => <ClientsTableSkeleton />,
});
