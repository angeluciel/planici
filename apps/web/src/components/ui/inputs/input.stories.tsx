import { EyeClosedIcon, EyeIcon, MailIcon, SearchIcon } from "lucide-react";
import { useState } from "react";
import { expect, fn } from "storybook/test";
import preview from "../../../../.storybook/preview";
import { Input } from "./input";
import { inputVariants } from "./input-variants";

const meta = preview.meta({
	title: "UI/Input",
	component: Input,
	tags: ["autodocs"],
	args: {
		label: "E-mail",
		placeholder: "nome@clinica.com.br",
		help: "Texto de ajuda",
		leadingIcon: MailIcon,
	},
	argTypes: {
		variant: {
			control: "inline-radio",
			options: Object.keys(inputVariants.variants.variant),
		},
		status: {
			control: "inline-radio",
			options: Object.keys(inputVariants.variants.status),
		},
		leadingIcon: { control: false },
		trailingIcon: { control: false },
	},
	decorators: [
		(Story) => (
			<div className="w-80">
				<Story />
			</div>
		),
	],
});

export const Primary = meta.story({});

export const PrimaryFocus = meta.story({
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole("textbox"));
	},
});

export const PrimaryError = meta.story({
	args: {
		status: "error",
		defaultValue: "ana@",
		help: "Digite um e-mail válido.",
	},
});

export const PrimarySuccess = meta.story({
	args: {
		status: "success",
		defaultValue: "ana@exemplo.com.br",
		help: "E-mail disponível.",
	},
});

export const PrimaryDisabled = meta.story({ args: { disabled: true } });

export const Secondary = meta.story({ args: { variant: "secondary" } });

export const SecondaryFocus = meta.story({
	args: { variant: "secondary" },
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole("textbox"));
	},
});

export const SecondaryError = meta.story({
	args: { ...PrimaryError.input.args, variant: "secondary" },
});

export const SecondarySuccess = meta.story({
	args: { ...PrimarySuccess.input.args, variant: "secondary" },
});

export const SecondaryDisabled = meta.story({
	args: { variant: "secondary", disabled: true },
});

export const WithTrailingButton = meta.story({
	args: {
		label: "Senha",
		type: "password",
		defaultValue: "exemplo-123",
		placeholder: undefined,
		help: undefined,
		leadingIcon: undefined,
		trailingIcon: EyeIcon,
		trailingIconLabel: "Mostrar senha",
		onTrailingIconClick: fn(),
	},
});

export const WithoutLabel = meta.story({
	args: {
		variant: "secondary",
		label: undefined,
		"aria-label": "Buscar cliente",
		placeholder: "Buscar cliente",
		help: undefined,
		leadingIcon: SearchIcon,
	},
});

// The eye changes to a closed eye, and back.
export const SwapsIcon = meta.story({
	args: { ...WithTrailingButton.input.args },
	render: function Render(args) {
		const [shown, setShown] = useState(false);
		return (
			<Input
				{...args}
				type={shown ? "text" : "password"}
				trailingIcon={shown ? EyeClosedIcon : EyeIcon}
				trailingIconLabel={shown ? "Ocultar senha" : "Mostrar senha"}
				onTrailingIconClick={() => setShown(!shown)}
			/>
		);
	},
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(
			canvas.getByRole("button", { name: "Mostrar senha" }),
		);
		await expect(
			canvas.getByRole("button", { name: "Ocultar senha" }),
		).toBeVisible();
	},
});

// The box animates to its new width; its icon and text keep their proportions.
export const Resizes = meta.story({
	args: { className: "min-w-0" },
	render: function Render({ className, ...args }) {
		const [wide, setWide] = useState(false);
		return (
			<div className="flex flex-col items-start gap-4">
				<div className={wide ? "w-80" : "w-56"}>
					<Input {...args} className={className} />
				</div>
				<button type="button" onClick={() => setWide(!wide)}>
					Mudar largura
				</button>
			</div>
		);
	},
});
