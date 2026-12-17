import preview from "../../../../.storybook/preview";
import { Combobox } from "./combobox";

const meta = preview.meta({
	title: "UI/Combobox",
	component: Combobox,
	tags: ["autodocs"],
	args: {
		label: "Área de atuação",
		placeholder: "Escolher área",
		items: [
			{ value: "estetica", label: "Estética" },
			{ value: "fisioterapia", label: "Fisioterapia" },
		],
	},
	decorators: [
		(Story) => (
			<div className="w-80">
				<Story />
			</div>
		),
	],
});

export const Default = meta.story({});

export const WithError = meta.story({
	args: { status: "error", help: "Revise este campo." },
});

export const Disabled = meta.story({ args: { disabled: true } });
