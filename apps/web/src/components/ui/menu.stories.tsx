import { EllipsisVertical, Plus } from "lucide-react";
import { fn } from "storybook/test";
import preview from "../../../.storybook/preview";
import { Menu, MenuItem } from "./menu";

const meta = preview.meta({
	title: "UI/Menu",
	component: Menu,
	tags: ["autodocs"],
	args: {
		label: "Ações de Ficha de anamnese",
		children: (
			<>
				<MenuItem onSelect={fn()}>Arquivar</MenuItem>
				<MenuItem onSelect={fn()}>Excluir</MenuItem>
			</>
		),
	},
	argTypes: {
		appearance: {
			control: "select",
			options: ["icon", "row", "button", "floating"],
		},
		trigger: { control: false },
		children: { control: false },
	},
});

export const IconButton = meta.story({
	args: { trigger: <EllipsisVertical aria-hidden="true" className="size-5" /> },
});

// Fixed at the bottom right of the screen.
export const FloatingButton = meta.story({
	args: {
		appearance: "floating",
		label: "Novo cliente",
		trigger: <Plus aria-hidden="true" className="size-6" />,
	},
	parameters: { docs: { story: { inline: false, height: "12rem" } } },
});

export const ButtonTrigger = meta.story({
	args: { appearance: "button", label: "Novo" },
});

export const Row = meta.story({
	args: { appearance: "row", label: "Mover" },
	decorators: [
		(Story) => (
			<div className="w-80">
				<Story />
			</div>
		),
	],
});
