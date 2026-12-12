import { EllipsisVerticalIcon } from "lucide-react";
import { fn } from "storybook/test";
import { Menu, MenuItem } from "@/components/ui/menu";
import preview from "../../../../../../../../.storybook/preview";
import { ClientDetailsCard } from "./client-details-card";
import { CLIENTS, LONG_NAME_CLIENT } from "./client-fixtures";

const [ANA, BRUNO, , , LIA] = CLIENTS;
const fallback = LONG_NAME_CLIENT;

const meta = preview.meta({
	title: "Clients/ClientDetailsCard",
	component: ClientDetailsCard,
	tags: ["autodocs"],
	args: {
		client: { ...(ANA ?? fallback), formVersion: 2, customFieldCount: 9 },
		href: "/orgs/exemplo/clients/c1",
		editHref: "/orgs/exemplo/clients/c1/edit",
		menu: (
			<Menu
				label="Mais ações"
				trigger={<EllipsisVerticalIcon aria-hidden="true" className="size-4" />}
			>
				<MenuItem onSelect={fn()}>Inativar</MenuItem>
				<MenuItem onSelect={fn()}>Excluir</MenuItem>
			</Menu>
		),
		onClose: fn(),
	},
	argTypes: { menu: { control: false } },
});

export const Default = meta.story({});

// No phone and a template with only the system fields.
export const NoPhoneNoOtherFields = meta.story({
	args: {
		client: { ...(BRUNO ?? fallback), formVersion: 1, customFieldCount: 0 },
	},
});

export const Inactive = meta.story({
	args: {
		client: { ...(LIA ?? fallback), formVersion: 1, customFieldCount: 1 },
	},
});

export const LongName = meta.story({
	args: {
		client: { ...LONG_NAME_CLIENT, formVersion: 12, customFieldCount: 24 },
	},
});
