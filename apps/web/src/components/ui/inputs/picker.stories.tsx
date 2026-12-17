import { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../.storybook/preview";
import { Picker } from "./picker";

const meta = preview.meta({
	title: "UI/Picker",
	component: Picker,
	tags: ["autodocs"],
	args: {
		label: "Ordenar por",
		value: "form",
		options: [
			{ value: "form", label: "Por modelo" },
			{ value: "name", label: "Nome (A–Z)" },
			{ value: "-name", label: "Nome (Z–A)" },
			{ value: "-updatedAt", label: "Última atualização" },
		],
		onChange: () => undefined,
	},
	render: (args) => {
		const [value, setValue] = useState(args.value);
		return (
			<div className="w-52">
				<Picker {...args} value={value} onChange={setValue} />
			</div>
		);
	},
});

export const Closed = meta.story({});

export const Open = meta.story({
	play: async ({ canvasElement }) => {
		await userEvent.click(within(canvasElement).getByRole("button"));
		const menu = await within(canvasElement.ownerDocument.body).findByRole(
			"menu",
		);
		// the accessibility check reads colors, which are faint until it has entered
		await waitFor(() => expect(getComputedStyle(menu).opacity).toBe("1"), {
			timeout: 5000,
		});
	},
});

export const LongChoice = meta.story({
	args: {
		label: "Modelo",
		value: "long",
		options: [
			{ value: "all", label: "Todos os modelos" },
			{ value: "long", label: "Avaliação corporal completa (arquivado)" },
		],
	},
});
