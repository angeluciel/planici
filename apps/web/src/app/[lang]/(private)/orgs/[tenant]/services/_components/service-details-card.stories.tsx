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
import {
	ARCHIVED_SERVICE,
	LONG_NAME_SERVICE,
	SERVICES,
} from "./service-fixtures";

const [, , , , HARMONIZACAO] = SERVICES;

const meta = preview.meta({
	title: "Services/ServiceDetailsCard",
	component: DetailsCard,
	tags: ["autodocs"],
	args: {
		namespace: "services",
		record: {
			...(HARMONIZACAO ?? ARCHIVED_SERVICE),
			formVersion: 1,
			customFieldCount: 5,
		},
		href: "/orgs/exemplo/services/s5",
		editHref: "/orgs/exemplo/services/s5/edit",
		menu: (
			<DropdownMenu>
				<DropdownMenuTrigger
					variant="ghost"
					iconOnly
					icon={<EllipsisVerticalIcon aria-hidden="true" className="size-4" />}
					label="Mais ações"
				/>
				<DropdownMenuContent align="end">
					<DropdownMenuItem onClick={fn()}>Arquivar</DropdownMenuItem>
					<DropdownMenuItem onClick={fn()}>Excluir</DropdownMenuItem>
				</DropdownMenuContent>
			</DropdownMenu>
		),
		onClose: fn(),
	},
	argTypes: { menu: { control: false } },
});

export const Default = meta.story({});

export const Archived = meta.story({
	args: {
		namespace: "services",
		record: { ...ARCHIVED_SERVICE, formVersion: 3, customFieldCount: 1 },
	},
});

// A template with only the system fields: no line about more fields.
export const NoOtherFields = meta.story({
	args: {
		namespace: "services",
		record: {
			...(SERVICES[2] ?? ARCHIVED_SERVICE),
			formVersion: 2,
			customFieldCount: 0,
		},
	},
});

export const LongName = meta.story({
	args: {
		namespace: "services",
		record: { ...LONG_NAME_SERVICE, formVersion: 12, customFieldCount: 24 },
	},
});
