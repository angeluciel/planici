import { EllipsisVerticalIcon } from "lucide-react";
import { fn } from "storybook/test";
import { Menu, MenuItem } from "@/components/ui/menu";
import preview from "../../../../../../../../.storybook/preview";
import { ServiceDetailsCard } from "./service-details-card";
import {
	ARCHIVED_SERVICE,
	LONG_NAME_SERVICE,
	SERVICES,
} from "./service-fixtures";

const [, , , , HARMONIZACAO] = SERVICES;

const meta = preview.meta({
	title: "Services/ServiceDetailsCard",
	component: ServiceDetailsCard,
	tags: ["autodocs"],
	args: {
		service: {
			...(HARMONIZACAO ?? ARCHIVED_SERVICE),
			formVersion: 1,
			customFieldCount: 5,
		},
		href: "/orgs/exemplo/services/s5",
		editHref: "/orgs/exemplo/services/s5/edit",
		menu: (
			<Menu
				label="Mais ações"
				trigger={<EllipsisVerticalIcon aria-hidden="true" className="size-4" />}
			>
				<MenuItem onSelect={fn()}>Arquivar</MenuItem>
				<MenuItem onSelect={fn()}>Excluir</MenuItem>
			</Menu>
		),
		onClose: fn(),
	},
	argTypes: { menu: { control: false } },
});

export const Default = meta.story({});

export const Archived = meta.story({
	args: {
		service: { ...ARCHIVED_SERVICE, formVersion: 3, customFieldCount: 1 },
	},
});

// A template with only the system fields: no line about more fields.
export const NoOtherFields = meta.story({
	args: {
		service: {
			...(SERVICES[2] ?? ARCHIVED_SERVICE),
			formVersion: 2,
			customFieldCount: 0,
		},
	},
});

export const LongName = meta.story({
	args: {
		service: { ...LONG_NAME_SERVICE, formVersion: 12, customFieldCount: 24 },
	},
});
