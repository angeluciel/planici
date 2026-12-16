import { ArrowRight, Plus, Trash2, X } from "lucide-react";
import { fn } from "storybook/test";
import preview from "../../../../.storybook/preview";
import { Button, buttonVariants } from "./button";

const meta = preview.meta({
	title: "UI/Button",
	component: Button,
	tags: ["autodocs"],
	args: { text: "Salvar", variant: "primary", onClick: fn() },
	argTypes: {
		variant: {
			control: "select",
			options: Object.keys(buttonVariants.variants.variant),
		},
		size: {
			control: "inline-radio",
			options: Object.keys(buttonVariants.variants.size),
		},
		leadingIcon: { control: false },
		trailingIcon: { control: false },
	},
	// Button fills its container, so the stories give it one.
	decorators: [
		(Story) => (
			<div className="w-80">
				<Story />
			</div>
		),
	],
});

export const Primary = meta.story({});

export const Secondary = meta.story({
	args: { variant: "secondary", text: "Ver detalhes" },
});

export const Subtle = meta.story({
	args: { variant: "subtle", text: "Cancelar" },
});

export const Warning = meta.story({
	args: { variant: "warning", text: "Arquivar cliente" },
});

export const Danger = meta.story({
	args: { variant: "danger", text: "Excluir cliente", leadingIcon: Trash2 },
});

export const WithIcons = meta.story({
	args: {
		text: "Novo agendamento",
		leadingIcon: Plus,
		trailingIcon: ArrowRight,
	},
});

// Takes its name from `aria-label`.
export const IconOnly = meta.story({
	render: () => <Button variant="subtle" leadingIcon={X} aria-label="Fechar" />,
});

// The key that does the same as the button.
export const WithShortcut = meta.story({
	args: { variant: "subtle", text: "Fechar", shortcut: "Esc" },
});

export const Large = meta.story({
	args: {
		size: "lg",
		variant: "secondary",
		text: "Novo agendamento",
		leadingIcon: Plus,
		trailingIcon: ArrowRight,
	},
});

export const LongText = meta.story({
	args: {
		size: "lg",
		variant: "secondary",
		text: "Enviar o formulário de cadastro para o cliente preencher antes do atendimento",
		trailingIcon: ArrowRight,
	},
});

export const Disabled = meta.story({
	args: { disabled: true, leadingIcon: Plus },
});

// Every variant has the same disabled look.
export const DisabledSecondary = meta.story({
	args: { disabled: true, variant: "secondary", leadingIcon: Plus },
});
