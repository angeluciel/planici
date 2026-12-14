import { Plus } from "lucide-react";
import preview from "../../../../.storybook/preview";
import { ButtonLink } from "./button-link";

const meta = preview.meta({
	title: "UI/ButtonLink",
	component: ButtonLink,
	tags: ["autodocs"],
	args: { href: "/servicos", text: "Abrir página", variant: "primary" },
});

export const Primary = meta.story({});

export const Secondary = meta.story({
	args: { variant: "secondary", text: "Editar" },
});

export const WithIcon = meta.story({
	args: { text: "Adicionar serviço", leadingIcon: Plus },
});
