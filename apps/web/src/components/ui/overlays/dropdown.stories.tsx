import { EllipsisVertical, Plus } from "lucide-react";
import { fn } from "storybook/test";
import preview from "../../../../.storybook/preview";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "./dropdown";

const meta = preview.meta({
	title: "UI/Dropdown",
	component: DropdownMenuTrigger,
	tags: ["autodocs"],
	args: { variant: "ghost", label: "Ações de Ficha de anamnese" },
	argTypes: {
		variant: {
			control: "select",
			options: ["ghost", "primary", "floating", "row"],
		},
		icon: { control: false },
	},
	render: (args) => (
		<DropdownMenu>
			<DropdownMenuTrigger {...args} />
			<DropdownMenuContent
				side={args.variant === "floating" ? "top" : "bottom"}
				align="end"
			>
				<DropdownMenuItem onClick={fn()}>Arquivar</DropdownMenuItem>
				<DropdownMenuItem onClick={fn()}>Excluir</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	),
});

export const IconOnly = meta.story({
	args: {
		iconOnly: true,
		icon: <EllipsisVertical aria-hidden="true" className="size-5" />,
	},
});

export const TextOnly = meta.story({
	args: { variant: "primary", label: "Novo" },
});

export const IconAndText = meta.story({
	args: {
		variant: "primary",
		label: "Adicionar",
		icon: <Plus aria-hidden="true" className="size-4" />,
	},
});

// Fixed at the bottom right of the screen.
export const Floating = meta.story({
	args: {
		variant: "floating",
		iconOnly: true,
		label: "Novo cliente",
		icon: <Plus aria-hidden="true" className="size-6" />,
	},
	parameters: { docs: { story: { inline: false, height: "12rem" } } },
});

export const Row = meta.story({
	args: { variant: "row", label: "Mover" },
	decorators: [
		(Story) => (
			<div className="w-80">
				<Story />
			</div>
		),
	],
});
