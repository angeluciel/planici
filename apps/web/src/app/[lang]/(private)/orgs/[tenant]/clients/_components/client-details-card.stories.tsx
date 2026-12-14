import { EllipsisVerticalIcon } from "lucide-react";
import { fn } from "storybook/test";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/overlays/dropdown";
import preview from "../../../../../../../../.storybook/preview";
import { DetailsCard } from "../../_components/list/details-card";
import { CLIENTS, LONG_NAME_CLIENT } from "./client-fixtures";

const [ANA, BRUNO, , , LIA] = CLIENTS;
const fallback = LONG_NAME_CLIENT;

const meta = preview.meta({
	title: "Clients/ClientDetailsCard",
	component: DetailsCard,
	tags: ["autodocs"],
	args: {
		namespace: "clients",
		record: { ...(ANA ?? fallback), formVersion: 2, customFieldCount: 9 },
		href: "/orgs/exemplo/clients/c1",
		editHref: "/orgs/exemplo/clients/c1/edit",
		menu: (
			<DropdownMenu>
				<DropdownMenuTrigger
					variant="ghost"
					iconOnly
					icon={<EllipsisVerticalIcon aria-hidden="true" className="size-4" />}
					label="Mais ações"
				/>
				<DropdownMenuContent align="end">
					<DropdownMenuItem onClick={fn()}>Inativar</DropdownMenuItem>
					<DropdownMenuItem onClick={fn()}>Excluir</DropdownMenuItem>
				</DropdownMenuContent>
			</DropdownMenu>
		),
		onClose: fn(),
	},
	argTypes: { menu: { control: false } },
});

export const Default = meta.story({});

// No phone and a template with only the system fields.
export const NoPhoneNoOtherFields = meta.story({
	args: {
		namespace: "clients",
		record: { ...(BRUNO ?? fallback), formVersion: 1, customFieldCount: 0 },
	},
});

export const Inactive = meta.story({
	args: {
		namespace: "clients",
		record: { ...(LIA ?? fallback), formVersion: 1, customFieldCount: 1 },
	},
});

export const LongName = meta.story({
	args: {
		namespace: "clients",
		record: { ...LONG_NAME_CLIENT, formVersion: 12, customFieldCount: 24 },
	},
});
